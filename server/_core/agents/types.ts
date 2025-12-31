/**
 * TradingAgents-CN 多智能体系统类型定义
 */

// 股票新闻
export interface StockNewsItem {
  title: string;
  source: string;
  time: string;
  url?: string;
}

// 股票数据
export interface StockData {
  code: string;
  name: string;
  market?: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  turnover?: number;
  pe?: number;
  pb?: number;
  marketCap?: number;
  high52w?: number;
  low52w?: number;
  news?: StockNewsItem[];
}

// 智能体角色枚举
export enum AgentRole {
  MARKET_ANALYST = 'market_analyst',
  FUNDAMENTALS_ANALYST = 'fundamentals_analyst',
  NEWS_ANALYST = 'news_analyst',
  SOCIAL_ANALYST = 'social_analyst',
  BULL_RESEARCHER = 'bull_researcher',
  BEAR_RESEARCHER = 'bear_researcher',
  RESEARCH_MANAGER = 'research_manager',
  TRADER = 'trader',
  RISK_MANAGER = 'risk_manager',
}

// 智能体消息
export interface AgentMessage {
  role: AgentRole;
  content: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

// 辩论轮次
export interface DebateRound {
  round: number;
  bullArgument: string;
  bearArgument: string;
  summary?: string;
}

// 投资建议枚举
export enum Recommendation {
  STRONG_BUY = 'strong_buy',
  BUY = 'buy',
  HOLD = 'hold',
  SELL = 'sell',
  STRONG_SELL = 'strong_sell',
}

// 风险等级枚举
export enum RiskLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  VERY_HIGH = 'very_high',
}

// 情绪枚举
export enum Sentiment {
  VERY_BULLISH = 'very_bullish',
  BULLISH = 'bullish',
  NEUTRAL = 'neutral',
  BEARISH = 'bearish',
  VERY_BEARISH = 'very_bearish',
}

// 交易计划
export interface TradingPlan {
  action: 'buy' | 'sell' | 'hold';
  targetPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  positionSize?: string;
  timeframe?: string;
  reasoning: string;
}

// 风险评估
export interface RiskAssessment {
  level: RiskLevel;
  factors: string[];
  mitigations: string[];
  maxDrawdown?: string;
  volatilityWarning?: string;
}

// 最终推荐
export interface FinalRecommendation {
  recommendation: Recommendation;
  sentiment: Sentiment;
  confidence: number;
  riskLevel: RiskLevel;
  summary: string;
  keyPoints: string[];
  tradingPlan: TradingPlan;
  riskAssessment: RiskAssessment;
}

// 交易状态 - 在智能体之间传递
export interface TradingState {
  // 输入数据
  stockCode: string;
  market: string;
  stockData: StockData;
  llmProvider: string;
  
  // 分析师报告
  marketAnalysis?: string;
  fundamentalsAnalysis?: string;
  newsAnalysis?: string;
  socialAnalysis?: string;
  
  // 研究员观点
  bullArguments?: string;
  bearArguments?: string;
  
  // 辩论记录
  debateRounds: DebateRound[];
  currentDebateRound: number;
  maxDebateRounds: number;
  
  // 决策结果
  managerDecision?: string;
  tradingPlan?: TradingPlan;
  riskAssessment?: RiskAssessment;
  
  // 最终输出
  finalRecommendation?: FinalRecommendation;
  
  // 消息历史
  messages: AgentMessage[];
  
  // 错误处理
  errors: string[];
}

// 智能体配置
export interface AgentConfig {
  role: AgentRole;
  name: string;
  description: string;
  systemPrompt: string;
}

// 工作流配置
export interface WorkflowConfig {
  maxDebateRounds: number;
  enableParallelAnalysis: boolean;
  timeoutMs: number;
}

// 创建初始状态
export function createInitialState(
  stockCode: string,
  market: string,
  stockData: StockData,
  llmProvider: string
): TradingState {
  return {
    stockCode,
    market,
    stockData,
    llmProvider,
    debateRounds: [],
    currentDebateRound: 0,
    maxDebateRounds: 2,
    messages: [],
    errors: [],
  };
}
