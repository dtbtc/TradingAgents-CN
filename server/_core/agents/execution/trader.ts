/**
 * 交易员智能体
 * 制定具体交易策略和执行计划
 */

import { BaseAgent, formatStockData } from '../base-agent';
import { AgentRole, TradingState, AgentConfig, TradingPlan } from '../types';

const TRADER_CONFIG: AgentConfig = {
  role: AgentRole.TRADER,
  name: '交易员',
  description: '制定具体的交易策略和执行计划',
  systemPrompt: `你是一位专业的交易员，你的职责是基于研究团队的分析结果，制定具体的交易策略。你需要：

1. 确定交易方向（买入/卖出/持有）
2. 设定目标价位和止损价位
3. 确定仓位大小建议
4. 制定执行时机和策略
5. 考虑交易成本和滑点

你需要将研究结论转化为可执行的交易计划。

输出格式要求（请严格按照以下 JSON 格式输出）：
{
  "action": "buy|sell|hold",
  "targetPrice": 目标价格数字,
  "stopLoss": 止损价格数字,
  "takeProfit": 止盈价格数字,
  "positionSize": "建议仓位比例",
  "timeframe": "建议持有周期",
  "entryStrategy": "入场策略描述",
  "exitStrategy": "出场策略描述",
  "reasoning": "交易计划详细说明"
}`,
};

export class Trader extends BaseAgent {
  constructor() {
    super(TRADER_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    return `请基于以下信息，制定具体的交易计划：

## 股票基本信息
${formatStockData(state)}

## 研究经理决策
${state.managerDecision || '暂无'}

## 多头观点摘要
${state.bullArguments || '暂无'}

## 空头观点摘要
${state.bearArguments || '暂无'}

请制定详细的交易计划，包括入场点、止损点、目标价位等。请严格按照 JSON 格式输出。`;
  }
  
  /**
   * 解析交易计划
   */
  parseTradingPlan(output: string, currentPrice: number): TradingPlan {
    try {
      // 尝试从输出中提取 JSON
      const jsonMatch = output.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          action: this.parseAction(parsed.action),
          targetPrice: Number(parsed.targetPrice) || currentPrice * 1.1,
          stopLoss: Number(parsed.stopLoss) || currentPrice * 0.95,
          takeProfit: Number(parsed.takeProfit) || currentPrice * 1.15,
          positionSize: parsed.positionSize || '10-20%',
          timeframe: parsed.timeframe || '中期（1-3个月）',
          reasoning: parsed.reasoning || output,
        };
      }
    } catch (e) {
      console.warn('解析交易计划失败，使用默认值');
    }
    
    // 默认返回
    return {
      action: 'hold',
      targetPrice: currentPrice * 1.1,
      stopLoss: currentPrice * 0.95,
      takeProfit: currentPrice * 1.15,
      positionSize: '10%',
      timeframe: '中期',
      reasoning: output,
    };
  }
  
  private parseAction(value: string): 'buy' | 'sell' | 'hold' {
    const normalized = value?.toLowerCase();
    if (normalized === 'buy') return 'buy';
    if (normalized === 'sell') return 'sell';
    return 'hold';
  }
}

export const trader = new Trader();
