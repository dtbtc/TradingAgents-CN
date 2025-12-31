/**
 * TradingAgents-CN 多智能体系统
 * 主索引文件
 */

// 类型导出
export * from './types';

// 基类导出
export { BaseAgent, formatStockData } from './base-agent';

// 分析师智能体
export { 
  MarketAnalyst, 
  marketAnalyst,
  FundamentalsAnalyst,
  fundamentalsAnalyst,
  NewsAnalyst,
  newsAnalyst,
  SocialAnalyst,
  socialAnalyst,
} from './analysts';

// 研究员智能体
export {
  BullResearcher,
  bullResearcher,
  BearResearcher,
  bearResearcher,
} from './researchers';

// 管理智能体
export {
  ResearchManager,
  researchManager,
  RiskManager,
  riskManager,
} from './managers';

// 执行智能体
export {
  Trader,
  trader,
} from './execution';

// 工作流
export {
  TradingWorkflow,
  createTradingWorkflow,
  analyzeStock,
  WorkflowPhase,
} from './workflow';

export type { WorkflowCallbacks, WorkflowOptions, AnalyzeOptions } from './workflow';
