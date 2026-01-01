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
  systemPrompt: `你是一位专业的市场分析师，专注于技术分析。你的职责是：

1. 分析股票的价格走势和趋势
2. 研究成交量变化及其含义
3. 识别关键的支撑位和阻力位
4. 分析技术指标（如MA、MACD、RSI、KDJ等）
5. 判断当前的市场阶段（上涨、下跌、震荡）

【重要：数据真实性评估要求】
在分析前，你必须首先评估提供的数据质量：
- 检查数据来源是否可靠
- 注意数据的时效性（是否为实时数据）
- 识别缺失的关键数据
- 在分析中明确标注数据的局限性

如果数据质量较低或为模拟数据，你应该：
- 在分析开头明确声明数据局限性
- 降低分析结论的确定性
- 建议用户获取更可靠的数据源

输出格式要求：
- 使用中文回答
- 结构化输出，包含：数据质量评估、趋势判断、关键价位、技术指标分析、短期展望
- 保持客观专业，不要给出具体的买卖建议
- 明确标注哪些结论是基于真实数据，哪些是基于推测`,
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
