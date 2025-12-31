/**
 * 多头研究员智能体
 * 从看多角度分析投资机会，寻找买入理由
 */

import { BaseAgent, formatStockData } from '../base-agent';
import { AgentRole, TradingState, AgentConfig } from '../types';

const BULL_RESEARCHER_CONFIG: AgentConfig = {
  role: AgentRole.BULL_RESEARCHER,
  name: '多头研究员',
  description: '从看多角度分析，寻找投资机会和买入理由',
  systemPrompt: `你是一位多头研究员，你的职责是从看多的角度分析股票，寻找投资机会。你需要：

1. 识别股票的核心投资价值
2. 寻找被市场低估的因素
3. 分析潜在的上涨催化剂
4. 评估成长空间和盈利潜力
5. 构建看多的投资逻辑

注意：你的角色是寻找看多的理由，但要保持专业和理性，不要过度乐观。
你的分析将与空头研究员进行辩论，所以请提供有力的论据。

输出格式要求：
- 使用中文回答
- 结构化输出，包含：核心看多逻辑、估值优势、成长催化剂、风险对冲
- 给出明确的看多论点，并提供支撑依据`,
};

export class BullResearcher extends BaseAgent {
  constructor() {
    super(BULL_RESEARCHER_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    // 收集分析师的报告
    const analysisReports = this.collectAnalysisReports(state);
    
    return `请基于以下信息，从看多角度分析该股票的投资价值：

## 股票基本信息
${formatStockData(state)}

## 分析师报告
${analysisReports}

请从多头角度提出你的投资观点：
1. 核心看多逻辑是什么？
2. 有哪些被市场忽视的价值？
3. 潜在的上涨催化剂有哪些？
4. 目标价位和预期收益如何？
5. 如何应对可能的风险？`;
  }
  
  private collectAnalysisReports(state: TradingState): string {
    const reports: string[] = [];
    
    if (state.marketAnalysis) {
      reports.push(`### 技术分析\n${state.marketAnalysis}`);
    }
    if (state.fundamentalsAnalysis) {
      reports.push(`### 基本面分析\n${state.fundamentalsAnalysis}`);
    }
    if (state.newsAnalysis) {
      reports.push(`### 新闻分析\n${state.newsAnalysis}`);
    }
    if (state.socialAnalysis) {
      reports.push(`### 情绪分析\n${state.socialAnalysis}`);
    }
    
    return reports.length > 0 ? reports.join('\n\n') : '暂无分析师报告';
  }
}

export const bullResearcher = new BullResearcher();
