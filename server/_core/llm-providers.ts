import { decryptData } from './encryption';
import { getAPIConfig, getDefaultTestConfig } from '../db-api-config';

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMResponse {
  content: string;
  model: string;
  provider: 'deepseek' | 'dashscope';
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

// 流式输出回调函数类型
export type StreamCallback = (chunk: string) => void;

// 重试配置
interface RetryConfig {
  maxRetries: number;        // 最大重试次数
  baseDelayMs: number;       // 基础延迟（毫秒）
  maxDelayMs: number;        // 最大延迟（毫秒）
  backoffMultiplier: number; // 退避倍数
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
};

// 请求间隔配置（毫秒）
const REQUEST_INTERVAL_MS = 500;

// 上次请求时间记录
let lastRequestTime = 0;

/**
 * 延迟函数
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 计算指数退避延迟
 */
function calculateBackoffDelay(attempt: number, config: RetryConfig): number {
  const delayMs = config.baseDelayMs * Math.pow(config.backoffMultiplier, attempt);
  return Math.min(delayMs, config.maxDelayMs);
}

/**
 * 判断错误是否可重试
 */
function isRetryableError(error: any): boolean {
  const errorMessage = error?.message || String(error);
  
  // 网络错误
  if (errorMessage.includes('fetch failed') ||
      errorMessage.includes('network') ||
      errorMessage.includes('ECONNRESET') ||
      errorMessage.includes('ETIMEDOUT') ||
      errorMessage.includes('socket') ||
      errorMessage.includes('disconnected')) {
    return true;
  }
  
  // 速率限制错误（429）
  if (errorMessage.includes('429') || errorMessage.includes('rate limit') || errorMessage.includes('Too Many Requests')) {
    return true;
  }
  
  // 服务器错误（5xx）
  if (errorMessage.includes('500') || errorMessage.includes('502') || 
      errorMessage.includes('503') || errorMessage.includes('504')) {
    return true;
  }
  
  // 超时错误
  if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
    return true;
  }
  
  return false;
}

/**
 * 确保请求间隔
 */
async function ensureRequestInterval(): Promise<void> {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  
  if (timeSinceLastRequest < REQUEST_INTERVAL_MS) {
    const waitTime = REQUEST_INTERVAL_MS - timeSinceLastRequest;
    console.log(`[LLM] 等待 ${waitTime}ms 以确保请求间隔...`);
    await delay(waitTime);
  }
  
  lastRequestTime = Date.now();
}

/**
 * 带重试的 fetch 请求
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  config: RetryConfig = DEFAULT_RETRY_CONFIG
): Promise<Response> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      // 确保请求间隔
      await ensureRequestInterval();
      
      if (attempt > 0) {
        const delayMs = calculateBackoffDelay(attempt - 1, config);
        console.log(`[LLM] 第 ${attempt} 次重试，等待 ${delayMs}ms...`);
        await delay(delayMs);
      }
      
      const response = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(90000), // 90 秒超时（研究员分析需要更长时间）
      });
      
      // 检查是否需要重试（429 或 5xx 错误）
      if (!response.ok) {
        const status = response.status;
        if ((status === 429 || status >= 500) && attempt < config.maxRetries) {
          const errorText = await response.text().catch(() => '');
          console.warn(`[LLM] HTTP ${status} 错误，准备重试: ${errorText.substring(0, 200)}`);
          lastError = new Error(`HTTP ${status}: ${errorText.substring(0, 200)}`);
          continue;
        }
      }
      
      return response;
    } catch (error: any) {
      lastError = error;
      // 详细记录错误信息，帮助诊断问题
      const errorDetails = {
        message: error.message,
        code: error.code,
        cause: error.cause?.message || error.cause,
        type: error.name,
      };
      console.warn(`[LLM] 请求失败 (尝试 ${attempt + 1}/${config.maxRetries + 1}):`, JSON.stringify(errorDetails));
      
      // 如果是不可重试的错误，直接抛出
      if (!isRetryableError(error)) {
        throw error;
      }
      
      // 如果已经是最后一次尝试，抛出错误
      if (attempt >= config.maxRetries) {
        throw error;
      }
    }
  }
  
  throw lastError || new Error('请求失败，已达到最大重试次数');
}

/**
 * 调用 DeepSeek API（带重试）
 * @param onStream - 可选的流式输出回调函数
 */
export async function callDeepSeek(
  messages: LLMMessage[],
  userId: number,
  model: string = 'deepseek-chat',
  onStream?: StreamCallback
): Promise<LLMResponse> {
  try {
    // 测试版本：游客模式使用默认配置
    let config;
    if (userId === 0) {
      config = getDefaultTestConfig();
      // 从环境变量获取默认 API Key
      config.deepseekKey = process.env.DEFAULT_DEEPSEEK_KEY || '';
    } else {
      config = await getAPIConfig(userId);
    }
    
    if (!config?.deepseekKey) {
      throw new Error('DeepSeek API Key 未配置');
    }

    const apiUrl = config.deepseekUrl || 'https://api.deepseek.com';
    const apiKey = config.deepseekKey;

    console.log(`[DeepSeek] 发起请求，消息长度: ${messages.length}`);
    
    const response = await fetchWithRetry(`${apiUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.7,
        max_tokens: 3000, // 增加 token 限制，确保完整分析
        stream: !!onStream, // 如果提供了回调函数，启用流式输出
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`DeepSeek API 错误: ${response.status} - ${error.error?.message || response.statusText}`);
    }

    // 如果是流式输出
    if (onStream && response.body) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';
      let buffer = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; // 保留最后一行不完整的数据

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed === 'data: [DONE]') continue;
            if (!trimmed.startsWith('data: ')) continue;

            try {
              const jsonStr = trimmed.slice(6); // 移除 'data: ' 前缀
              const parsed = JSON.parse(jsonStr);
              const delta = parsed.choices?.[0]?.delta?.content;
              
              if (delta) {
                fullContent += delta;
                onStream(delta); // 调用回调函数
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      console.log(`[DeepSeek] 流式请求成功，总长度: ${fullContent.length}`);

      return {
        content: fullContent,
        model,
        provider: 'deepseek',
      };
    }

    // 非流式输出
    const data = await response.json();
    console.log(`[DeepSeek] 请求成功，模型: ${data.model}`);

    return {
      content: data.choices[0].message.content,
      model: data.model,
      provider: 'deepseek',
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
        totalTokens: data.usage?.total_tokens || 0,
      },
    };
  } catch (error) {
    console.error('[DeepSeek] API 调用失败:', error);
    throw error;
  }
}

/**
 * 调用通义千问 API（带重试）
 */
export async function callDashScope(
  messages: LLMMessage[],
  userId: number,
  model: string = 'qwen-turbo'
): Promise<LLMResponse> {
  try {
    const config = await getAPIConfig(userId);
    if (!config?.dashscopeKey) {
      throw new Error('通义千问 API Key 未配置');
    }

    const apiKey = config.dashscopeKey;

    console.log(`[DashScope] 发起请求，消息长度: ${messages.length}`);

    const response = await fetchWithRetry('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: messages.map(msg => ({
          role: msg.role === 'system' ? 'system' : msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content,
        })),
        parameters: {
          temperature: 0.7,
          max_tokens: 3000, // 增加 token 限制，确保完整分析
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`通义千问 API 错误: ${response.status} - ${error.message || response.statusText}`);
    }

    const data = await response.json();

    if (data.code !== 'Success') {
      throw new Error(`通义千问 API 错误: ${data.message || '未知错误'}`);
    }

    console.log(`[DashScope] 请求成功，模型: ${data.output.model}`);

    return {
      content: data.output.text,
      model: data.output.model,
      provider: 'dashscope',
      usage: {
        promptTokens: data.usage?.input_tokens || 0,
        completionTokens: data.usage?.output_tokens || 0,
        totalTokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
      },
    };
  } catch (error) {
    console.error('[DashScope] API 调用失败:', error);
    throw error;
  }
}

/**
 * 自动选择可用的 LLM 提供商（带重试和故障转移）
 * @param onStream - 可选的流式输出回调函数
 */
export async function callLLM(
  messages: LLMMessage[],
  userId: number,
  preferredProvider?: 'deepseek' | 'dashscope',
  onStream?: StreamCallback
): Promise<LLMResponse> {
  try {
    // 测试版本：游客模式 (userId=0) 使用默认配置
    const isGuestMode = userId === 0;
    let config;
    
    if (isGuestMode) {
      // 游客模式：使用默认测试配置
      config = getDefaultTestConfig();
      config.deepseekKey = process.env.DEFAULT_DEEPSEEK_KEY || '';
      console.log('[LLM] 游客模式，使用默认 DeepSeek API');
    } else {
      config = await getAPIConfig(userId);
    }

    // 检查是否有可用的 API Key
    const hasDeepseek = !!config?.deepseekKey;
    const hasDashscope = !!config?.dashscopeKey;
    
    console.log(`[LLM] 配置检查 - userId: ${userId}, isGuest: ${isGuestMode}, hasDeepseek: ${hasDeepseek}, hasDashscope: ${hasDashscope}`);

    // 如果指定了首选提供商，优先使用
    if (preferredProvider === 'deepseek' && hasDeepseek) {
      console.log('[LLM] 使用首选提供商: DeepSeek');
      return await callDeepSeek(messages, userId, 'deepseek-chat', onStream);
    }
    if (preferredProvider === 'dashscope' && hasDashscope) {
      console.log('[LLM] 使用首选提供商: DashScope');
      return await callDashScope(messages, userId);
    }

    // 否则自动选择可用的提供商（带故障转移）
    if (hasDeepseek) {
      try {
        console.log('[LLM] 自动选择: DeepSeek');
        return await callDeepSeek(messages, userId, 'deepseek-chat', onStream);
      } catch (error) {
        console.warn('[LLM] DeepSeek 调用失败，尝试通义千问:', error);
        if (hasDashscope) {
          console.log('[LLM] 故障转移到: DashScope');
          return await callDashScope(messages, userId);
        }
        throw error;
      }
    }

    if (hasDashscope) {
      console.log('[LLM] 自动选择: DashScope');
      return await callDashScope(messages, userId);
    }

    throw new Error('未配置任何 LLM 提供商');
  } catch (error) {
    console.error('[LLM] 调用失败:', error);
    // 不再使用模拟结果，而是抛出错误让用户知道
    throw error;
  }
}

/**
 * 设置请求间隔（毫秒）
 * 用于外部调整请求频率
 */
export function setRequestInterval(intervalMs: number): void {
  // 这个函数预留给未来可能的动态调整
  console.log(`[LLM] 请求间隔设置为: ${intervalMs}ms`);
}

/**
 * 获取模拟 LLM 响应
 */
function getMockLLMResponse(): LLMResponse {
  const mockAnalysis = `根据当前的技术面分析与基本面情况，我们对该股票的投资价值做出如下评估：

**技术面分析：**
- 股价处于中位置，带量正常，技术面形成了整整的上升趋势。
- 种种技术指标位于中位水平，中期上涨趋势明显。

**基本面情况：**
- 公司正处于学业务处于上升阶段，未来增長潜力大。
- 行業景气整体向好，政策支持有利。

**投资建议：**
- 买入评级：强烈买入
- 目标价位：当前价位上方 20%
- 止损位：当前价位下方 10%
- 風险等级：低`;
  
  return {
    content: mockAnalysis,
    model: 'mock-model',
    provider: 'deepseek',
    usage: {
      promptTokens: 500,
      completionTokens: 300,
      totalTokens: 800,
    },
  };
}

/**
 * 生成股票分析提示词
 */
export function generateStockAnalysisPrompt(
  stockCode: string,
  stockName: string,
  market: 'cn' | 'hk' | 'us',
  currentPrice: number,
  priceChange: number,
  priceChangePercent: number,
  volume: number,
  marketCap?: number,
  peRatio?: number,
  pbRatio?: number,
  recentNews?: string[]
): string {
  const marketName = market === 'cn' ? 'A股' : market === 'hk' ? '港股' : '美股';

  let prompt = `你是一位资深的金融分析师。请对以下${marketName}股票进行专业的投资分析：

**股票信息：**
- 代码：${stockCode}
- 名称：${stockName}
- 市场：${marketName}
- 当前价格：${currentPrice}
- 涨跌：${priceChange > 0 ? '+' : ''}${priceChange.toFixed(2)} (${priceChangePercent > 0 ? '+' : ''}${priceChangePercent.toFixed(2)}%)
- 成交量：${(volume / 1000000).toFixed(2)}M`;

  if (marketCap) {
    prompt += `\n- 市值：${(marketCap / 100000000).toFixed(2)}亿`;
  }

  if (peRatio) {
    prompt += `\n- 市盈率(PE)：${peRatio.toFixed(2)}`;
  }

  if (pbRatio) {
    prompt += `\n- 市净率(PB)：${pbRatio.toFixed(2)}`;
  }

  if (recentNews && recentNews.length > 0) {
    prompt += `\n\n**最近新闻：**\n${recentNews.map((news, i) => `${i + 1}. ${news}`).join('\n')}`;
  }

  prompt += `\n\n请从以下几个方面进行分析：
1. **技术面分析** - 基于价格走势、成交量等技术指标的分析
2. **基本面分析** - 基于市盈率、市净率等基本面指标的分析
3. **市场情绪** - 基于最近新闻和市场动向的情绪分析
4. **风险评估** - 可能的风险因素
5. **投资建议** - 明确的买入/卖出/持有建议，并说明理由

请用专业但易懂的语言，给出具体的分析结论和投资建议。`;

  return prompt;
}

/**
 * 解析分析结果
 */
export interface AnalysisResult {
  sentiment: '看多' | '看空' | '中立';
  confidence: number; // 0-1
  recommendation: '买入' | '卖出' | '持有';
  riskLevel: '低' | '中等' | '高';
  analysis: string;
  keyPoints: string[];
}

export function parseAnalysisResult(content: string): AnalysisResult {
  const sentiment = content.includes('看多') || content.includes('看涨') || content.includes('买入')
    ? '看多'
    : content.includes('看空') || content.includes('看跌') || content.includes('卖出')
    ? '看空'
    : '中立';

  const recommendation = content.includes('买入') || content.includes('建议买入')
    ? '买入'
    : content.includes('卖出') || content.includes('建议卖出')
    ? '卖出'
    : '持有';

  const riskLevel = content.includes('高风险') || content.includes('风险较高')
    ? '高'
    : content.includes('低风险') || content.includes('风险较低')
    ? '低'
    : '中等';

  // 提取关键点
  const keyPoints: string[] = [];
  const lines = content.split('\n');
  for (const line of lines) {
    if (line.includes('•') || line.includes('·') || line.includes('-')) {
      const point = line.replace(/^[\s•·-]+/, '').trim();
      if (point.length > 10 && point.length < 200) {
        keyPoints.push(point);
      }
    }
  }

  // 计算置信度（基于分析内容的详细程度）
  const confidence = Math.min(0.95, 0.5 + (content.length / 5000));

  return {
    sentiment,
    confidence,
    recommendation,
    riskLevel,
    analysis: content,
    keyPoints: keyPoints.slice(0, 5),
  };
}
