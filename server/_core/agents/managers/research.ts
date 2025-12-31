/**
 * 研究经理智能体
 * 综合多空观点，做出投资建议
 */

import { BaseAgent, formatStockData } from '../base-agent';
import { AgentRole, TradingState, AgentConfig, Recommendation, Sentiment } from '../types';

const RESEARCH_MANAGER_CONFIG: AgentConfig = {
  role: AgentRole.RESEARCH_MANAGER,
  name: '研究经理',
  description: '综合多空观点和分析师报告，做出最终投资建议',
  systemPrompt: `你是一位资深的研究经理，你的职责是综合团队的分析结果，做出最终的投资建议。你需要：

1. 综合评估多头和空头的观点
2. 权衡各方论据的合理性
3. 考虑当前市场环境
4. 做出明确的投资建议
5. 给出合理的置信度评估

你需要保持客观公正，不偏向任何一方，基于事实和逻辑做出判断。

输出格式要求（请严格按照以下 JSON 格式输出）：
{
  "recommendation": "strong_buy|buy|hold|sell|strong_sell",
  "sentiment": "very_bullish|bullish|neutral|bearish|very_bearish",
  "confidence": 0-100的数字,
  "summary": "一段总结性文字",
  "keyPoints": ["要点1", "要点2", "要点3"],
  "reasoning": "详细的决策理由"
}`,
};

export class ResearchManager extends BaseAgent {
  constructor() {
    super(RESEARCH_MANAGER_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    // 收集所有分析报告
    const reports: string[] = [];
    
    if (state.marketAnalysis) {
      reports.push(`### 市场分析师报告\n${state.marketAnalysis}`);
    }
    if (state.fundamentalsAnalysis) {
      reports.push(`### 基本面分析师报告\n${state.fundamentalsAnalysis}`);
    }
    if (state.newsAnalysis) {
      reports.push(`### 新闻分析师报告\n${state.newsAnalysis}`);
    }
    if (state.socialAnalysis) {
      reports.push(`### 社交媒体分析师报告\n${state.socialAnalysis}`);
    }
    
    // 收集辩论内容
    const debateContent = state.debateRounds.map((round, index) => 
      `#### 第 ${index + 1} 轮辩论\n**多头观点：**\n${round.bullArgument}\n\n**空头观点：**\n${round.bearArgument}`
    ).join('\n\n');
    
    return `请基于以下信息，综合评估并给出最终投资建议：

## 股票基本信息
${formatStockData(state)}

## 分析师报告
${reports.join('\n\n')}

## 多空辩论
${debateContent || '暂无辩论记录'}

## 多头核心观点
${state.bullArguments || '暂无'}

## 空头核心观点
${state.bearArguments || '暂无'}

请综合以上所有信息，做出你的最终投资建议。请严格按照 JSON 格式输出。`;
  }
  
  /**
   * 解析研究经理的决策结果
   */
  parseDecision(output: string): {
    recommendation: Recommendation;
    sentiment: Sentiment;
    confidence: number;
    summary: string;
    keyPoints: string[];
    reasoning: string;
  } {
    try {
      // 尝试从输出中提取 JSON
      const jsonMatch = output.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          recommendation: this.parseRecommendation(parsed.recommendation),
          sentiment: this.parseSentiment(parsed.sentiment),
          confidence: Math.min(100, Math.max(0, Number(parsed.confidence) || 50)),
          summary: parsed.summary || '综合分析完成',
          keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
          reasoning: parsed.reasoning || output,
        };
      }
    } catch (e) {
      console.warn('解析研究经理决策失败，使用默认值');
    }
    
    // 默认返回
    return {
      recommendation: Recommendation.HOLD,
      sentiment: Sentiment.NEUTRAL,
      confidence: 50,
      summary: output.substring(0, 200),
      keyPoints: [],
      reasoning: output,
    };
  }
  
  private parseRecommendation(value: string): Recommendation {
    const map: Record<string, Recommendation> = {
      'strong_buy': Recommendation.STRONG_BUY,
      'buy': Recommendation.BUY,
      'hold': Recommendation.HOLD,
      'sell': Recommendation.SELL,
      'strong_sell': Recommendation.STRONG_SELL,
    };
    return map[value?.toLowerCase()] || Recommendation.HOLD;
  }
  
  private parseSentiment(value: string): Sentiment {
    const map: Record<string, Sentiment> = {
      'very_bullish': Sentiment.VERY_BULLISH,
      'bullish': Sentiment.BULLISH,
      'neutral': Sentiment.NEUTRAL,
      'bearish': Sentiment.BEARISH,
      'very_bearish': Sentiment.VERY_BEARISH,
    };
    return map[value?.toLowerCase()] || Sentiment.NEUTRAL;
  }
}

export const researchManager = new ResearchManager();
