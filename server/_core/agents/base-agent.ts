/**
 * TradingAgents-CN 智能体基类
 */

import { 
  AgentRole, 
  AgentMessage, 
  TradingState, 
  AgentConfig, 
  DataSource, 
  DataQuality,
  validateStockData 
} from './types';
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
   * @param onThinking - 可选的思考过程回调函数
   */
  async execute(
    state: TradingState, 
    userId: number,
    onThinking?: (chunk: string) => void
  ): Promise<{ state: TradingState; output: string }> {
    const userPrompt = this.buildUserPrompt(state);
    
    // 构建消息
    const messages: LLMMessage[] = [
      { role: 'system', content: this.config.systemPrompt },
      { role: 'user', content: userPrompt },
    ];
    
    try {
      // 根据 llmProvider 选择提供商
      const provider = state.llmProvider === 'dashscope' ? 'dashscope' : 'deepseek';
      const response = await callLLM(messages, userId, provider, onThinking);
      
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
 * 格式化数据来源名称
 */
function formatDataSourceName(source: DataSource): string {
  switch (source) {
    case DataSource.XUNTOU:
      return '讯投研 (实时数据)';
    case DataSource.YAHOO:
      return 'Yahoo Finance (延迟约15分钟)';
    case DataSource.MOCK:
      return '模拟数据 (非真实市场数据)';
    default:
      return '未知来源';
  }
}

/**
 * 格式化数据质量等级
 */
function formatDataQualityName(quality: DataQuality): string {
  switch (quality) {
    case DataQuality.HIGH:
      return '高 (实时、完整)';
    case DataQuality.MEDIUM:
      return '中 (延迟或部分缺失)';
    case DataQuality.LOW:
      return '低 (模拟或严重缺失)';
    default:
      return '未知';
  }
}

/**
 * 格式化时间为可读字符串
 */
function formatTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  
  if (minutes < 1) {
    return '刚刚';
  } else if (minutes < 60) {
    return `${minutes} 分钟前`;
  } else if (hours < 24) {
    return `${hours} 小时前`;
  } else {
    return date.toLocaleString('zh-CN', { 
      year: 'numeric', 
      month: '2-digit', 
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}

/**
 * 格式化股票数据为文本（包含数据元信息）
 */
export function formatStockData(state: TradingState): string {
  const { stockData } = state;
  const metadata = stockData.metadata;
  
  // 基础数据部分
  let output = `
【股票基本信息】
股票代码: ${stockData.code}
股票名称: ${stockData.name}
市场: ${state.market}

【行情数据】
当前价格: ${stockData.price} 元
涨跌额: ${stockData.change >= 0 ? '+' : ''}${stockData.change} 元
涨跌幅: ${stockData.changePercent >= 0 ? '+' : ''}${stockData.changePercent.toFixed(2)}%
成交量: ${formatNumber(stockData.volume)}
${stockData.turnover ? `成交额: ${formatNumber(stockData.turnover)}` : ''}

【估值指标】
${stockData.pe ? `市盈率(PE): ${stockData.pe.toFixed(2)}` : '市盈率(PE): 数据缺失'}
${stockData.pb ? `市净率(PB): ${stockData.pb.toFixed(2)}` : '市净率(PB): 数据缺失'}
${stockData.marketCap ? `总市值: ${formatNumber(stockData.marketCap)}` : ''}

【价格区间】
${stockData.high52w ? `52周最高: ${stockData.high52w}` : '52周最高: 数据缺失'}
${stockData.low52w ? `52周最低: ${stockData.low52w}` : '52周最低: 数据缺失'}
`.trim();

  // 数据元信息部分
  if (metadata) {
    output += `

【数据来源与时效性】
数据来源: ${formatDataSourceName(metadata.source)}
数据质量: ${formatDataQualityName(metadata.quality)}
更新时间: ${formatTime(metadata.updateTime)}
获取时间: ${formatTime(metadata.fetchTime)}
是否实时: ${metadata.isRealtime ? '是' : '否'}
市场状态: ${metadata.isMarketOpen ? '开盘中' : '已休市'}`;

    // 添加警告信息
    if (metadata.warnings && metadata.warnings.length > 0) {
      output += `

【数据警告】`;
      metadata.warnings.forEach((warning, index) => {
        output += `\n${index + 1}. ${warning}`;
      });
    }

    // 添加缺失字段信息
    if (metadata.missingFields && metadata.missingFields.length > 0) {
      output += `

【缺失数据】
以下数据未能获取: ${metadata.missingFields.join('、')}`;
    }
  } else {
    output += `

【数据来源与时效性】
⚠️ 警告：数据元信息缺失，无法确认数据来源和时效性`;
  }

  // 添加数据验证结果
  const validation = validateStockData(stockData, state.market);
  if (!validation.isValid || validation.warnings.length > 0) {
    output += `

【数据验证结果】`;
    if (validation.errors.length > 0) {
      output += `\n❌ 错误:`;
      validation.errors.forEach(error => {
        output += `\n  - ${error}`;
      });
    }
    if (validation.warnings.length > 0) {
      output += `\n⚠️ 警告:`;
      validation.warnings.forEach(warning => {
        output += `\n  - ${warning}`;
      });
    }
  }

  return output;
}

/**
 * 格式化股票数据简版（用于辩论阶段，减少 token 消耗）
 */
export function formatStockDataBrief(state: TradingState): string {
  const { stockData } = state;
  
  return `股票: ${stockData.name} (${stockData.code})
市场: ${state.market}
当前价格: ${stockData.price} 元
涨跌幅: ${stockData.changePercent >= 0 ? '+' : ''}${stockData.changePercent.toFixed(2)}%
成交量: ${formatNumber(stockData.volume)}
市盈率: ${stockData.pe ? stockData.pe.toFixed(2) : '数据缺失'}
市净率: ${stockData.pb ? stockData.pb.toFixed(2) : '数据缺失'}
52周最高: ${stockData.high52w || '数据缺失'}
52周最低: ${stockData.low52w || '数据缺失'}`.trim();
}

/**
 * 格式化数据限制说明（用于特定智能体）
 */
export function formatDataLimitations(state: TradingState, agentRole: AgentRole): string {
  const metadata = stockData.metadata;
  let limitations = '';
  
  switch (agentRole) {
    case AgentRole.NEWS_ANALYST:
      limitations = `
【重要提示 - 新闻数据限制】
⚠️ 当前系统未集成实时新闻 API，无法提供最新的新闻资讯。
⚠️ 请基于你的知识库中的公开信息进行分析，但需注意：
  1. 你的知识可能有截止日期限制
  2. 无法获取最近的突发新闻和公告
  3. 分析结论应标注"基于历史公开信息"
⚠️ 建议用户自行查阅最新新闻以获取更准确的信息。`;
      break;
      
    case AgentRole.SOCIAL_ANALYST:
      limitations = `
【重要提示 - 社交媒体数据限制】
⚠️ 当前系统未集成社交媒体数据 API，无法提供实时的社交媒体情绪分析。
⚠️ 请基于你的知识库中的公开信息进行分析，但需注意：
  1. 无法获取实时的社交媒体讨论热度
  2. 无法分析当前的投资者情绪
  3. 分析结论应标注"基于历史公开信息推测"
⚠️ 建议用户自行查阅社交媒体平台以获取实时情绪。`;
      break;
      
    case AgentRole.FUNDAMENTALS_ANALYST:
      limitations = `
【重要提示 - 财务数据限制】
⚠️ 当前仅获取到基础估值指标（PE、PB、市值）。
⚠️ 以下详细财务数据未能获取：
  - 财务报表（利润表、资产负债表、现金流量表）
  - 盈利能力指标（ROE、ROA、毛利率、净利率）
  - 偿债能力指标（资产负债率、流动比率）
  - 成长性指标（营收增长率、利润增长率）
  - 股息信息（股息率、分红历史）
  - 机构持仓数据
⚠️ 基本面分析将主要依赖已有的估值指标和你的知识库信息。`;
      break;
      
    case AgentRole.MARKET_ANALYST:
      if (metadata && !metadata.isRealtime) {
        limitations = `
【重要提示 - 行情数据限制】
⚠️ 当前获取的是延迟行情数据，非实时数据。
⚠️ 技术分析时请注意：
  1. 价格数据可能有 15 分钟或更长延迟
  2. 无法获取分时图和实时盘口数据
  3. 无法获取历史 K 线数据进行详细技术分析
⚠️ 技术分析结论仅供参考，建议结合实时行情软件验证。`;
      }
      break;
      
    default:
      break;
  }
  
  return limitations;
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

// 导出 stockData 变量供 formatDataLimitations 使用
let stockData: any;
export function setStockDataForLimitations(data: any) {
  stockData = data;
}
