/**
 * 风控经理智能体
 * 评估风险，设定止损止盈
 */

import { BaseAgent, formatStockData } from '../base-agent';
import { AgentRole, TradingState, AgentConfig, RiskLevel, RiskAssessment } from '../types';

const RISK_MANAGER_CONFIG: AgentConfig = {
  role: AgentRole.RISK_MANAGER,
  name: '风控经理',
  description: '评估投资风险，设定止损止盈策略',
  systemPrompt: `你是一位专业的风控经理，你的职责是评估投资风险并制定风控策略。你需要：

1. 评估整体投资风险等级
2. 识别主要风险因素
3. 制定风险缓解措施
4. 设定合理的止损位
5. 评估最大可能回撤

你需要保持谨慎和专业，确保投资者了解所有潜在风险。

输出格式要求（请严格按照以下 JSON 格式输出）：
{
  "level": "low|medium|high|very_high",
  "factors": ["风险因素1", "风险因素2", "风险因素3"],
  "mitigations": ["缓解措施1", "缓解措施2"],
  "stopLossPercent": 止损百分比数字,
  "maxDrawdown": "最大回撤预估",
  "volatilityWarning": "波动性警告",
  "reasoning": "详细的风险评估理由"
}`,
};

export class RiskManager extends BaseAgent {
  constructor() {
    super(RISK_MANAGER_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    // 收集所有相关信息
    const reports: string[] = [];
    
    if (state.marketAnalysis) {
      reports.push(`### 市场分析\n${state.marketAnalysis}`);
    }
    if (state.fundamentalsAnalysis) {
      reports.push(`### 基本面分析\n${state.fundamentalsAnalysis}`);
    }
    
    return `请基于以下信息，进行风险评估：

## 股票基本信息
${formatStockData(state)}

## 分析报告
${reports.join('\n\n')}

## 多头观点
${state.bullArguments || '暂无'}

## 空头观点
${state.bearArguments || '暂无'}

## 研究经理决策
${state.managerDecision || '暂无'}

请进行全面的风险评估，并给出风控建议。请严格按照 JSON 格式输出。`;
  }
  
  /**
   * 解析风险评估结果
   */
  parseRiskAssessment(output: string): RiskAssessment {
    try {
      // 尝试从输出中提取 JSON
      const jsonMatch = output.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          level: this.parseRiskLevel(parsed.level),
          factors: Array.isArray(parsed.factors) ? parsed.factors : [],
          mitigations: Array.isArray(parsed.mitigations) ? parsed.mitigations : [],
          maxDrawdown: parsed.maxDrawdown || '未知',
          volatilityWarning: parsed.volatilityWarning,
        };
      }
    } catch (e) {
      console.warn('解析风险评估失败，使用默认值');
    }
    
    // 默认返回
    return {
      level: RiskLevel.MEDIUM,
      factors: ['市场波动风险', '流动性风险'],
      mitigations: ['设置止损', '分散投资'],
      maxDrawdown: '10-20%',
    };
  }
  
  private parseRiskLevel(value: string): RiskLevel {
    const map: Record<string, RiskLevel> = {
      'low': RiskLevel.LOW,
      'medium': RiskLevel.MEDIUM,
      'high': RiskLevel.HIGH,
      'very_high': RiskLevel.VERY_HIGH,
    };
    return map[value?.toLowerCase()] || RiskLevel.MEDIUM;
  }
}

export const riskManager = new RiskManager();
