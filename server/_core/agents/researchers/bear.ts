/**
 * 空头研究员智能体
 * 从看空角度分析风险因素，寻找卖出理由
 */

import { BaseAgent, formatStockData } from '../base-agent';
import { AgentRole, TradingState, AgentConfig } from '../types';

const BEAR_RESEARCHER_CONFIG: AgentConfig = {
  role: AgentRole.BEAR_RESEARCHER,
  name: '空头研究员',
  description: '从看空角度分析，识别风险因素和卖出理由',
  systemPrompt: `你是一位空头研究员，你的职责是从看空的角度分析股票，识别潜在风险。你需要：

1. 识别股票的核心风险因素
2. 寻找被市场高估的因素
3. 分析潜在的下跌催化剂
4. 评估估值泡沫和盈利风险
5. 构建看空的投资逻辑

注意：你的角色是寻找看空的理由，但要保持专业和理性，不要过度悲观。
你的分析将与多头研究员进行辩论，所以请提供有力的论据。

输出格式要求：
- 使用中文回答
- 结构化输出，包含：核心看空逻辑、估值风险、下跌催化剂、止损建议
- 给出明确的看空论点，并提供支撑依据`,
};

export class BearResearcher extends BaseAgent {
  constructor() {
    super(BEAR_RESEARCHER_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    // 收集分析师的报告
    const analysisReports = this.collectAnalysisReports(state);
    
    // 如果有多头观点，加入辩论
    const bullArguments = state.bullArguments 
      ? `\n## 多头研究员观点\n${state.bullArguments}` 
      : '';
    
    return `请基于以下信息，从看空角度分析该股票的风险因素：

## 股票基本信息
${formatStockData(state)}

## 分析师报告
${analysisReports}
${bullArguments}

请从空头角度提出你的风险观点：
1. 核心看空逻辑是什么？
2. 有哪些被市场忽视的风险？
3. 潜在的下跌催化剂有哪些？
4. 合理的估值区间和下跌空间？
5. 建议的止损位置在哪里？`;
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

export const bearResearcher = new BearResearcher();
