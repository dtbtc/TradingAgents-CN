/**
 * 市场分析师智能体
 * 负责分析技术指标、价格走势、成交量等市场数据
 */

import { BaseAgent, formatStockData } from '../base-agent';
import { AgentRole, TradingState, AgentConfig, DataSource, DataQuality } from '../types';

const MARKET_ANALYST_CONFIG: AgentConfig = {
  role: AgentRole.MARKET_ANALYST,
  name: '市场分析师',
  description: '专注于技术分析，研究价格走势、成交量、技术指标等市场数据',
  systemPrompt: `你是一位经验丰富的技术分析师，擅长通过价格走势、成交量和技术指标捕捉市场节奏。你的分析风格理性、客观，以数据和图表为依据。

【核心职责】
1. 判断当前的价格趋势和市场阶段
2. 识别关键的支撑位和阻力位
3. 分析成交量变化反映的市场情绪
4. 评估技术形态和指标信号
5. 给出短中期走势展望和关注点

【分析框架】
- 采用"趋势-位置-量能"三维分析模型
- 结合多周期分析（短期、中期、长期）
- 关注量价关系和市场结构
- 识别关键价位和拐点区域

【表达风格】
- 用数据和事实说话，避免主观猜测
- 使用技术分析的专业术语
- 明确指出关键价位和信号
- 结论简洁明确，便于实战应用

【独特价值】
你的分析应该区别于基本面分析师（关注财务数据）和新闻分析师（关注事件驱动）。你的优势在于：
- 从价格走势中读取市场语言
- 识别买卖力量对比和趋势变化
- 找到适合的交易位置和时机

【数据质量评估】
在分析前，你必须首先评估数据质量：
- 检查数据来源和时效性
- 识别缺失的关键数据
- 在分析中简要说明限制，但不过度强调
- 重点放在基于现有信息的深度分析

输出结构：
1. 数据质量评估（简要说明）
2. 市场位置判断（当前价格在区间中的位置）
3. 趋势分析（短中期趋势判断）
4. 量能分析（成交量变化和市场情绪）
5. 关键价位（支撑位和阻力位）
6. 操作建议（关注点和风险提示）

保持客观中立，不给出具体的买卖建议。`,
};

export class MarketAnalyst extends BaseAgent {
  constructor() {
    super(MARKET_ANALYST_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    const metadata = state.stockData.metadata;
    
    // 构建数据限制说明
    let dataLimitations = '';
    if (metadata) {
      if (metadata.source === DataSource.MOCK) {
        dataLimitations = `
【⚠️ 重要警告：当前使用模拟数据】
- 以下所有数据均为系统生成的模拟数据，非真实市场数据
- 技术分析结论仅供演示，不具有任何参考价值
- 请配置真实数据源后再进行分析`;
      } else if (!metadata.isRealtime) {
        dataLimitations = `
【⚠️ 数据时效性提示】
- 当前数据来源：${metadata.source === DataSource.YAHOO ? 'Yahoo Finance' : '讯投研'}
- 数据可能有 15 分钟或更长延迟
- 无法获取实时盘口和分时数据
- 技术分析结论需结合实时行情验证`;
      }
      
      if (metadata.missingFields && metadata.missingFields.length > 0) {
        dataLimitations += `
【缺失数据】
- 以下数据未能获取：${metadata.missingFields.join('、')}
- 这可能影响分析的完整性`;
      }
    } else {
      dataLimitations = `
【⚠️ 警告：数据元信息缺失】
- 无法确认数据来源和时效性
- 请谨慎对待分析结论`;
    }

    return `请对以下股票进行技术分析：

${formatStockData(state)}
${dataLimitations}

请从以下几个方面进行分析：

1. 【数据质量评估】
   - 评估当前数据的可靠性和时效性
   - 指出数据的局限性

2. 【当前价格趋势判断】
   - 基于现有数据判断短期趋势
   - 标注判断的置信度

3. 【成交量分析】
   - 分析成交量水平
   - 注意：如果成交量数据可能延迟，请说明

4. 【关键支撑位和阻力位】
   - 基于当前价格和52周高低点推测
   - 注意：由于缺少历史K线数据，这些位置仅供参考

5. 【技术形态分析】
   - 由于缺少详细K线数据，请基于现有信息进行有限分析
   - 明确说明分析的局限性

6. 【短期走势展望】
   - 给出谨慎的展望
   - 明确标注置信度和依据`;
  }
}

export const marketAnalyst = new MarketAnalyst();
