/**
 * 多头研究员智能体
 * 从看多角度分析投资机会，寻找买入理由
 */

import { BaseAgent, formatStockData, formatStockDataBrief } from '../base-agent';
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
- 给出明确的看多论点，并提供支撑依据
- 回答要简洁有力，控制在 500 字以内`,
};

export class BullResearcher extends BaseAgent {
  constructor() {
    super(BULL_RESEARCHER_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    // 判断是否在辩论阶段（有空头观点说明已经进入辩论）
    const isDebatePhase = !!state.bearArguments && state.currentDebateRound > 0;
    
    if (isDebatePhase) {
      // 辩论阶段：使用简化的 Prompt，只关注反驳空头观点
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
    
    return `请基于以下信息，从看多角度分析该股票的投资价值：

## 股票基本信息
${formatStockDataBrief(state)}

## 分析师报告摘要
${analysisReports}

请从多头角度提出你的投资观点（控制在 500 字以内）：
1. 核心看多逻辑是什么？
2. 有哪些被市场忽视的价值？
3. 潜在的上涨催化剂有哪些？
4. 合理的目标价位在哪里？`;
  }
  
  /**
   * 辩论阶段的 Prompt（简化版）
   */
  private buildDebatePrompt(state: TradingState): string {
    // 只提取空头观点的核心论点
    const bearPoints = state.bearArguments 
      ? state.bearArguments.substring(0, 800) 
      : '无空头观点';
    
    return `你正在与空头研究员进行第 ${state.currentDebateRound} 轮辩论。

## 股票: ${state.stockData.name} (${state.stockData.code})
当前价格: ${state.stockData.price} 元，涨跌幅: ${state.stockData.changePercent.toFixed(2)}%

## 空头研究员的观点
${bearPoints}

## 你的任务
请针对空头观点进行反驳，强化你的看多论点（控制在 400 字以内）：
1. 指出空头观点的漏洞或过度悲观之处
2. 补充新的看多证据
3. 给出明确的投资建议`;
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

export const bullResearcher = new BullResearcher();
