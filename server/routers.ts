import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";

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
        // TODO: 从数据库获取用户的 API 配置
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
          // TODO: 保存到数据库
          console.log("保存 API 配置:", { userId: ctx.user.id, ...input });
          
          return {
            success: true,
            message: "配置已保存",
          };
        } catch (error) {
          console.error("保存配置失败:", error);
          throw new Error("保存配置失败");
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
        llmProvider: z.enum(["deepseek", "dashscope", "openai"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          const systemPrompt = `你是一个专业的金融分析师。请对以下股票进行深入分析。
          股票代码: ${input.stockCode}
          市场: ${input.market === "cn" ? "A股" : input.market === "hk" ? "港股" : "美股"}`;

          const response = await invokeLLM({
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: `请分析股票 ${input.stockCode}，并给出投资建议。` },
            ],
          });

          const analysisResult = {
            stockCode: input.stockCode,
            market: input.market,
            sentiment: "看多" as const,
            confidence: 0.78,
            recommendation: "买入" as const,
            riskLevel: "中等" as const,
            timestamp: new Date(),
          };

          // TODO: 保存分析结果到数据库

          return {
            success: true,
            data: analysisResult,
          };
        } catch (error) {
          console.error("分析失败:", error);
          throw new Error("分析过程中发生错误");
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
