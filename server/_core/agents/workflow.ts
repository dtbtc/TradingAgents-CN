/**
 * TradingAgents-CN 多智能体工作流
 * 实现 LangGraph 风格的状态机和辩论机制
 */

import { 
  TradingState, 
  StockData, 
  createInitialState,
  DebateRound,
  FinalRecommendation,
  Recommendation,
  Sentiment,
  RiskLevel,
} from './types';

// 导入所有智能体
import { marketAnalyst, fundamentalsAnalyst, newsAnalyst, socialAnalyst } from './analysts';
import { bullResearcher, bearResearcher } from './researchers';
import { researchManager, riskManager } from './managers';
import { trader } from './execution';

// 工作流阶段
export enum WorkflowPhase {
  INIT = 'init',
  ANALYSIS = 'analysis',
  RESEARCH = 'research',
  DEBATE = 'debate',
  DECISION = 'decision',
  EXECUTION = 'execution',
  RISK = 'risk',
  COMPLETE = 'complete',
}

// 工作流事件回调
export interface WorkflowCallbacks {
  onPhaseStart?: (phase: WorkflowPhase, state: TradingState) => void;
  onPhaseComplete?: (phase: WorkflowPhase, state: TradingState) => void;
  onAgentStart?: (agentName: string, state: TradingState) => void;
  onAgentComplete?: (agentName: string, output: string, state: TradingState) => void;
  onDebateRound?: (round: number, bull: string, bear: string) => void;
  onError?: (error: Error, phase: WorkflowPhase) => void;
}

// 工作流配置
export interface WorkflowOptions {
  maxDebateRounds?: number;
  enableParallelAnalysis?: boolean;
  timeoutMs?: number;
  callbacks?: WorkflowCallbacks;
}

/**
 * 多智能体交易分析工作流
 */
export class TradingWorkflow {
  private options: Required<WorkflowOptions>;
  private currentPhase: WorkflowPhase = WorkflowPhase.INIT;
  
  constructor(options: WorkflowOptions = {}) {
    this.options = {
      maxDebateRounds: options.maxDebateRounds ?? 2,
      enableParallelAnalysis: options.enableParallelAnalysis ?? true,
      timeoutMs: options.timeoutMs ?? 120000,
      callbacks: options.callbacks ?? {},
    };
  }
  
  /**
   * 执行完整的分析工作流
   */
  async execute(
    stockCode: string,
    market: string,
    stockData: StockData,
    llmProvider: string,
    userId: number
  ): Promise<{ state: TradingState; recommendation: FinalRecommendation }> {
    // 初始化状态
    let state = createInitialState(stockCode, market, stockData, llmProvider);
    state.maxDebateRounds = this.options.maxDebateRounds;
    
    try {
      // 阶段 1: 分析师分析
      state = await this.runAnalysisPhase(state, userId);
      
      // 阶段 2: 研究员初步观点
      state = await this.runResearchPhase(state, userId);
      
      // 阶段 3: 多空辩论
      state = await this.runDebatePhase(state, userId);
      
      // 阶段 4: 研究经理决策
      state = await this.runDecisionPhase(state, userId);
      
      // 阶段 5: 交易员制定计划
      state = await this.runExecutionPhase(state, userId);
      
      // 阶段 6: 风控审核
      state = await this.runRiskPhase(state, userId);
      
      // 生成最终推荐
      const recommendation = this.generateFinalRecommendation(state);
      state.finalRecommendation = recommendation;
      
      this.setPhase(WorkflowPhase.COMPLETE, state);
      
      return { state, recommendation };
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.options.callbacks.onError?.(err, this.currentPhase);
      throw error;
    }
  }
  
  /**
   * 阶段 1: 分析师分析
   */
  private async runAnalysisPhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.ANALYSIS, state);
    
    // 并行执行所有分析师
    const analysts = [
      { agent: marketAnalyst, field: 'marketAnalysis' as const },
      { agent: fundamentalsAnalyst, field: 'fundamentalsAnalysis' as const },
      { agent: newsAnalyst, field: 'newsAnalysis' as const },
      { agent: socialAnalyst, field: 'socialAnalysis' as const },
    ];
    
    if (this.options.enableParallelAnalysis) {
      // 并行执行
      const results = await Promise.all(
        analysts.map(async ({ agent, field }) => {
          this.options.callbacks.onAgentStart?.(agent.name, state);
          const result = await agent.execute(state, userId);
          this.options.callbacks.onAgentComplete?.(agent.name, result.output, result.state);
          return { field, output: result.output, state: result.state };
        })
      );
      
      // 合并结果
      for (const { field, output } of results) {
        (state as any)[field] = output;
      }
    } else {
      // 串行执行
      for (const { agent, field } of analysts) {
        this.options.callbacks.onAgentStart?.(agent.name, state);
        const result = await agent.execute(state, userId);
        (state as any)[field] = result.output;
        state = result.state;
        this.options.callbacks.onAgentComplete?.(agent.name, result.output, state);
      }
    }
    
    this.options.callbacks.onPhaseComplete?.(WorkflowPhase.ANALYSIS, state);
    return state;
  }
  
  /**
   * 阶段 2: 研究员初步观点
   */
  private async runResearchPhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.RESEARCH, state);
    
    // 多头研究员
    this.options.callbacks.onAgentStart?.(bullResearcher.name, state);
    const bullResult = await bullResearcher.execute(state, userId);
    state.bullArguments = bullResult.output;
    state = bullResult.state;
    this.options.callbacks.onAgentComplete?.(bullResearcher.name, bullResult.output, state);
    
    // 空头研究员
    this.options.callbacks.onAgentStart?.(bearResearcher.name, state);
    const bearResult = await bearResearcher.execute(state, userId);
    state.bearArguments = bearResult.output;
    state = bearResult.state;
    this.options.callbacks.onAgentComplete?.(bearResearcher.name, bearResult.output, state);
    
    this.options.callbacks.onPhaseComplete?.(WorkflowPhase.RESEARCH, state);
    return state;
  }
  
  /**
   * 阶段 3: 多空辩论
   */
  private async runDebatePhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.DEBATE, state);
    
    for (let round = 1; round <= state.maxDebateRounds; round++) {
      state.currentDebateRound = round;
      
      // 多头反驳
      this.options.callbacks.onAgentStart?.(`${bullResearcher.name} (第${round}轮辩论)`, state);
      const bullResult = await bullResearcher.execute(state, userId);
      const bullArgument = bullResult.output;
      state = bullResult.state;
      
      // 空头反驳
      this.options.callbacks.onAgentStart?.(`${bearResearcher.name} (第${round}轮辩论)`, state);
      const bearResult = await bearResearcher.execute(state, userId);
      const bearArgument = bearResult.output;
      state = bearResult.state;
      
      // 记录辩论轮次
      const debateRound: DebateRound = {
        round,
        bullArgument,
        bearArgument,
      };
      state.debateRounds.push(debateRound);
      
      // 更新最新观点
      state.bullArguments = bullArgument;
      state.bearArguments = bearArgument;
      
      this.options.callbacks.onDebateRound?.(round, bullArgument, bearArgument);
    }
    
    this.options.callbacks.onPhaseComplete?.(WorkflowPhase.DEBATE, state);
    return state;
  }
  
  /**
   * 阶段 4: 研究经理决策
   */
  private async runDecisionPhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.DECISION, state);
    
    this.options.callbacks.onAgentStart?.(researchManager.name, state);
    const result = await researchManager.execute(state, userId);
    state.managerDecision = result.output;
    state = result.state;
    this.options.callbacks.onAgentComplete?.(researchManager.name, result.output, state);
    
    this.options.callbacks.onPhaseComplete?.(WorkflowPhase.DECISION, state);
    return state;
  }
  
  /**
   * 阶段 5: 交易员制定计划
   */
  private async runExecutionPhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.EXECUTION, state);
    
    this.options.callbacks.onAgentStart?.(trader.name, state);
    const result = await trader.execute(state, userId);
    state.tradingPlan = trader.parseTradingPlan(result.output, state.stockData.price);
    state = result.state;
    this.options.callbacks.onAgentComplete?.(trader.name, result.output, state);
    
    this.options.callbacks.onPhaseComplete?.(WorkflowPhase.EXECUTION, state);
    return state;
  }
  
  /**
   * 阶段 6: 风控审核
   */
  private async runRiskPhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.RISK, state);
    
    this.options.callbacks.onAgentStart?.(riskManager.name, state);
    const result = await riskManager.execute(state, userId);
    state.riskAssessment = riskManager.parseRiskAssessment(result.output);
    state = result.state;
    this.options.callbacks.onAgentComplete?.(riskManager.name, result.output, state);
    
    this.options.callbacks.onPhaseComplete?.(WorkflowPhase.RISK, state);
    return state;
  }
  
  /**
   * 生成最终推荐
   */
  private generateFinalRecommendation(state: TradingState): FinalRecommendation {
    // 解析研究经理的决策
    const managerDecision = researchManager.parseDecision(state.managerDecision || '');
    
    return {
      recommendation: managerDecision.recommendation,
      sentiment: managerDecision.sentiment,
      confidence: managerDecision.confidence,
      riskLevel: state.riskAssessment?.level || RiskLevel.MEDIUM,
      summary: managerDecision.summary,
      keyPoints: managerDecision.keyPoints,
      tradingPlan: state.tradingPlan || {
        action: 'hold',
        reasoning: '暂无交易计划',
      },
      riskAssessment: state.riskAssessment || {
        level: RiskLevel.MEDIUM,
        factors: [],
        mitigations: [],
      },
    };
  }
  
  private setPhase(phase: WorkflowPhase, state: TradingState) {
    this.currentPhase = phase;
    this.options.callbacks.onPhaseStart?.(phase, state);
  }
}

/**
 * 创建工作流实例
 */
export function createTradingWorkflow(options?: WorkflowOptions): TradingWorkflow {
  return new TradingWorkflow(options);
}

/**
 * 分析配置选项
 */
export interface AnalyzeOptions {
  callbacks?: WorkflowCallbacks;
  maxDebateRounds?: number; // 辩论轮数，默认 2，范围 1-3
  enableParallelAnalysis?: boolean; // 是否并行分析
}

/**
 * 简化的分析函数
 */
export async function analyzeStock(
  stockCode: string,
  market: string,
  stockData: StockData,
  llmProvider: string,
  userId: number,
  options?: AnalyzeOptions | WorkflowCallbacks
): Promise<{ state: TradingState; recommendation: FinalRecommendation }> {
  // 兼容旧的 callbacks 参数格式
  let analyzeOptions: AnalyzeOptions;
  if (options && 'onPhaseStart' in options) {
    // 旧格式：直接传入 callbacks
    analyzeOptions = { callbacks: options as WorkflowCallbacks };
  } else {
    analyzeOptions = (options as AnalyzeOptions) || {};
  }
  
  // 验证辩论轮数范围
  const maxDebateRounds = Math.min(3, Math.max(1, analyzeOptions.maxDebateRounds ?? 2));
  
  const workflow = createTradingWorkflow({
    maxDebateRounds,
    enableParallelAnalysis: analyzeOptions.enableParallelAnalysis ?? false, // 串行执行以便更好地跟踪进度
    callbacks: analyzeOptions.callbacks,
  });
  
  return workflow.execute(stockCode, market, stockData, llmProvider, userId);
}
