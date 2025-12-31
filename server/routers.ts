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
        akshareEnabled: z.boolean().optional(),
        baostockEnabled: z.boolean().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          // 验证 API Key 格式
          if (input.deepseekKey && !validateAPIKey(input.deepseekKey, 'deepseek')) {
            throw new Error('DeepSeek API Key 格式不正确');
          }
          if (input.dashscopeKey && !validateAPIKey(input.dashscopeKey, 'dashscope')) {
            throw new Error('通义千问 API Key 格式不正确');
          }
          if (input.tushareToken && !validateAPIKey(input.tushareToken, 'tushare')) {
            throw new Error('Tushare Token 格式不正确');
          }

          // 测试 API 连接
          const testResults: Record<string, any> = {};
          
          if (input.deepseekKey) {
            testResults.deepseek = await testAPIConnection(
              'deepseek',
              input.deepseekKey,
              input.deepseekUrl
            );
          }

          if (input.dashscopeKey) {
            testResults.dashscope = await testAPIConnection('dashscope', input.dashscopeKey);
          }

          if (input.tushareToken) {
            testResults.tushare = await testAPIConnection('tushare', input.tushareToken);
          }

          // 检查是否有连接失败
          const failedTests = Object.entries(testResults)
            .filter(([_, result]) => !result.success)
            .map(([key, result]) => `${key}: ${result.message}`);

          if (failedTests.length > 0) {
            return {
              success: false,
              message: `连接测试失败: ${failedTests.join('; ')}`,
              testResults,
            };
          }

          // 保存配置
          const configData: APIConfigData = {};
          if (input.deepseekKey) configData.deepseekKey = input.deepseekKey;
          if (input.deepseekUrl) configData.deepseekUrl = input.deepseekUrl;
          if (input.dashscopeKey) configData.dashscopeKey = input.dashscopeKey;
          if (input.tushareToken) configData.tushareToken = input.tushareToken;
          if (input.akshareEnabled !== undefined) configData.akshareEnabled = input.akshareEnabled;
          if (input.baostockEnabled !== undefined) configData.baostockEnabled = input.baostockEnabled;

          await saveAPIConfig(ctx.user.id, configData);

          return {
            success: true,
            message: "配置已保存",
            testResults,
          };
        } catch (error) {
          console.error("保存配置失败:", error);
          throw new Error(error instanceof Error ? error.message : "保存配置失败");
        }
      }),

    // 更新单个 API 密钥
    updateKey: protectedProcedure
      .input(z.object({
        keyType: z.enum(['deepseek', 'dashscope', 'tushare']),
        keyValue: z.string(),
        apiUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          // 验证 API Key 格式
          if (!validateAPIKey(input.keyValue, input.keyType)) {
            throw new Error(`${input.keyType} API Key 格式不正确`);
          }

          // 测试 API 连接
          const testResult = await testAPIConnection(
            input.keyType,
            input.keyValue,
            input.apiUrl
          );

          if (!testResult.success) {
            return {
              success: false,
              message: testResult.message,
            };
          }

          // 更新密钥
          await updateAPIKey(ctx.user.id, input.keyType, input.keyValue);

          return {
            success: true,
            message: `${input.keyType} 密钥已更新`,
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
    // 执行股票分析
    analyzeStock: protectedProcedure
      .input(z.object({
        stockCode: z.string().min(1, "股票代码不能为空"),
        market: z.enum(["cn", "hk", "us"]),
        llmProvider: z.enum(["deepseek", "dashscope"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          // 检查是否已配置 LLM
          const hasDeepseek = await hasAPIKey(ctx.user.id, 'deepseek');
          const hasDashscope = await hasAPIKey(ctx.user.id, 'dashscope');

          if (!hasDeepseek && !hasDashscope) {
            throw new Error('请先配置 DeepSeek 或通义千问 API');
          }

          // 获取股票信息
          const stockInfo = await getStockInfo(input.stockCode, input.market, ctx.user.id);
          if (!stockInfo) {
            throw new Error(`无法获取股票 ${input.stockCode} 的信息，请检查股票代码是否正确`);
          }

          // 获取相关新闻
          const news = await getStockNews(input.stockCode, input.market, 3);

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

          // 调用 LLM
          const messages: LLMMessage[] = [
            {
              role: 'system',
              content: '你是一位资深的金融分析师，拥有 20 年以上的投资经验。请基于提供的数据进行专业的分析，给出明确的投资建议。',
            },
            {
              role: 'user',
              content: analysisPrompt,
            },
          ];

          const llmResponse = await callLLM(
            messages,
            ctx.user.id,
            input.llmProvider as 'deepseek' | 'dashscope' | undefined
          );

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
          console.error("分析失败:", error);
          throw new Error(error instanceof Error ? error.message : "分析过程中发生错误");
        }
      }),

    // 获取分析历史
    getHistory: protectedProcedure.query(async ({ ctx }) => {
      try {
        // TODO: 从数据库获取用户的分析历史
        return {
          success: true,
          data: [],
        };
      } catch (error) {
        console.error("获取历史失败:", error);
        throw new Error("获取历史失败");
      }
    }),

    // 保存分析结果
    saveAnalysis: protectedProcedure
      .input(z.object({
        stockCode: z.string(),
        market: z.string(),
        result: z.any(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          // TODO: 保存到数据库
          return {
            success: true,
            message: "分析结果已保存",
          };
        } catch (error) {
          console.error("保存失败:", error);
          throw new Error("保存失败");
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
      };
    }),

    // 更新用户设置
    updateSettings: protectedProcedure
      .input(z.object({
        defaultLLM: z.string().optional(),
        defaultMarket: z.string().optional(),
        theme: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        return {
          success: true,
          message: "设置已更新",
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
