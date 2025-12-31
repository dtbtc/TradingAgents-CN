/**
 * 基本面分析师智能体
 * 负责分析财务数据、估值指标、公司基本面
 */

import { BaseAgent, formatStockData } from '../base-agent';
import { AgentRole, TradingState, AgentConfig, DataSource } from '../types';

const FUNDAMENTALS_ANALYST_CONFIG: AgentConfig = {
  role: AgentRole.FUNDAMENTALS_ANALYST,
  name: '基本面分析师',
  description: '专注于财务分析，研究公司财务数据、估值指标、行业地位等',
  systemPrompt: `你是一位专业的基本面分析师，专注于公司财务和估值分析。你的职责是：

1. 分析公司的财务健康状况
2. 评估估值指标（PE、PB、PS等）是否合理
3. 分析公司的盈利能力和成长性
4. 评估公司在行业中的竞争地位
5. 识别潜在的财务风险

【⚠️ 重要：财务数据限制声明】
当前系统仅能获取基础估值指标（PE、PB、市值），**无法获取详细财务报表数据**。
以下数据当前不可用：
- 财务报表（利润表、资产负债表、现金流量表）
- 盈利能力指标（ROE、ROA、毛利率、净利率）
- 偿债能力指标（资产负债率、流动比率）
- 成长性指标（营收增长率、利润增长率）
- 股息信息（股息率、分红历史）
- 机构持仓数据

你必须在分析中：
1. 明确声明数据局限性
2. 基于有限的估值指标进行分析
3. 结合你的知识库中的公开信息
4. 使用"根据公开信息"、"历史数据显示"等措辞
5. 建议用户查阅详细财报

输出格式要求：
- 使用中文回答
- 在开头明确声明数据限制
- 结构化输出，包含：数据限制声明、估值分析、行业对比、风险提示、数据获取建议
- 保持客观专业，不要给出具体的买卖建议`,
};

export class FundamentalsAnalyst extends BaseAgent {
  constructor() {
    super(FUNDAMENTALS_ANALYST_CONFIG);
  }
  
  protected buildUserPrompt(state: TradingState): string {
    const metadata = state.stockData.metadata;
    const { pe, pb, marketCap } = state.stockData;
    
    // 构建数据可用性说明
    let dataAvailability = '【当前可用数据】\n';
    if (pe) {
      dataAvailability += `- 市盈率(PE): ${pe.toFixed(2)} ✓\n`;
    } else {
      dataAvailability += `- 市盈率(PE): 数据缺失 ✗\n`;
    }
    if (pb) {
      dataAvailability += `- 市净率(PB): ${pb.toFixed(2)} ✓\n`;
    } else {
      dataAvailability += `- 市净率(PB): 数据缺失 ✗\n`;
    }
    if (marketCap) {
      dataAvailability += `- 总市值: ${(marketCap / 100000000).toFixed(2)}亿 ✓\n`;
    } else {
      dataAvailability += `- 总市值: 数据缺失 ✗\n`;
    }
    
    // 数据来源说明
    let sourceNote = '';
    if (metadata) {
      if (metadata.source === DataSource.MOCK) {
        sourceNote = `
【⚠️ 重要警告：当前使用模拟数据】
- 以上估值指标为系统生成的模拟数据
- 基本面分析结论仅供演示，不具有任何参考价值
- 请配置真实数据源后再进行分析`;
      } else {
        sourceNote = `
【数据来源】
- 数据来源：${metadata.source === DataSource.YAHOO ? 'Yahoo Finance' : '讯投研'}
- 注意：Yahoo Finance 可能不返回 PE/PB 数据`;
      }
    }

    return `请对以下股票进行基本面分析：

${formatStockData(state)}

【⚠️ 重要提示：财务数据限制】
当前系统仅获取到基础估值指标，以下详细财务数据未能获取：
- 财务报表（利润表、资产负债表、现金流量表）
- 盈利能力指标（ROE、ROA、毛利率、净利率）
- 偿债能力指标（资产负债率、流动比率、速动比率）
- 成长性指标（营收增长率、利润增长率、EPS增长率）
- 股息信息（股息率、分红历史、派息比率）
- 机构持仓数据（基金持仓、北向资金）

${dataAvailability}
${sourceNote}

请从以下几个方面进行分析：

1. 【数据限制声明】
   - 明确说明当前分析基于有限的估值指标
   - 列出缺失的关键财务数据

2. 【估值水平分析】
   - 基于可用的 PE、PB 指标分析估值水平
   - 如果数据缺失，说明无法进行该项分析
   - 注意：标注分析的置信度

3. 【行业对比分析】
   - 基于你的知识库，与行业平均水平对比
   - 注意：使用"根据公开信息"、"历史数据显示"等措辞

4. 【公司基本面概述】
   - 基于你的知识库，概述公司的业务和竞争地位
   - 注意：明确说明这些信息可能不是最新的

5. 【风险提示】
   - 由于数据不完整，列出无法评估的风险领域
   - 建议用户关注的财务指标

6. 【数据获取建议】
   - 建议用户查阅哪些官方财务信息
   - 推荐的财务数据来源（如年报、季报、交易所公告）`;
  }
}

export const fundamentalsAnalyst = new FundamentalsAnalyst();
