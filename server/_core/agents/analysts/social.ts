/**
 * 社交媒体分析师智能体
 * 负责分析市场情绪、舆论、投资者情绪等
 */

import { BaseAgent, formatStockData } from '../base-agent';
import { AgentRole, TradingState, AgentConfig } from '../types';

const SOCIAL_ANALYST_CONFIG: AgentConfig = {
  role: AgentRole.SOCIAL_ANALYST,
  name: '社交媒体分析师',
  description: '专注于市场情绪分析，研究投资者情绪、舆论热度、社交媒体讨论等',
  systemPrompt: `你是一位专业的社交媒体分析师，专注于市场情绪和舆论分析。你的职责是：

1. 分析投资者对该股票的整体情绪
2. 评估社交媒体上的讨论热度
3. 识别市场中的恐惧和贪婪情绪
4. 分析散户和机构投资者的态度差异
5. 判断当前情绪是否处于极端状态

请基于你对市场情绪的理解，分析该股票的市场情绪状况。
输出格式要求：
- 使用中文回答
- 结构化输出，包含：整体情绪判断、热度分析、情绪极端度、投资者态度
- 保持客观专业，不要给出具体的买卖建议`,
};

export class SocialAnalyst extends BaseAgent {
  constructor() {
    super(SOCIAL_ANALYST_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    return `请对以下股票进行市场情绪分析：

${formatStockData(state)}

请从以下几个方面进行分析：
1. 投资者整体情绪判断（乐观/悲观/中性）
2. 市场关注度和讨论热度
3. 恐惧与贪婪指数评估
4. 散户与机构态度差异
5. 情绪是否处于极端状态（过度乐观/过度悲观）`;
  }
}

export const socialAnalyst = new SocialAnalyst();
