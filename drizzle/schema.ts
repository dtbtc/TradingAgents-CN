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