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

/**
 * 调用 DeepSeek API
 */
export async function callDeepSeek(
  messages: LLMMessage[],
  userId: number,
  model: string = 'deepseek-chat'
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

    const response = await fetch(`${apiUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`DeepSeek API 错误: ${response.status} - ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();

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
    console.error('DeepSeek API 调用失败:', error);
    throw error;
  }
}

/**
 * 调用通义千问 API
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

    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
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
          max_tokens: 2000,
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
    console.error('通义千问 API 调用失败:', error);
    throw error;
  }
}

/**
 * 自动选择可用的 LLM 提供商
 */
export async function callLLM(
  messages: LLMMessage[],
  userId: number,
  preferredProvider?: 'deepseek' | 'dashscope'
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
      return await callDeepSeek(messages, userId);
    }
    if (preferredProvider === 'dashscope' && hasDashscope) {
      console.log('[LLM] 使用首选提供商: DashScope');
      return await callDashScope(messages, userId);
    }

    // 否则自动选择可用的提供商
    if (hasDeepseek) {
      try {
        console.log('[LLM] 自动选择: DeepSeek');
        return await callDeepSeek(messages, userId);
      } catch (error) {
        console.warn('[LLM] DeepSeek 调用失败，尝试通义千问:', error);
        if (hasDashscope) {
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
