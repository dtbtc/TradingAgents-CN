/**
 * 基本面分析师智能体
 * 负责分析财务数据、估值指标、公司基本面
 */

import { BaseAgent, formatStockData } from '../base-agent';
import { AgentRole, TradingState, AgentConfig } from '../types';

const FUNDAMENTALS_ANALYST_CONFIG: AgentConfig = {
  role: AgentRole.FUNDAMENTALS_ANALYST,
  name: '基本面分析师',
  description: '专注于财务分析，研究公司财务数据、估值指标、行业地位等',
  systemPrompt: `你是一位专业的基本面分析师，专注于公司财务和估值分析。你的职责是：

1. 分析公司的财务健康状况
2. 评估估值指标（PE、PB、PS等）是否合理
3. 分析公司的盈利能力和成长性
4. 评估公司在行业中的竞争地位
5. 识别潜在的财务风险

请基于提供的数据进行专业的基本面分析，给出清晰的估值观点。
输出格式要求：
- 使用中文回答
- 结构化输出，包含：估值分析、财务健康度、成长性评估、行业对比
- 保持客观专业，不要给出具体的买卖建议`,
};

export class FundamentalsAnalyst extends BaseAgent {
  constructor() {
    super(FUNDAMENTALS_ANALYST_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    return `请对以下股票进行基本面分析：

${formatStockData(state)}

请从以下几个方面进行分析：
1. 估值水平分析（PE、PB是否合理）
2. 与行业平均水平对比
3. 公司财务健康度评估
4. 成长性和盈利能力分析
5. 潜在的基本面风险`;
  }
}

export const fundamentalsAnalyst = new FundamentalsAnalyst();
