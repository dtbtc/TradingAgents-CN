/**
 * TradingAgents-CN 智能体基类
 */

import { AgentRole, AgentMessage, TradingState, AgentConfig } from './types';
import { callLLM, LLMMessage, LLMResponse } from '../llm-providers';

export abstract class BaseAgent {
  protected config: AgentConfig;
  
  constructor(config: AgentConfig) {
    this.config = config;
  }
  
  get role(): AgentRole {
    return this.config.role;
  }
  
  get name(): string {
    return this.config.name;
  }
  
  get description(): string {
    return this.config.description;
  }
  
  /**
   * 构建用户提示词
   */
  protected abstract buildUserPrompt(state: TradingState): string;
  
  /**
   * 解析 LLM 响应
   */
  protected parseResponse(response: LLMResponse): string {
    return response.content.trim();
  }
  
  /**
   * 执行智能体任务
   */
  async execute(state: TradingState, userId: number): Promise<{ state: TradingState; output: string }> {
    const userPrompt = this.buildUserPrompt(state);
    
    // 构建消息
    const messages: LLMMessage[] = [
      { role: 'system', content: this.config.systemPrompt },
      { role: 'user', content: userPrompt },
    ];
    
    try {
      // 根据 llmProvider 选择提供商
      const provider = state.llmProvider === 'dashscope' ? 'dashscope' : 'deepseek';
      const response = await callLLM(messages, userId, provider);
      
      const output = this.parseResponse(response);
      
      // 记录消息
      const message: AgentMessage = {
        role: this.config.role,
        content: output,
        timestamp: new Date(),
        metadata: {
          agentName: this.config.name,
          provider: response.provider,
          model: response.model,
        },
      };
      
      state.messages.push(message);
      
      return { state, output };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '未知错误';
      state.errors.push(`${this.config.name}: ${errorMsg}`);
      
      return { 
        state, 
        output: `[${this.config.name}] 分析失败: ${errorMsg}` 
      };
    }
  }
}

/**
 * 格式化股票数据为文本
 */
export function formatStockData(state: TradingState): string {
  const { stockData } = state;
  
  return `
股票代码: ${stockData.code}
股票名称: ${stockData.name}
市场: ${state.market}
当前价格: ${stockData.price} 元
涨跌额: ${stockData.change >= 0 ? '+' : ''}${stockData.change} 元
涨跌幅: ${stockData.changePercent >= 0 ? '+' : ''}${stockData.changePercent.toFixed(2)}%
成交量: ${formatNumber(stockData.volume)}
成交额: ${stockData.turnover ? formatNumber(stockData.turnover) : '未知'}
${stockData.pe ? `市盈率(PE): ${stockData.pe.toFixed(2)}` : ''}
${stockData.pb ? `市净率(PB): ${stockData.pb.toFixed(2)}` : ''}
${stockData.marketCap ? `总市值: ${formatNumber(stockData.marketCap)}` : ''}
${stockData.high52w ? `52周最高: ${stockData.high52w}` : ''}
${stockData.low52w ? `52周最低: ${stockData.low52w}` : ''}
`.trim();
}

/**
 * 格式化数字
 */
function formatNumber(num: number): string {
  if (num >= 100000000) {
    return (num / 100000000).toFixed(2) + '亿';
  } else if (num >= 10000) {
    return (num / 10000).toFixed(2) + '万';
  }
  return num.toFixed(2);
}
