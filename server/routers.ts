import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import { 
  getAPIConfig, 
  saveAPIConfig, 
  updateAPIKey, 
  deleteAPIKey,
  deleteAllAPIConfigs,
  hasAPIKey,
  type APIConfigData 
} from "./db-api-config";
import { validateAPIKey, testAPIConnection, maskAPIKey } from "./_core/encryption";
import { 
  callLLM, 
  generateStockAnalysisPrompt, 
  parseAnalysisResult,
  type LLMMessage 
} from "./_core/llm-providers";
import { getStockInfo, getStockNews } from "./_core/stock-data";
import {
  analyzeStock as multiAgentAnalyze,
  WorkflowPhase,
  type TradingState,
  type FinalRecommendation,
  type StockData,
  Recommendation,
  Sentiment,
  RiskLevel,
} from "./_core/agents";
import {
  saveAnalysisHistory,
  getAnalysisHistoryList,
  getAnalysisHistoryById,
  deleteAnalysisHistory,
  getAnalysisHistoryCount,
} from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // API 配置相关的路由
  apiConfig: router({
    // 获取用户的 API 配置
    getConfig: protectedProcedure.query(async ({ ctx }) => {
      try {
        const config = await getAPIConfig(ctx.user.id);

        if (!config) {
          return {
            success: true,
            data: {
              deepseekKey: "",
              deepseekUrl: "https://api.deepseek.com",
              dashscopeKey: "",
              tushareToken: "",
              xuntouKey: "",
              akshareEnabled: true,
              baostockEnabled: true,
            },
          };
        }

        // 返回配置，但掩盖敏感信息
        return {
          success: true,
          data: {
            deepseekKey: config.deepseekKey ? maskAPIKey(config.deepseekKey) : "",
            deepseekUrl: config.deepseekUrl || "https://api.deepseek.com",
            dashscopeKey: config.dashscopeKey ? maskAPIKey(config.dashscopeKey) : "",
            tushareToken: config.tushareToken ? maskAPIKey(config.tushareToken) : "",
            xuntouKey: config.xuntouKey ? maskAPIKey(config.xuntouKey) : "",
            akshareEnabled: config.akshareEnabled,
            baostockEnabled: config.baostockEnabled,
          },
        };
      } catch (error) {
        console.error("获取配置失败:", error);
        throw new Error("获取配置失败");
      }
    }),

    // 保存或更新 API 配置
    saveConfig: protectedProcedure
      .input(z.object({
        deepseekKey: z.string().optional(),
        deepseekUrl: z.string().optional(),
        dashscopeKey: z.string().optional(),
        tushareToken: z.string().optional(),
        xuntouKey: z.string().optional(),
        akshareEnabled: z.boolean().optional(),
        baostockEnabled: z.boolean().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          // 验证 API Key 格式（使用更宽松的验证）
          if (input.deepseekKey && input.deepseekKey.length < 20) {
            throw new Error('DeepSeek API Key 长度不足');
          }
          if (input.dashscopeKey && input.dashscopeKey.length < 20) {
            throw new Error('通义千问 API Key 长度不足');
          }
          if (input.tushareToken && input.tushareToken.length < 20) {
            throw new Error('Tushare Token 长度不足');
          }
          if (input.xuntouKey && input.xuntouKey.length < 20) {
            throw new Error('讯投研 API Key 长度不足');
          }

          // 保存配置
          await saveAPIConfig(ctx.user.id, {
            deepseekKey: input.deepseekKey,
            deepseekUrl: input.deepseekUrl,
            dashscopeKey: input.dashscopeKey,
            tushareToken: input.tushareToken,
            xuntouKey: input.xuntouKey,
            akshareEnabled: input.akshareEnabled,
            baostockEnabled: input.baostockEnabled,
          });

          return {
            success: true,
            message: "配置已保存",
          };
        } catch (error) {
          console.error("保存配置失败:", error);
          throw new Error(error instanceof Error ? error.message : "保存配置失败");
        }
      }),

    // 测试 API 连接
    testConnection: protectedProcedure
      .input(z.object({
        keyType: z.enum(['deepseek', 'dashscope', 'tushare', 'xuntou']),
        keyValue: z.string(),
        apiUrl: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        try {
          const result = await testAPIConnection(
            input.keyType,
            input.keyValue,
            input.apiUrl
          );
          return result;
        } catch (error) {
          console.error("测试连接失败:", error);
          return {
            success: false,
            message: error instanceof Error ? error.message : "测试连接失败",
          };
        }
      }),

    // 更新单个 API 密钥
    updateKey: protectedProcedure
      .input(z.object({
        keyType: z.enum(['deepseek', 'dashscope', 'tushare', 'xuntou']),
        keyValue: z.string(),
        apiUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          // 测试连接
          const testResult = await testAPIConnection(
            input.keyType,
            input.keyValue,
            input.apiUrl
          );

          // 更新密钥（即使测试失败也保存）
          await updateAPIKey(ctx.user.id, input.keyType, input.keyValue);

          return {
            success: true,
            message: testResult.success 
              ? `${input.keyType} 密钥已更新并验证成功` 
              : `${input.keyType} 密钥已保存（${testResult.message}）`,
            testResult,
          };
        } catch (error) {
          console.error("更新密钥失败:", error);
          throw new Error(error instanceof Error ? error.message : "更新密钥失败");
        }
      }),

    // 删除单个 API 密钥
    deleteKey: protectedProcedure
      .input(z.object({
        keyType: z.enum(['deepseek', 'dashscope', 'tushare', 'xuntou']),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          await deleteAPIKey(ctx.user.id, input.keyType);

          return {
            success: true,
            message: `${input.keyType} 密钥已删除`,
          };
        } catch (error) {
          console.error("删除密钥失败:", error);
          throw new Error("删除密钥失败");
        }
      }),

    // 删除所有 API 配置
    deleteAll: protectedProcedure.mutation(async ({ ctx }) => {
      try {
        await deleteAllAPIConfigs(ctx.user.id);

        return {
          success: true,
          message: "所有 API 配置已删除",
        };
      } catch (error) {
        console.error("删除所有配置失败:", error);
        throw new Error("删除所有配置失败");
      }
    }),

    // 检查是否已配置特定 API
    hasKey: protectedProcedure
      .input(z.object({
        keyType: z.enum(['deepseek', 'dashscope', 'tushare', 'xuntou']),
      }))
      .query(async ({ input, ctx }) => {
        try {
          const has = await hasAPIKey(ctx.user.id, input.keyType);
          return {
            success: true,
            has,
          };
        } catch (error) {
          console.error("检查密钥失败:", error);
          throw new Error("检查密钥失败");
        }
      }),
  }),

  // TradingAgents 分析相关的路由
  trading: router({
    // 执行多智能体股票分析
    analyzeStock: protectedProcedure
      .input(z.object({
        stockCode: z.string().min(1, "股票代码不能为空"),
        market: z.enum(["cn", "hk", "us"]),
        llmProvider: z.enum(["deepseek", "dashscope"]).optional(),
        useMultiAgent: z.boolean().optional().default(true),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          console.log(`[分析] 开始分析股票: ${input.stockCode}, 市场: ${input.market}, 多智能体: ${input.useMultiAgent}`);
          
          // 检查是否已配置 LLM
          const hasDeepseek = await hasAPIKey(ctx.user.id, 'deepseek');
          const hasDashscope = await hasAPIKey(ctx.user.id, 'dashscope');

          console.log(`[分析] DeepSeek 配置: ${hasDeepseek}, DashScope 配置: ${hasDashscope}`);

          if (!hasDeepseek && !hasDashscope) {
            throw new Error('请先配置 DeepSeek 或通义千问 API');
          }

          // 获取股票信息
          console.log(`[分析] 获取股票信息...`);
          const stockInfo = await getStockInfo(input.stockCode, input.market, ctx.user.id);
          console.log(`[分析] 股票信息:`, stockInfo);
          
          if (!stockInfo) {
            throw new Error(`无法获取股票 ${input.stockCode} 的信息，请检查股票代码是否正确`);
          }

          // 获取相关新闻
          console.log(`[分析] 获取相关新闻...`);
          const news = await getStockNews(input.stockCode, input.market, 3);
          console.log(`[分析] 新闻数量: ${news.length}`);

          // 确定使用的 LLM 提供商
          const llmProvider = input.llmProvider || (hasDeepseek ? 'deepseek' : 'dashscope');

          // 如果启用多智能体分析
          if (input.useMultiAgent) {
            console.log(`[分析] 启动多智能体分析系统...`);
            
            // 构建股票数据
            const stockData: StockData = {
              code: input.stockCode,
              name: stockInfo.name,
              price: stockInfo.currentPrice,
              change: stockInfo.priceChange,
              changePercent: stockInfo.priceChangePercent,
              volume: stockInfo.volume,
              marketCap: stockInfo.marketCap,
              pe: stockInfo.peRatio,
              pb: stockInfo.pbRatio,
              news: news.map(n => ({
                title: n.title,
                source: n.source || '未知来源',
                time: n.publishedAt ? n.publishedAt.toISOString() : new Date().toISOString(),
              })),
            };

            // 执行多智能体分析
            const { state, recommendation } = await multiAgentAnalyze(
              input.stockCode,
              input.market,
              stockData,
              llmProvider,
              ctx.user.id,
              {
                onPhaseStart: (phase, s) => {
                  console.log(`[多智能体] 开始阶段: ${phase}`);
                },
                onAgentStart: (agentName, s) => {
                  console.log(`[多智能体] 智能体开始: ${agentName}`);
                },
                onAgentComplete: (agentName, output, s) => {
                  console.log(`[多智能体] 智能体完成: ${agentName}, 输出长度: ${output.length}`);
                },
                onDebateRound: (round, bull, bear) => {
                  console.log(`[多智能体] 辩论第 ${round} 轮完成`);
                },
              }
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

            return {
              success: true,
              data: {
                stockCode: input.stockCode,
                stockName: stockInfo.name,
                market: input.market,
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
                timestamp: new Date(),
                // 多智能体分析详情
                multiAgentDetails: {
                  marketAnalysis: state.marketAnalysis,
                  fundamentalsAnalysis: state.fundamentalsAnalysis,
                  newsAnalysis: state.newsAnalysis,
                  socialAnalysis: state.socialAnalysis,
                  bullArguments: state.bullArguments,
                  bearArguments: state.bearArguments,
                  debateRounds: state.debateRounds,
                  managerDecision: state.managerDecision,
                  tradingPlan: state.tradingPlan,
                  riskAssessment: state.riskAssessment,
                },
              },
            };
          }

          // 简单模式：单一 LLM 分析
          console.log(`[分析] 使用简单模式分析...`);
          
          // 生成分析提示词
          const analysisPrompt = generateStockAnalysisPrompt(
            input.stockCode,
            stockInfo.name,
            input.market,
            stockInfo.currentPrice,
            stockInfo.priceChange,
            stockInfo.priceChangePercent,
            stockInfo.volume,
            stockInfo.marketCap,
            stockInfo.peRatio,
            stockInfo.pbRatio,
            news.map(n => n.title)
          );

          console.log(`[分析] 调用 LLM...`);
          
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
            ctx.user.id,
            llmProvider as 'deepseek' | 'dashscope'
          );

          console.log(`[分析] LLM 响应:`, llmResponse.content.substring(0, 200));

          // 解析分析结果
          const analysisResult = parseAnalysisResult(llmResponse.content);

          return {
            success: true,
            data: {
              stockCode: input.stockCode,
              stockName: stockInfo.name,
              market: input.market,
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
              timestamp: new Date(),
              usage: llmResponse.usage,
            },
          };
        } catch (error) {
          console.error("[分析] 分析失败:", error);
          throw new Error(error instanceof Error ? error.message : "分析过程中发生错误");
        }
      }),

    // 获取分析历史列表
    getHistory: protectedProcedure
      .input(z.object({
        limit: z.number().min(1).max(100).optional().default(20),
        offset: z.number().min(0).optional().default(0),
      }).optional())
      .query(async ({ ctx, input }) => {
        try {
          const limit = input?.limit ?? 20;
          const offset = input?.offset ?? 0;
          
          const [history, total] = await Promise.all([
            getAnalysisHistoryList(ctx.user.id, limit, offset),
            getAnalysisHistoryCount(ctx.user.id),
          ]);
          
          return {
            success: true,
            data: history.map(h => ({
              id: h.id,
              stockCode: h.stockCode,
              stockName: h.stockName,
              market: h.market,
              llmProvider: h.llmProvider,
              useMultiAgent: h.useMultiAgent === 1,
              debateRounds: h.debateRounds,
              currentPrice: h.currentPrice,
              priceChange: h.priceChange,
              priceChangePercent: h.priceChangePercent,
              sentiment: h.sentiment,
              recommendation: h.recommendation,
              riskLevel: h.riskLevel,
              confidence: h.confidence,
              analysisDuration: h.analysisDuration,
              createdAt: h.createdAt.toISOString(),
            })),
            total,
            limit,
            offset,
          };
        } catch (error) {
          console.error("获取历史失败:", error);
          throw new Error("获取历史失败");
        }
      }),

    // 获取单个分析历史详情
    getHistoryDetail: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .query(async ({ ctx, input }) => {
        try {
          const history = await getAnalysisHistoryById(input.id, ctx.user.id);
          
          if (!history) {
            throw new Error("分析记录不存在或无权访问");
          }
          
          return {
            success: true,
            data: {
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
              fullAnalysis: history.fullAnalysis ? JSON.parse(history.fullAnalysis) : null,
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
            },
          };
        } catch (error) {
          console.error("获取历史详情失败:", error);
          throw new Error(error instanceof Error ? error.message : "获取历史详情失败");
        }
      }),

    // 保存分析结果
    saveAnalysis: protectedProcedure
      .input(z.object({
        stockCode: z.string(),
        stockName: z.string().optional(),
        market: z.enum(["cn", "hk", "us"]),
        llmProvider: z.enum(["deepseek", "dashscope"]),
        useMultiAgent: z.boolean(),
        debateRounds: z.number().optional().default(2),
        currentPrice: z.string().optional(),
        priceChange: z.string().optional(),
        priceChangePercent: z.string().optional(),
        sentiment: z.string().optional(),
        recommendation: z.string().optional(),
        riskLevel: z.string().optional(),
        confidence: z.number().optional(),
        keyPoints: z.array(z.string()).optional(),
        fullAnalysis: z.any().optional(),
        marketAnalysis: z.any().optional(),
        fundamentalAnalysis: z.any().optional(),
        newsAnalysis: z.any().optional(),
        socialAnalysis: z.any().optional(),
        bullAnalysis: z.any().optional(),
        bearAnalysis: z.any().optional(),
        debateHistory: z.any().optional(),
        researchDecision: z.any().optional(),
        tradingPlan: z.any().optional(),
        riskAssessment: z.any().optional(),
        analysisDuration: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          const id = await saveAnalysisHistory({
            userId: ctx.user.id,
            stockCode: input.stockCode,
            stockName: input.stockName,
            market: input.market,
            llmProvider: input.llmProvider,
            useMultiAgent: input.useMultiAgent ? 1 : 0,
            debateRounds: input.debateRounds,
            currentPrice: input.currentPrice,
            priceChange: input.priceChange,
            priceChangePercent: input.priceChangePercent,
            sentiment: input.sentiment,
            recommendation: input.recommendation,
            riskLevel: input.riskLevel,
            confidence: input.confidence,
            keyPoints: input.keyPoints ? JSON.stringify(input.keyPoints) : null,
            fullAnalysis: input.fullAnalysis ? JSON.stringify(input.fullAnalysis) : null,
            marketAnalysis: input.marketAnalysis ? JSON.stringify(input.marketAnalysis) : null,
            fundamentalAnalysis: input.fundamentalAnalysis ? JSON.stringify(input.fundamentalAnalysis) : null,
            newsAnalysis: input.newsAnalysis ? JSON.stringify(input.newsAnalysis) : null,
            socialAnalysis: input.socialAnalysis ? JSON.stringify(input.socialAnalysis) : null,
            bullAnalysis: input.bullAnalysis ? JSON.stringify(input.bullAnalysis) : null,
            bearAnalysis: input.bearAnalysis ? JSON.stringify(input.bearAnalysis) : null,
            debateHistory: input.debateHistory ? JSON.stringify(input.debateHistory) : null,
            researchDecision: input.researchDecision ? JSON.stringify(input.researchDecision) : null,
            tradingPlan: input.tradingPlan ? JSON.stringify(input.tradingPlan) : null,
            riskAssessment: input.riskAssessment ? JSON.stringify(input.riskAssessment) : null,
            analysisDuration: input.analysisDuration,
          });
          
          return {
            success: true,
            message: "分析结果已保存",
            id,
          };
        } catch (error) {
          console.error("保存失败:", error);
          throw new Error("保存失败");
        }
      }),

    // 删除分析历史记录
    deleteHistory: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          const success = await deleteAnalysisHistory(input.id, ctx.user.id);
          
          if (!success) {
            throw new Error("删除失败，记录不存在或无权删除");
          }
          
          return {
            success: true,
            message: "分析记录已删除",
          };
        } catch (error) {
          console.error("删除失败:", error);
          throw new Error(error instanceof Error ? error.message : "删除失败");
        }
      }),
  }),

  // 用户设置相关的路由
  settings: router({
    // 获取用户设置
    getSettings: protectedProcedure.query(async ({ ctx }) => {
      return {
        defaultLLM: "deepseek",
        defaultMarket: "cn",
        theme: "dark",
        useMultiAgent: true,
      };
    }),

    // 更新用户设置
    updateSettings: protectedProcedure
      .input(z.object({
        defaultLLM: z.enum(["deepseek", "dashscope"]).optional(),
        defaultMarket: z.enum(["cn", "hk", "us"]).optional(),
        theme: z.enum(["light", "dark"]).optional(),
        useMultiAgent: z.boolean().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // TODO: 保存到数据库
        return {
          success: true,
          message: "设置已更新",
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
