/**
 * 空头研究员智能体
 * 从看空角度分析风险因素，寻找卖出理由
 */

import { BaseAgent, formatStockData, formatStockDataBrief } from '../base-agent';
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
- 给出明确的看空论点，并提供支撑依据
- 回答要简洁有力，控制在 500 字以内`,
};

export class BearResearcher extends BaseAgent {
  constructor() {
    super(BEAR_RESEARCHER_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    // 判断是否在辩论阶段（有多头观点说明已经进入辩论）
    const isDebatePhase = !!state.bullArguments && state.currentDebateRound > 0;
    
    if (isDebatePhase) {
      // 辩论阶段：使用简化的 Prompt，只关注反驳多头观点
      return this.buildDebatePrompt(state);
    } else {
      // 初步研究阶段：完整分析
      return this.buildInitialPrompt(state);
    }
  }
  
  /**
   * 初步研究阶段的 Prompt
   */
  private buildInitialPrompt(state: TradingState): string {
    // 收集分析师的报告摘要（限制长度）
    const analysisReports = this.collectAnalysisReportsBrief(state);
    
    return `请基于以下信息，从看空角度分析该股票的风险因素：

## 股票基本信息
${formatStockDataBrief(state)}

## 分析师报告摘要
${analysisReports}

请从空头角度提出你的风险观点（控制在 500 字以内）：
1. 核心看空逻辑是什么？
2. 有哪些被市场忽视的风险？
3. 潜在的下跌催化剂有哪些？
4. 建议的止损位置在哪里？`;
  }
  
  /**
   * 辩论阶段的 Prompt（简化版）
   */
  private buildDebatePrompt(state: TradingState): string {
    // 只提取多头观点的核心论点
    const bullPoints = state.bullArguments 
      ? state.bullArguments.substring(0, 800) 
      : '无多头观点';
    
    return `你正在与多头研究员进行第 ${state.currentDebateRound} 轮辩论。

## 股票: ${state.stockData.name} (${state.stockData.code})
当前价格: ${state.stockData.price} 元，涨跌幅: ${state.stockData.changePercent.toFixed(2)}%

## 多头研究员的观点
${bullPoints}

## 你的任务
请针对多头观点进行反驳，强化你的看空论点（控制在 400 字以内）：
1. 指出多头观点的漏洞或风险
2. 补充新的看空证据
3. 给出明确的风险警示`;
  }
  
  /**
   * 收集分析报告摘要（限制长度）
   */
  private collectAnalysisReportsBrief(state: TradingState): string {
    const reports: string[] = [];
    const MAX_REPORT_LENGTH = 300; // 每个报告最多 300 字
    
    if (state.marketAnalysis) {
      reports.push(`### 技术分析\n${state.marketAnalysis.substring(0, MAX_REPORT_LENGTH)}...`);
    }
    if (state.fundamentalsAnalysis) {
      reports.push(`### 基本面分析\n${state.fundamentalsAnalysis.substring(0, MAX_REPORT_LENGTH)}...`);
    }
    if (state.newsAnalysis) {
      reports.push(`### 新闻分析\n${state.newsAnalysis.substring(0, MAX_REPORT_LENGTH)}...`);
    }
    if (state.socialAnalysis) {
      reports.push(`### 情绪分析\n${state.socialAnalysis.substring(0, MAX_REPORT_LENGTH)}...`);
    }
    
    return reports.length > 0 ? reports.join('\n\n') : '暂无分析师报告';
  }
}

export const bearResearcher = new BearResearcher();
