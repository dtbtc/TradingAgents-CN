import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// API 配置表
export const apiConfigs = mysqlTable("apiConfigs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  deepseekKey: varchar("deepseekKey", { length: 255 }),
  deepseekUrl: varchar("deepseekUrl", { length: 255 }).default("https://api.deepseek.com"),
  dashscopeKey: varchar("dashscopeKey", { length: 255 }),
  tushareToken: varchar("tushareToken", { length: 255 }),
  xuntouKey: varchar("xuntouKey", { length: 255 }),
  xuntouEnabled: int("xuntouEnabled").default(0),
  xuntouPriority: int("xuntouPriority").default(1),
  akshareEnabled: int("akshareEnabled").default(1),
  baostockEnabled: int("baostockEnabled").default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type APIConfig = typeof apiConfigs.$inferSelect;
export type InsertAPIConfig = typeof apiConfigs.$inferInsert;

// 股票分析结果表
export const stockAnalyses = mysqlTable("stockAnalyses", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  stockCode: varchar("stockCode", { length: 20 }).notNull(),
  market: varchar("market", { length: 10 }).notNull(), // 'cn', 'hk', 'us'
  sentiment: varchar("sentiment", { length: 20 }), // '看多', '看空', '中立'
  confidence: varchar("confidence", { length: 10 }),
  recommendation: varchar("recommendation", { length: 20 }), // '买入', '卖出', '持有'
  riskLevel: varchar("riskLevel", { length: 20 }), // '低', '中等', '高'
  analysisDetails: text("analysisDetails"), // JSON
  llmProvider: varchar("llmProvider", { length: 20 }), // 'deepseek', 'dashscope'
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StockAnalysis = typeof stockAnalyses.$inferSelect;
export type InsertStockAnalysis = typeof stockAnalyses.$inferInsert;

// 分析历史记录表 - 完整保存多智能体分析结果
export const analysisHistory = mysqlTable("analysisHistory", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // 股票基本信息
  stockCode: varchar("stockCode", { length: 20 }).notNull(),
  stockName: varchar("stockName", { length: 100 }),
  market: varchar("market", { length: 10 }).notNull(), // 'cn', 'hk', 'us'
  
  // 分析配置
  llmProvider: varchar("llmProvider", { length: 20 }).notNull(), // 'deepseek', 'dashscope'
  useMultiAgent: int("useMultiAgent").default(1).notNull(), // 0: 单智能体, 1: 多智能体
  debateRounds: int("debateRounds").default(2).notNull(), // 辩论轮数
  
  // 分析时的股票数据
  currentPrice: varchar("currentPrice", { length: 20 }),
  priceChange: varchar("priceChange", { length: 20 }),
  priceChangePercent: varchar("priceChangePercent", { length: 20 }),
  
  // 分析结果摘要
  sentiment: varchar("sentiment", { length: 20 }), // '看多', '看空', '中立'
  recommendation: varchar("recommendation", { length: 20 }), // '买入', '卖出', '持有'
  riskLevel: varchar("riskLevel", { length: 20 }), // '低', '中等', '高'
  confidence: int("confidence"), // 0-100
  
  // 关键要点
  keyPoints: text("keyPoints"), // JSON 数组
  
  // 完整分析结果 (JSON)
  fullAnalysis: text("fullAnalysis"), // 包含所有智能体分析结果
  
  // 各智能体分析结果 (JSON)
  marketAnalysis: text("marketAnalysis"),
  fundamentalAnalysis: text("fundamentalAnalysis"),
  newsAnalysis: text("newsAnalysis"),
  socialAnalysis: text("socialAnalysis"),
  bullAnalysis: text("bullAnalysis"),
  bearAnalysis: text("bearAnalysis"),
  
  // 辩论记录 (JSON)
  debateHistory: text("debateHistory"),
  
  // 最终决策
  researchDecision: text("researchDecision"),
  tradingPlan: text("tradingPlan"),
  riskAssessment: text("riskAssessment"),
  
  // 分析耗时（秒）
  analysisDuration: int("analysisDuration"),
  
  // 时间戳
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AnalysisHistory = typeof analysisHistory.$inferSelect;
export type InsertAnalysisHistory = typeof analysisHistory.$inferInsert;