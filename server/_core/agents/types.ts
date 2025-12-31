/**
 * TradingAgents-CN 多智能体系统类型定义
 */

// 数据来源枚举
export enum DataSource {
  XUNTOU = 'xuntou',       // 讯投研 API
  YAHOO = 'yahoo',         // Yahoo Finance API
  MOCK = 'mock',           // 模拟数据
  UNKNOWN = 'unknown',     // 未知来源
}

// 数据质量等级
export enum DataQuality {
  HIGH = 'high',           // 高质量：实时数据，来源可靠
  MEDIUM = 'medium',       // 中等质量：延迟数据或部分缺失
  LOW = 'low',             // 低质量：模拟数据或严重缺失
}

// 数据元信息
export interface DataMetadata {
  source: DataSource;           // 数据来源
  updateTime: Date;             // 数据更新时间
  fetchTime: Date;              // 数据获取时间
  isRealtime: boolean;          // 是否实时数据
  isMarketOpen: boolean;        // 市场是否开盘
  quality: DataQuality;         // 数据质量等级
  warnings: string[];           // 数据警告信息
  missingFields: string[];      // 缺失的字段
}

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
  
  // 新增：数据元信息
  metadata?: DataMetadata;
}

// 数据验证结果
export interface DataValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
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

/**
 * 验证股票数据的合理性
 */
export function validateStockData(data: StockData, market: string): DataValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // 基础字段检查
  if (!data.code) {
    errors.push('股票代码缺失');
  }
  if (!data.name) {
    warnings.push('股票名称缺失');
  }
  
  // 价格检查
  if (data.price <= 0) {
    errors.push(`价格异常: ${data.price}，价格必须大于0`);
  }
  if (data.price > 100000) {
    warnings.push(`价格异常高: ${data.price}，请确认数据正确性`);
  }
  
  // 涨跌幅检查（根据市场不同有不同限制）
  const maxChangePercent = getMaxChangePercent(market);
  if (Math.abs(data.changePercent) > maxChangePercent) {
    warnings.push(`涨跌幅 ${data.changePercent.toFixed(2)}% 超过市场限制 ${maxChangePercent}%，可能是数据异常或特殊情况`);
  }
  
  // 成交量检查
  if (data.volume < 0) {
    errors.push(`成交量异常: ${data.volume}，成交量不能为负`);
  }
  if (data.volume === 0) {
    warnings.push('成交量为0，可能是停牌或数据缺失');
  }
  
  // 估值指标检查
  if (data.pe !== undefined) {
    if (data.pe < 0) {
      warnings.push(`市盈率为负 (${data.pe.toFixed(2)})，公司可能处于亏损状态`);
    } else if (data.pe > 1000) {
      warnings.push(`市盈率异常高 (${data.pe.toFixed(2)})，估值可能存在泡沫`);
    }
  }
  
  if (data.pb !== undefined) {
    if (data.pb < 0) {
      warnings.push(`市净率为负 (${data.pb.toFixed(2)})，公司可能资不抵债`);
    } else if (data.pb > 100) {
      warnings.push(`市净率异常高 (${data.pb.toFixed(2)})，请核实数据`);
    }
  }
  
  // 52周高低点检查
  if (data.high52w !== undefined && data.low52w !== undefined) {
    if (data.high52w < data.low52w) {
      errors.push(`52周高点 (${data.high52w}) 低于52周低点 (${data.low52w})，数据异常`);
    }
    if (data.price > data.high52w * 1.1) {
      warnings.push(`当前价格 (${data.price}) 显著高于52周高点 (${data.high52w})，数据可能未及时更新`);
    }
    if (data.price < data.low52w * 0.9) {
      warnings.push(`当前价格 (${data.price}) 显著低于52周低点 (${data.low52w})，数据可能未及时更新`);
    }
  }
  
  // 数据时效性检查
  if (data.metadata) {
    const now = new Date();
    const updateTime = new Date(data.metadata.updateTime);
    const hoursSinceUpdate = (now.getTime() - updateTime.getTime()) / (1000 * 60 * 60);
    
    if (hoursSinceUpdate > 24) {
      warnings.push(`数据更新于 ${hoursSinceUpdate.toFixed(1)} 小时前，可能已过时`);
    } else if (hoursSinceUpdate > 1 && data.metadata.isMarketOpen) {
      warnings.push(`市场开盘中，但数据已有 ${hoursSinceUpdate.toFixed(1)} 小时未更新`);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * 获取市场的最大涨跌幅限制
 */
function getMaxChangePercent(market: string): number {
  switch (market.toUpperCase()) {
    case 'A股':
    case 'A':
    case 'SH':
    case 'SZ':
      return 10; // A股主板10%
    case '创业板':
    case 'CYB':
      return 20; // 创业板20%
    case '科创板':
    case 'KCB':
      return 20; // 科创板20%
    case '港股':
    case 'HK':
      return 100; // 港股无涨跌幅限制，设置一个合理上限
    case '美股':
    case 'US':
      return 100; // 美股无涨跌幅限制
    default:
      return 50; // 默认50%
  }
}

/**
 * 计算数据质量等级
 */
export function calculateDataQuality(data: StockData): DataQuality {
  const metadata = data.metadata;
  
  // 如果没有元信息，质量为低
  if (!metadata) {
    return DataQuality.LOW;
  }
  
  // 模拟数据质量为低
  if (metadata.source === DataSource.MOCK) {
    return DataQuality.LOW;
  }
  
  // 检查缺失字段数量
  const missingCount = metadata.missingFields.length;
  const warningCount = metadata.warnings.length;
  
  // 实时数据且无缺失为高质量
  if (metadata.isRealtime && missingCount === 0 && warningCount === 0) {
    return DataQuality.HIGH;
  }
  
  // 有少量缺失或警告为中等质量
  if (missingCount <= 3 && warningCount <= 2) {
    return DataQuality.MEDIUM;
  }
  
  // 其他情况为低质量
  return DataQuality.LOW;
}

/**
 * 创建数据元信息
 */
export function createDataMetadata(
  source: DataSource,
  isRealtime: boolean = false,
  isMarketOpen: boolean = false
): DataMetadata {
  const now = new Date();
  return {
    source,
    updateTime: now,
    fetchTime: now,
    isRealtime,
    isMarketOpen,
    quality: DataQuality.MEDIUM,
    warnings: [],
    missingFields: [],
  };
}
