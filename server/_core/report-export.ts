/**
 * 分析报告导出服务
 * 支持 Markdown 和 PDF 格式导出
 */

import { Request, Response, Router } from 'express';
import { getAnalysisHistoryById } from '../db';
import * as db from '../db';
import { sdk } from './sdk';

// 报告数据接口
export interface ReportData {
  id: number;
  stockCode: string;
  stockName: string | null;
  market: string;
  llmProvider: string;
  useMultiAgent: boolean;
  debateRounds: number;
  currentPrice: string | null;
  priceChange: string | null;
  priceChangePercent: string | null;
  sentiment: string | null;
  recommendation: string | null;
  riskLevel: string | null;
  confidence: number | null;
  keyPoints: string[];
  marketAnalysis: string | null;
  fundamentalAnalysis: string | null;
  newsAnalysis: string | null;
  socialAnalysis: string | null;
  bullAnalysis: string | null;
  bearAnalysis: string | null;
  debateHistory: any[] | null;
  researchDecision: string | null;
  tradingPlan: any | null;
  riskAssessment: any | null;
  analysisDuration: number | null;
  createdAt: string;
}

/**
 * 生成 Markdown 格式报告
 */
export function generateMarkdownReport(data: ReportData): string {
  const marketLabels: Record<string, string> = {
    cn: 'A股',
    hk: '港股',
    us: '美股',
  };

  const sentimentLabels: Record<string, string> = {
    bullish: '看多 📈',
    bearish: '看空 📉',
    neutral: '中立 ➡️',
  };

  const recommendationLabels: Record<string, string> = {
    buy: '买入 🟢',
    sell: '卖出 🔴',
    hold: '持有 🟡',
  };

  const riskLabels: Record<string, string> = {
    low: '低风险 🟢',
    medium: '中等风险 🟡',
    high: '高风险 🔴',
  };

  const llmLabels: Record<string, string> = {
    deepseek: 'DeepSeek',
    dashscope: '通义千问',
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  let md = `# ${data.stockName || data.stockCode} (${data.stockCode}) 分析报告

> 生成时间: ${formatDate(data.createdAt)}
> 市场: ${marketLabels[data.market] || data.market}
> LLM 提供商: ${llmLabels[data.llmProvider] || data.llmProvider}
> 分析模式: ${data.useMultiAgent ? `多智能体 (${data.debateRounds} 轮辩论)` : '简单模式'}
${data.analysisDuration ? `> 分析耗时: ${Math.round(data.analysisDuration / 60)} 分钟` : ''}

---

## 📊 股票信息

| 指标 | 数值 |
|------|------|
| 股票代码 | ${data.stockCode} |
| 股票名称 | ${data.stockName || '-'} |
| 当前价格 | ¥${data.currentPrice || '-'} |
| 涨跌幅 | ${data.priceChange || '-'} (${data.priceChangePercent || '-'}) |

---

## 📈 分析结论

| 指标 | 结果 |
|------|------|
| 情绪 | ${sentimentLabels[data.sentiment || ''] || data.sentiment || '-'} |
| 建议 | ${recommendationLabels[data.recommendation || ''] || data.recommendation || '-'} |
| 风险等级 | ${riskLabels[data.riskLevel || ''] || data.riskLevel || '-'} |
| 置信度 | ${data.confidence ? `${data.confidence}%` : '-'} |

`;

  // 关键要点
  if (data.keyPoints && data.keyPoints.length > 0) {
    md += `### 🔑 关键要点

`;
    data.keyPoints.forEach((point, index) => {
      md += `${index + 1}. ${point}\n`;
    });
    md += '\n';
  }

  // 多智能体分析详情
  if (data.useMultiAgent) {
    md += `---

## 🤖 多智能体分析详情

`;

    // 市场分析
    if (data.marketAnalysis) {
      md += `### 📈 市场分析师

${data.marketAnalysis}

`;
    }

    // 基本面分析
    if (data.fundamentalAnalysis) {
      md += `### 📊 基本面分析师

${data.fundamentalAnalysis}

`;
    }

    // 新闻分析
    if (data.newsAnalysis) {
      md += `### 📰 新闻分析师

${data.newsAnalysis}

`;
    }

    // 社交媒体分析
    if (data.socialAnalysis) {
      md += `### 💬 社交媒体分析师

${data.socialAnalysis}

`;
    }

    // 多空辩论
    md += `---

## ⚔️ 多空辩论

`;

    if (data.bullAnalysis) {
      md += `### 🐂 多头研究员观点

${data.bullAnalysis}

`;
    }

    if (data.bearAnalysis) {
      md += `### 🐻 空头研究员观点

${data.bearAnalysis}

`;
    }

    // 辩论历史
    if (data.debateHistory && data.debateHistory.length > 0) {
      md += `### 📜 辩论记录

`;
      data.debateHistory.forEach((round: any) => {
        md += `#### 第 ${round.round} 轮

**多头论点:**
${round.bullArgument || '-'}

**空头论点:**
${round.bearArgument || '-'}

`;
      });
    }

    // 研究经理决策
    if (data.researchDecision) {
      md += `---

## 👔 研究经理决策

${data.researchDecision}

`;
    }

    // 交易计划
    if (data.tradingPlan) {
      md += `---

## 📋 交易计划

`;
      if (typeof data.tradingPlan === 'object') {
        md += `| 项目 | 内容 |
|------|------|
| 操作建议 | ${data.tradingPlan.action || '-'} |
| 入场价格 | ${data.tradingPlan.entryPrice ? `¥${data.tradingPlan.entryPrice}` : '-'} |
| 止损价格 | ${data.tradingPlan.stopLoss ? `¥${data.tradingPlan.stopLoss}` : '-'} |
| 目标价格 | ${data.tradingPlan.targetPrice ? `¥${data.tradingPlan.targetPrice}` : '-'} |
| 仓位建议 | ${data.tradingPlan.positionSize || '-'} |

**理由:**
${data.tradingPlan.reasoning || '-'}

`;
      } else {
        md += `${data.tradingPlan}\n\n`;
      }
    }

    // 风险评估
    if (data.riskAssessment) {
      md += `---

## ⚠️ 风险评估

`;
      if (typeof data.riskAssessment === 'object') {
        md += `**风险等级:** ${riskLabels[data.riskAssessment.level] || data.riskAssessment.level || '-'}

`;
        if (data.riskAssessment.factors && data.riskAssessment.factors.length > 0) {
          md += `**风险因素:**
`;
          data.riskAssessment.factors.forEach((factor: string) => {
            md += `- ${factor}\n`;
          });
          md += '\n';
        }

        if (data.riskAssessment.mitigations && data.riskAssessment.mitigations.length > 0) {
          md += `**风险缓解措施:**
`;
          data.riskAssessment.mitigations.forEach((mitigation: string) => {
            md += `- ${mitigation}\n`;
          });
          md += '\n';
        }
      } else {
        md += `${data.riskAssessment}\n\n`;
      }
    }
  }

  // 免责声明
  md += `---

## ⚠️ 免责声明

本报告由 TradingAgents-CN 多智能体系统自动生成，仅供参考，不构成任何投资建议。投资有风险，入市需谨慎。请在做出任何投资决策前，咨询专业的金融顾问。

---

*报告 ID: ${data.id}*
`;

  return md;
}

/**
 * 创建报告导出路由
 */
export function createExportRouter(): Router {
  const router = Router();

  // 导出 Markdown 报告
  router.get('/markdown/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id, 10);
      const token = req.query.token as string;
      const userIdParam = req.query.userId as string;

      if (isNaN(id)) {
        res.status(400).json({ error: '无效的报告 ID' });
        return;
      }

      // 验证用户身份
      let userId: number | undefined;
      
      if (token) {
        const session = await sdk.verifySession(token);
        if (session) {
          const user = await db.getUserByOpenId(session.openId);
          if (user) {
            userId = user.id;
          }
        }
      }
      
      if (!userId && userIdParam) {
        const parsedUserId = parseInt(userIdParam, 10);
        if (!isNaN(parsedUserId)) {
          const user = await db.getUserById(parsedUserId);
          if (user) {
            userId = user.id;
          }
        }
      }

      if (!userId) {
        res.status(401).json({ error: '用户认证失败' });
        return;
      }

      // 获取分析历史
      const history = await getAnalysisHistoryById(id, userId);
      
      if (!history) {
        res.status(404).json({ error: '报告不存在或无权访问' });
        return;
      }

      // 转换数据格式
      const reportData: ReportData = {
        id: history.id,
        stockCode: history.stockCode,
        stockName: history.stockName,
        market: history.market,
        llmProvider: history.llmProvider,
        useMultiAgent: history.useMultiAgent === 1,
        debateRounds: history.debateRounds,
        currentPrice: history.currentPrice,
        priceChange: history.priceChange,
        priceChangePercent: history.priceChangePercent,
        sentiment: history.sentiment,
        recommendation: history.recommendation,
        riskLevel: history.riskLevel,
        confidence: history.confidence,
        keyPoints: history.keyPoints ? JSON.parse(history.keyPoints) : [],
        marketAnalysis: history.marketAnalysis ? JSON.parse(history.marketAnalysis) : null,
        fundamentalAnalysis: history.fundamentalAnalysis ? JSON.parse(history.fundamentalAnalysis) : null,
        newsAnalysis: history.newsAnalysis ? JSON.parse(history.newsAnalysis) : null,
        socialAnalysis: history.socialAnalysis ? JSON.parse(history.socialAnalysis) : null,
        bullAnalysis: history.bullAnalysis ? JSON.parse(history.bullAnalysis) : null,
        bearAnalysis: history.bearAnalysis ? JSON.parse(history.bearAnalysis) : null,
        debateHistory: history.debateHistory ? JSON.parse(history.debateHistory) : null,
        researchDecision: history.researchDecision ? JSON.parse(history.researchDecision) : null,
        tradingPlan: history.tradingPlan ? JSON.parse(history.tradingPlan) : null,
        riskAssessment: history.riskAssessment ? JSON.parse(history.riskAssessment) : null,
        analysisDuration: history.analysisDuration,
        createdAt: history.createdAt.toISOString(),
      };

      // 生成 Markdown
      const markdown = generateMarkdownReport(reportData);

      // 设置响应头
      const filename = `${history.stockCode}_analysis_${new Date().toISOString().split('T')[0]}.md`;
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
      
      res.send(markdown);
    } catch (error) {
      console.error('[导出] Markdown 导出失败:', error);
      res.status(500).json({ error: '导出失败' });
    }
  });

  // 导出 JSON 报告（用于前端生成 PDF）
  router.get('/json/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id, 10);
      const token = req.query.token as string;
      const userIdParam = req.query.userId as string;

      if (isNaN(id)) {
        res.status(400).json({ error: '无效的报告 ID' });
        return;
      }

      // 验证用户身份
      let userId: number | undefined;
      
      if (token) {
        const session = await sdk.verifySession(token);
        if (session) {
          const user = await db.getUserByOpenId(session.openId);
          if (user) {
            userId = user.id;
          }
        }
      }
      
      if (!userId && userIdParam) {
        const parsedUserId = parseInt(userIdParam, 10);
        if (!isNaN(parsedUserId)) {
          const user = await db.getUserById(parsedUserId);
          if (user) {
            userId = user.id;
          }
        }
      }

      if (!userId) {
        res.status(401).json({ error: '用户认证失败' });
        return;
      }

      // 获取分析历史
      const history = await getAnalysisHistoryById(id, userId);
      
      if (!history) {
        res.status(404).json({ error: '报告不存在或无权访问' });
        return;
      }

      // 转换数据格式
      const reportData: ReportData = {
        id: history.id,
        stockCode: history.stockCode,
        stockName: history.stockName,
        market: history.market,
        llmProvider: history.llmProvider,
        useMultiAgent: history.useMultiAgent === 1,
        debateRounds: history.debateRounds,
        currentPrice: history.currentPrice,
        priceChange: history.priceChange,
        priceChangePercent: history.priceChangePercent,
        sentiment: history.sentiment,
        recommendation: history.recommendation,
        riskLevel: history.riskLevel,
        confidence: history.confidence,
        keyPoints: history.keyPoints ? JSON.parse(history.keyPoints) : [],
        marketAnalysis: history.marketAnalysis ? JSON.parse(history.marketAnalysis) : null,
        fundamentalAnalysis: history.fundamentalAnalysis ? JSON.parse(history.fundamentalAnalysis) : null,
        newsAnalysis: history.newsAnalysis ? JSON.parse(history.newsAnalysis) : null,
        socialAnalysis: history.socialAnalysis ? JSON.parse(history.socialAnalysis) : null,
        bullAnalysis: history.bullAnalysis ? JSON.parse(history.bullAnalysis) : null,
        bearAnalysis: history.bearAnalysis ? JSON.parse(history.bearAnalysis) : null,
        debateHistory: history.debateHistory ? JSON.parse(history.debateHistory) : null,
        researchDecision: history.researchDecision ? JSON.parse(history.researchDecision) : null,
        tradingPlan: history.tradingPlan ? JSON.parse(history.tradingPlan) : null,
        riskAssessment: history.riskAssessment ? JSON.parse(history.riskAssessment) : null,
        analysisDuration: history.analysisDuration,
        createdAt: history.createdAt.toISOString(),
      };

      // 同时返回 Markdown 内容
      const markdown = generateMarkdownReport(reportData);

      res.json({
        success: true,
        data: reportData,
        markdown,
      });
    } catch (error) {
      console.error('[导出] JSON 导出失败:', error);
      res.status(500).json({ error: '导出失败' });
    }
  });

  // 从当前分析结果生成 Markdown（不需要保存到数据库）
  router.post('/markdown/generate', async (req: Request, res: Response) => {
    try {
      const data = req.body as ReportData;
      
      if (!data || !data.stockCode) {
        res.status(400).json({ error: '无效的报告数据' });
        return;
      }

      // 生成 Markdown
      const markdown = generateMarkdownReport(data);

      res.json({
        success: true,
        markdown,
      });
    } catch (error) {
      console.error('[导出] Markdown 生成失败:', error);
      res.status(500).json({ error: '生成失败' });
    }
  });

  return router;
}
