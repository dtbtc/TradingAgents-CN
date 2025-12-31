/**
 * 新闻分析师智能体
 * 负责分析市场新闻、公告、政策等信息
 */

import { BaseAgent, formatStockData } from '../base-agent';
import { AgentRole, TradingState, AgentConfig } from '../types';

const NEWS_ANALYST_CONFIG: AgentConfig = {
  role: AgentRole.NEWS_ANALYST,
  name: '新闻分析师',
  description: '专注于新闻和公告分析，研究市场消息、政策变化、公司公告等',
  systemPrompt: `你是一位专业的新闻分析师，专注于市场信息和政策分析。你的职责是：

1. 分析可能影响股价的重要新闻和公告
2. 解读相关的政策变化及其影响
3. 评估行业动态和竞争格局变化
4. 识别潜在的利好或利空因素
5. 分析市场对消息的反应程度

请基于你对市场的了解，分析可能影响该股票的新闻和政策因素。
输出格式要求：
- 使用中文回答
- 结构化输出，包含：近期重要消息、政策影响、行业动态、潜在催化剂
- 保持客观专业，不要给出具体的买卖建议`,
};

export class NewsAnalyst extends BaseAgent {
  constructor() {
    super(NEWS_ANALYST_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    return `请对以下股票进行新闻和政策分析：

${formatStockData(state)}

请从以下几个方面进行分析：
1. 该股票/行业近期可能的重要新闻
2. 相关政策环境和变化趋势
3. 行业竞争格局和动态
4. 潜在的利好/利空催化剂
5. 市场关注度和热点话题`;
  }
}

export const newsAnalyst = new NewsAnalyst();
