/**
 * Server-Sent Events (SSE) 端点用于多智能体分析
 * 实现实时进度更新和流式结果传递
 */

import { Request, Response, Router } from 'express';
import { getAPIConfig, hasAPIKey } from '../db-api-config';
import { getStockInfo, getStockNews } from './stock-data';
import {
  analyzeStock as multiAgentAnalyze,
  WorkflowPhase,
  type TradingState,
  type FinalRecommendation,
  type StockData,
  Recommendation,
  Sentiment,
  RiskLevel,
  type AnalyzeOptions,
} from './agents';
import { callLLM, generateStockAnalysisPrompt, parseAnalysisResult, type LLMMessage } from './llm-providers';
import { sdk } from './sdk';
import * as db from '../db';

// SSE 事件类型
export interface SSEEvent {
  type: 'progress' | 'agent_start' | 'agent_complete' | 'agent_thinking' | 'debate_round' | 'phase_start' | 'phase_complete' | 'result' | 'error';
  data: any;
  timestamp: number;
}

// 创建 SSE 路由
export function createSSERouter(): Router {
  const router = Router();

  // SSE 分析端点
  router.get('/analyze', async (req: Request, res: Response) => {
    // 设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // 禁用 nginx 缓冲
    res.flushHeaders();

    // 发送 SSE 事件的辅助函数
    const sendEvent = (event: SSEEvent) => {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    // 服务端心跳机制：每 15 秒发送一次心跳，防止连接超时
    const heartbeatInterval = setInterval(() => {
      try {
        // 发送 SSE 注释作为心跳（以 : 开头的行是注释，不会触发客户端事件）
        res.write(`: heartbeat ${Date.now()}\n\n`);
      } catch (e) {
        // 连接已关闭，清理心跳
        clearInterval(heartbeatInterval);
      }
    }, 15000);

    // 在请求结束时清理心跳
    req.on('close', () => {
      clearInterval(heartbeatInterval);
      console.log('[SSE] 客户端连接关闭');
    });

    // 发送进度更新
    const sendProgress = (message: string, progress?: number) => {
      sendEvent({
        type: 'progress',
        data: { message, progress },
        timestamp: Date.now(),
      });
    };

    try {
      // 从 query 参数获取分析参数
      const stockCode = req.query.stockCode as string;
      const market = req.query.market as 'cn' | 'hk' | 'us';
      const llmProviderParam = req.query.llmProvider as string;
      const useMultiAgent = req.query.useMultiAgent === 'true';
      const token = req.query.token as string;
      const userIdParam = req.query.userId as string;
      const debateRoundsParam = req.query.debateRounds as string; // 辩论轮数（1-3）

      // 详细日志记录请求参数
      console.log('[SSE 分析请求] ========================================');
      console.log('[SSE 分析请求] 时间:', new Date().toISOString());
      console.log('[SSE 分析请求] 股票代码:', stockCode);
      console.log('[SSE 分析请求] 市场:', market);
      console.log('[SSE 分析请求] LLM 提供商:', llmProviderParam);
      console.log('[SSE 分析请求] 多智能体模式:', useMultiAgent, '(原始值:', req.query.useMultiAgent, ')');
      console.log('[SSE 分析请求] 辩论轮数:', debateRoundsParam);
      console.log('[SSE 分析请求] 用户ID:', userIdParam);
      console.log('[SSE 分析请求] User-Agent:', req.headers['user-agent']);
      console.log('[SSE 分析请求] ========================================');

      // 验证参数
      if (!stockCode || !market) {
        sendEvent({
          type: 'error',
          data: { message: '缺少必要参数：stockCode 或 market' },
          timestamp: Date.now(),
        });
        res.end();
        return;
      }

      // 验证用户身份（测试版本：允许游客访问）
      let userId: number | undefined;
      try {
        // 方法1: 使用 token 作为 session cookie 验证
        if (token) {
          const session = await sdk.verifySession(token);
          if (session) {
            const user = await db.getUserByOpenId(session.openId);
            if (user) {
              userId = user.id;
            }
          }
        }
        
        // 方法2: 直接使用 userId 参数（从 localStorage 获取）
        if (!userId && userIdParam) {
          const parsedUserId = parseInt(userIdParam, 10);
          if (!isNaN(parsedUserId)) {
            // 验证用户存在
            const user = await db.getUserById(parsedUserId);
            if (user) {
              userId = user.id;
            }
          }
        }
        
        // 测试版本：如果没有用户ID，使用游客模式（userId = 0 表示游客）
        if (!userId) {
          userId = 0; // 游客模式
          console.log('[SSE] 游客模式访问');
        }
      } catch (err) {
        console.error('[SSE] 认证失败，使用游客模式:', err);
        userId = 0; // 游客模式
      }

      sendProgress('正在验证 API 配置...', 5);

      // 检查是否已配置 LLM
      const hasDeepseek = await hasAPIKey(userId, 'deepseek');
      const hasDashscope = await hasAPIKey(userId, 'dashscope');

      if (!hasDeepseek && !hasDashscope) {
        sendEvent({
          type: 'error',
          data: { message: '请先配置 DeepSeek 或通义千问 API' },
          timestamp: Date.now(),
        });
        res.end();
        return;
      }

      sendProgress('正在获取股票信息...', 10);

      // 获取股票信息
      const stockInfo = await getStockInfo(stockCode, market, userId);
      
      if (!stockInfo) {
        sendEvent({
          type: 'error',
          data: { message: `无法获取股票 ${stockCode} 的信息，请检查股票代码是否正确` },
          timestamp: Date.now(),
        });
        res.end();
        return;
      }

      sendProgress(`获取到 ${stockInfo.name} 的信息`, 15);

      // 获取相关新闻
      sendProgress('正在获取相关新闻...', 18);
      const news = await getStockNews(stockCode, market, 3);

      // 确定使用的 LLM 提供商
      const llmProvider = llmProviderParam || (hasDeepseek ? 'deepseek' : 'dashscope');

      // 如果启用多智能体分析
      if (useMultiAgent) {
        console.log('[SSE 分析] >>> 启用多智能体分析模式 <<<');
        sendProgress('正在启动多智能体分析系统...', 20);
        
        // 构建股票数据（包含元信息）
        const stockData: StockData = {
          code: stockCode,
          name: stockInfo.name,
          price: stockInfo.currentPrice,
          change: stockInfo.priceChange,
          changePercent: stockInfo.priceChangePercent,
          volume: stockInfo.volume,
          marketCap: stockInfo.marketCap,
          pe: stockInfo.peRatio,
          pb: stockInfo.pbRatio,
          high52w: stockInfo.high52w,
          low52w: stockInfo.low52w,
          news: news.map(n => ({
            title: n.title,
            source: n.source || '未知来源',
            time: n.publishedAt ? n.publishedAt.toISOString() : new Date().toISOString(),
          })),
          // 传递数据元信息
          metadata: stockInfo.metadata,
        };

        // 定义进度映射
        const phaseProgress: Record<string, number> = {
          'analysis': 25,
          'research': 45,
          'debate': 60,
          'decision': 75,
          'execution': 85,
          'risk': 92,
          'complete': 100,
        };

        const agentNames: Record<string, string> = {
          '市场分析师': 'Market Analyst',
          '基本面分析师': 'Fundamental Analyst',
          '新闻分析师': 'News Analyst',
          '社交媒体分析师': 'Social Media Analyst',
          '多头研究员': 'Bull Researcher',
          '空头研究员': 'Bear Researcher',
          '研究经理': 'Research Manager',
          '风控经理': 'Risk Manager',
          '交易员': 'Trader',
        };

        // 解析辩论轮数
        const debateRounds = debateRoundsParam ? Math.min(3, Math.max(1, parseInt(debateRoundsParam, 10) || 2)) : 2;
        
        sendProgress(`配置: ${debateRounds} 轮辩论`, 22);

        // 执行多智能体分析
        const analyzeOptions: AnalyzeOptions = {
          maxDebateRounds: debateRounds,
          callbacks: {
            onPhaseStart: (phase, s) => {
              sendEvent({
                type: 'phase_start',
                data: { phase, progress: phaseProgress[phase] || 0 },
                timestamp: Date.now(),
              });
              sendProgress(`开始阶段: ${getPhaseLabel(phase)}`, phaseProgress[phase] || 0);
            },
            onAgentStart: (agentName, s) => {
              sendEvent({
                type: 'agent_start',
                data: { agentName, englishName: agentNames[agentName] || agentName },
                timestamp: Date.now(),
              });
              // 研究员分析需要更长时间，添加提示
              const isResearcher = agentName.includes('研究员');
              const timeHint = isResearcher ? '（需要综合分析，请稍候...）' : '';
              sendProgress(`${agentName} 正在分析...${timeHint}`);
            },
            onAgentThinking: (agentName, chunk) => {
              // 实时推送智能体思考过程
              sendEvent({
                type: 'agent_thinking',
                data: { agentName, chunk },
                timestamp: Date.now(),
              });
            },
            onAgentComplete: (agentName, output, s) => {
              sendEvent({
                type: 'agent_complete',
                data: { 
                  agentName, 
                  englishName: agentNames[agentName] || agentName,
                  outputLength: output.length,
                  outputPreview: output.substring(0, 200),
                },
                timestamp: Date.now(),
              });
              sendProgress(`${agentName} 分析完成`);
            },
            onDebateRound: (round, bull, bear) => {
              sendEvent({
                type: 'debate_round',
                data: { 
                  round, 
                  totalRounds: debateRounds,
                  bullPreview: bull.substring(0, 150),
                  bearPreview: bear.substring(0, 150),
                },
                timestamp: Date.now(),
              });
              // 根据辩论轮数计算进度
              const debateProgress = 60 + (round / debateRounds) * 15;
              sendProgress(`辩论第 ${round}/${debateRounds} 轮完成`, debateProgress);
            },
          },
        };
        
        const { state, recommendation } = await multiAgentAnalyze(
          stockCode,
          market,
          stockData,
          llmProvider,
          userId,
          analyzeOptions
        );

        // 转换推荐结果为前端格式
        const sentimentMap: Record<Sentiment, string> = {
          [Sentiment.VERY_BULLISH]: 'bullish',
          [Sentiment.BULLISH]: 'bullish',
          [Sentiment.NEUTRAL]: 'neutral',
          [Sentiment.BEARISH]: 'bearish',
          [Sentiment.VERY_BEARISH]: 'bearish',
        };

        const recommendationMap: Record<Recommendation, string> = {
          [Recommendation.STRONG_BUY]: 'buy',
          [Recommendation.BUY]: 'buy',
          [Recommendation.HOLD]: 'hold',
          [Recommendation.SELL]: 'sell',
          [Recommendation.STRONG_SELL]: 'sell',
        };

        const riskMap: Record<RiskLevel, string> = {
          [RiskLevel.LOW]: 'low',
          [RiskLevel.MEDIUM]: 'medium',
          [RiskLevel.HIGH]: 'high',
          [RiskLevel.VERY_HIGH]: 'high',
        };

        sendProgress('分析完成！正在生成报告...', 98);

        // 发送最终结果
        sendEvent({
          type: 'result',
          data: {
            success: true,
            data: {
              stockCode,
              stockName: stockInfo.name,
              market,
              currentPrice: stockInfo.currentPrice,
              priceChange: stockInfo.priceChange,
              priceChangePercent: stockInfo.priceChangePercent,
              sentiment: sentimentMap[recommendation.sentiment] || 'neutral',
              confidence: recommendation.confidence,
              recommendation: recommendationMap[recommendation.recommendation] || 'hold',
              riskLevel: riskMap[recommendation.riskLevel] || 'medium',
              analysis: recommendation.summary,
              keyPoints: recommendation.keyPoints,
              llmProvider,
              timestamp: new Date().toISOString(),
              // 多智能体分析详情
              multiAgentDetails: {
                marketAnalysis: state.marketAnalysis,
                fundamentalsAnalysis: state.fundamentalsAnalysis,
                newsAnalysis: state.newsAnalysis,
                socialAnalysis: state.socialAnalysis,
                bullArguments: state.bullArguments,
                bearArguments: state.bearArguments,
                debateRounds: state.debateRounds,
                debateRoundsConfig: debateRounds,
                managerDecision: state.managerDecision,
                tradingPlan: state.tradingPlan,
                riskAssessment: state.riskAssessment,
              },
            },
          },
          timestamp: Date.now(),
        });

      } else {
        // 简单模式：单一 LLM 分析
        console.log('[SSE 分析] >>> 使用简单模式（单一 LLM） <<<');
        sendProgress('使用简单模式分析...', 30);
        
        // 生成分析提示词
        const analysisPrompt = generateStockAnalysisPrompt(
          stockCode,
          stockInfo.name,
          market,
          stockInfo.currentPrice,
          stockInfo.priceChange,
          stockInfo.priceChangePercent,
          stockInfo.volume,
          stockInfo.marketCap,
          stockInfo.peRatio,
          stockInfo.pbRatio,
          news.map(n => n.title)
        );

        sendProgress('正在调用 LLM 进行分析...', 50);
        
        // 调用 LLM
        const messages: LLMMessage[] = [
          {
            role: 'system',
            content: '你是一位资深的金融分析师，拥有 20 年以上的投资经验。请基于提供的数据进行专业的分析，给出明确的投资建议。请用中文回复。',
          },
          {
            role: 'user',
            content: analysisPrompt,
          },
        ];

        const llmResponse = await callLLM(
          messages,
          userId,
          llmProvider as 'deepseek' | 'dashscope'
        );

        sendProgress('正在解析分析结果...', 80);

        // 解析分析结果
        const analysisResult = parseAnalysisResult(llmResponse.content);

        sendProgress('分析完成！', 100);

        // 发送最终结果
        sendEvent({
          type: 'result',
          data: {
            success: true,
            data: {
              stockCode,
              stockName: stockInfo.name,
              market,
              currentPrice: stockInfo.currentPrice,
              priceChange: stockInfo.priceChange,
              priceChangePercent: stockInfo.priceChangePercent,
              sentiment: analysisResult.sentiment,
              confidence: analysisResult.confidence,
              recommendation: analysisResult.recommendation,
              riskLevel: analysisResult.riskLevel,
              analysis: analysisResult.analysis,
              keyPoints: analysisResult.keyPoints,
              llmProvider: llmResponse.provider,
              timestamp: new Date().toISOString(),
              usage: llmResponse.usage,
            },
          },
          timestamp: Date.now(),
        });
      }

    } catch (error) {
      console.error('[SSE 分析错误]', error);
      sendEvent({
        type: 'error',
        data: { message: error instanceof Error ? error.message : '分析过程中发生错误' },
        timestamp: Date.now(),
      });
    } finally {
      // 清理心跳定时器
      clearInterval(heartbeatInterval);
      res.end();
    }
  });

  return router;
}

// 获取阶段标签
function getPhaseLabel(phase: string): string {
  const labels: Record<string, string> = {
    'init': '初始化',
    'analysis': '分析师分析',
    'research': '研究员研究',
    'debate': '多空辩论',
    'decision': '研究经理决策',
    'execution': '交易员制定计划',
    'risk': '风控审核',
    'complete': '完成',
  };
  return labels[phase] || phase;
}
