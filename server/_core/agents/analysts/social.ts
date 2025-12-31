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

【⚠️ 重要：数据来源限制声明】
当前系统**未集成社交媒体数据 API**，你无法获取实时的社交媒体数据。
你的分析将基于：
- 你的知识库中的历史公开信息
- 该公司/行业的一般市场情绪特征
- 股票价格和成交量等间接指标推测情绪

你必须在分析中：
1. 明确声明"基于历史信息和间接指标推测"
2. 不要编造具体的社交媒体帖子或评论
3. 使用"可能"、"推测"、"通常"等措辞
4. 建议用户自行查阅社交媒体平台

输出格式要求：
- 使用中文回答
- 在开头明确声明数据限制
- 结构化输出，包含：数据限制声明、情绪推测、热度分析、情绪极端度评估、信息获取建议
- 保持客观专业，不要给出具体的买卖建议`,
};

export class SocialAnalyst extends BaseAgent {
  constructor() {
    super(SOCIAL_ANALYST_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    // 从价格变化推测可能的市场情绪
    const priceChange = state.stockData.changePercent;
    let priceHint = '';
    if (priceChange > 5) {
      priceHint = '当前涨幅较大，可能引发市场关注';
    } else if (priceChange < -5) {
      priceHint = '当前跌幅较大，可能引发市场担忧';
    } else if (Math.abs(priceChange) < 1) {
      priceHint = '当前波动较小，市场可能相对平静';
    }

    return `请对以下股票进行市场情绪分析：

${formatStockData(state)}

【⚠️ 重要提示：社交媒体数据限制】
- 当前系统未集成社交媒体数据 API
- 无法提供实时的社交媒体讨论热度和情绪数据
- 无法获取雪球、股吧、微博等平台的实时讨论
- 请基于价格走势和你的知识库进行情绪推测
- 分析结论应标注"基于间接指标推测"

${priceHint ? `【价格变化提示】${priceHint}` : ''}

请从以下几个方面进行分析：

1. 【数据限制声明】
   - 明确说明当前分析基于间接指标推测
   - 提醒用户自行查阅社交媒体平台

2. 【情绪推测分析】
   - 基于价格走势推测可能的市场情绪
   - 该类股票通常的投资者情绪特征
   - 注意：使用"推测"、"可能"等措辞

3. 【热度分析】
   - 该公司/行业通常的市场关注度
   - 可能影响关注度的因素
   - 注意：不要编造具体的讨论数据

4. 【情绪极端度评估】
   - 基于价格波动推测情绪是否极端
   - 历史上类似情况的情绪特征
   - 注意：使用"历史上"、"通常"等措辞

5. 【信息获取建议】
   - 建议用户关注哪些社交媒体平台
   - 推荐查阅的投资者社区
   - 提醒用户验证实时情绪`;
  }
}

export const socialAnalyst = new SocialAnalyst();
