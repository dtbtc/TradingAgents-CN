/**
 * 市场分析师智能体
 * 负责分析技术指标、价格走势、成交量等市场数据
 */

import { BaseAgent, formatStockData } from '../base-agent';
import { AgentRole, TradingState, AgentConfig } from '../types';

const MARKET_ANALYST_CONFIG: AgentConfig = {
  role: AgentRole.MARKET_ANALYST,
  name: '市场分析师',
  description: '专注于技术分析，研究价格走势、成交量、技术指标等市场数据',
  systemPrompt: `你是一位专业的市场分析师，专注于技术分析。你的职责是：

1. 分析股票的价格走势和趋势
2. 研究成交量变化及其含义
3. 识别关键的支撑位和阻力位
4. 分析技术指标（如MA、MACD、RSI、KDJ等）
5. 判断当前的市场阶段（上涨、下跌、震荡）

请基于提供的数据进行专业的技术分析，给出清晰的市场观点。
输出格式要求：
- 使用中文回答
- 结构化输出，包含：趋势判断、关键价位、技术指标分析、短期展望
- 保持客观专业，不要给出具体的买卖建议`,
};

export class MarketAnalyst extends BaseAgent {
  constructor() {
    super(MARKET_ANALYST_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    return `请对以下股票进行技术分析：

${formatStockData(state)}

请从以下几个方面进行分析：
1. 当前价格趋势判断
2. 成交量分析
3. 关键支撑位和阻力位
4. 技术形态分析
5. 短期走势展望`;
  }
}

export const marketAnalyst = new MarketAnalyst();
