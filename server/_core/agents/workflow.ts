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
  onAgentThinking?: (agentName: string, chunk: string) => void; // 智能体思考过程流式输出
  onDebateRound?: (round: number, bull: string, bear: string) => void;
  onError?: (error: Error, phase: WorkflowPhase) => void;
}

// 工作流配置
export interface WorkflowOptions {
  maxDebateRounds?: number;
  enableParallelAnalysis?: boolean;
  timeoutMs?: number;
  callbacks?: WorkflowCallbacks;
  agentIntervalMs?: number; // 智能体调用间隔（毫秒）
}

// 默认智能体调用间隔（毫秒）
const DEFAULT_AGENT_INTERVAL_MS = 800;

/**
 * 延迟函数
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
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
      timeoutMs: options.timeoutMs ?? 300000, // 增加到 5 分钟，确保研究员分析有足够时间
      callbacks: options.callbacks ?? {},
      agentIntervalMs: options.agentIntervalMs ?? DEFAULT_AGENT_INTERVAL_MS,
    };
  }
  
  /**
   * 在智能体调用之间添加间隔
   */
  private async waitBetweenAgents(): Promise<void> {
    if (this.options.agentIntervalMs > 0) {
      console.log(`[Workflow] 等待 ${this.options.agentIntervalMs}ms 后继续...`);
      await delay(this.options.agentIntervalMs);
    }
  }
  
  /**
   * 执行完整的分析工作流
   * 注意：整个工作流有 5 分钟超时限制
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
    
    const workflowStartTime = Date.now();
    console.log(`[Workflow] ========================================`);
    console.log(`[Workflow] 开始分析 ${stockCode}`);
    console.log(`[Workflow] 辩论轮数: ${state.maxDebateRounds}`);
    console.log(`[Workflow] 智能体间隔: ${this.options.agentIntervalMs}ms`);
    console.log(`[Workflow] 超时限制: ${this.options.timeoutMs}ms`);
    console.log(`[Workflow] ========================================`);
    
    try {
      // 阶段 1: 分析师分析
      console.log(`[Workflow] 开始阶段 1: 分析师分析`);
      state = await this.runAnalysisPhase(state, userId);
      console.log(`[Workflow] 阶段 1 完成，已耗时 ${Math.round((Date.now()-workflowStartTime)/1000)}秒`);
      
      // 检查超时
      if (Date.now() - workflowStartTime > this.options.timeoutMs) {
        throw new Error('工作流超时');
      }
      
      // 阶段 2: 研究员初步观点
      console.log(`[Workflow] 开始阶段 2: 研究员初步观点`);
      state = await this.runResearchPhase(state, userId);
      console.log(`[Workflow] 阶段 2 完成，已耗时 ${Math.round((Date.now()-workflowStartTime)/1000)}秒`);
      
      // 检查超时
      if (Date.now() - workflowStartTime > this.options.timeoutMs) {
        throw new Error('工作流超时');
      }
      
      // 阶段 3: 多空辩论
      console.log(`[Workflow] 开始阶段 3: 多空辩论`);
      state = await this.runDebatePhase(state, userId);
      console.log(`[Workflow] 阶段 3 完成，已耗时 ${Math.round((Date.now()-workflowStartTime)/1000)}秒`);
      
      // 检查超时
      if (Date.now() - workflowStartTime > this.options.timeoutMs) {
        throw new Error('工作流超时');
      }
      
      // 阶段 4: 研究经理决策
      console.log(`[Workflow] 开始阶段 4: 研究经理决策`);
      state = await this.runDecisionPhase(state, userId);
      console.log(`[Workflow] 阶段 4 完成，已耗时 ${Math.round((Date.now()-workflowStartTime)/1000)}秒`);
      
      // 阶段 5: 交易员制定计划
      console.log(`[Workflow] 开始阶段 5: 交易员制定计划`);
      state = await this.runExecutionPhase(state, userId);
      console.log(`[Workflow] 阶段 5 完成，已耗时 ${Math.round((Date.now()-workflowStartTime)/1000)}秒`);
      
      // 阶段 6: 风控审核
      console.log(`[Workflow] 开始阶段 6: 风控审核`);
      state = await this.runRiskPhase(state, userId);
      console.log(`[Workflow] 阶段 6 完成，已耗时 ${Math.round((Date.now()-workflowStartTime)/1000)}秒`);
      
      // 生成最终推荐
      const recommendation = this.generateFinalRecommendation(state);
      state.finalRecommendation = recommendation;
      
      this.setPhase(WorkflowPhase.COMPLETE, state);
      
      const totalTime = Math.round((Date.now()-workflowStartTime)/1000);
      console.log(`[Workflow] ========================================`);
      console.log(`[Workflow] 分析完成 ${stockCode}`);
      console.log(`[Workflow] 总耗时: ${totalTime}秒`);
      console.log(`[Workflow] ========================================`);
      
      return { state, recommendation };
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      const totalTime = Math.round((Date.now()-workflowStartTime)/1000);
      console.error(`[Workflow] 分析失败 (耗时 ${totalTime}秒):`, err.message);
      this.options.callbacks.onError?.(err, this.currentPhase);
      throw error;
    }
  }
  
  /**
   * 阶段 1: 分析师分析
   */
  private async runAnalysisPhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.ANALYSIS, state);
    
    // 分析师列表
    const analysts = [
      { agent: marketAnalyst, field: 'marketAnalysis' as const },
      { agent: fundamentalsAnalyst, field: 'fundamentalsAnalysis' as const },
      { agent: newsAnalyst, field: 'newsAnalysis' as const },
      { agent: socialAnalyst, field: 'socialAnalysis' as const },
    ];
    
    if (this.options.enableParallelAnalysis) {
      // 并行执行（注意：并行时 LLM 重试机制会自动处理限流）
      console.log('[Workflow] 并行执行分析师...');
      const results = await Promise.all(
        analysts.map(async ({ agent, field }) => {
          this.options.callbacks.onAgentStart?.(agent.name, state);
          try {
            const result = await agent.execute(state, userId, (chunk) => {
              this.options.callbacks.onAgentThinking?.(agent.name, chunk);
            });
            this.options.callbacks.onAgentComplete?.(agent.name, result.output, result.state);
            return { field, output: result.output, state: result.state, success: true };
          } catch (error) {
            console.error(`[Workflow] ${agent.name} 执行失败:`, error);
            return { field, output: `分析失败: ${error}`, state, success: false };
          }
        })
      );
      
      // 合并结果
      for (const { field, output } of results) {
        (state as any)[field] = output;
      }
    } else {
      // 串行执行（带间隔）
      console.log('[Workflow] 串行执行分析师...');
      for (let i = 0; i < analysts.length; i++) {
        const { agent, field } = analysts[i];
        
        // 非首个智能体前添加间隔
        if (i > 0) {
          await this.waitBetweenAgents();
        }
        
        this.options.callbacks.onAgentStart?.(agent.name, state);
        try {
          const result = await agent.execute(state, userId, (chunk) => {
            this.options.callbacks.onAgentThinking?.(agent.name, chunk);
          });
          (state as any)[field] = result.output;
          state = result.state;
          this.options.callbacks.onAgentComplete?.(agent.name, result.output, state);
        } catch (error) {
          console.error(`[Workflow] ${agent.name} 执行失败:`, error);
          (state as any)[field] = `分析失败: ${error}`;
          // 继续执行其他分析师
        }
      }
    }
    
    this.options.callbacks.onPhaseComplete?.(WorkflowPhase.ANALYSIS, state);
    return state;
  }
  
  /**
   * 阶段 2: 研究员初步观点
   * 注意：研究员需要综合分析师的所有输出，可能耗时较长
   */
  private async runResearchPhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.RESEARCH, state);
    const phaseStartTime = Date.now();
    
    // 多头研究员
    await this.waitBetweenAgents();
    this.options.callbacks.onAgentStart?.(bullResearcher.name, state);
    const bullStartTime = Date.now();
    try {
      const bullResult = await Promise.race([
        bullResearcher.execute(state, userId, (chunk) => {
          this.options.callbacks.onAgentThinking?.(bullResearcher.name, chunk);
        }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('多头研究员分析超时')), 60000)
        )
      ]);
      state.bullArguments = bullResult.output;
      state = bullResult.state;
      console.log(`[Workflow] 多头研究员完成，耗时 ${Math.round((Date.now()-bullStartTime)/1000)}秒`);
      this.options.callbacks.onAgentComplete?.(bullResearcher.name, bullResult.output, state);
    } catch (error) {
      console.error(`[Workflow] ${bullResearcher.name} 执行失败:`, error);
      state.bullArguments = '多头分析超时，建议谨慎看多';
    }
    
    // 空头研究员
    await this.waitBetweenAgents();
    this.options.callbacks.onAgentStart?.(bearResearcher.name, state);
    const bearStartTime = Date.now();
    try {
      const bearResult = await Promise.race([
        bearResearcher.execute(state, userId, (chunk) => {
          this.options.callbacks.onAgentThinking?.(bearResearcher.name, chunk);
        }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('空头研究员分析超时')), 60000)
        )
      ]);
      state.bearArguments = bearResult.output;
      state = bearResult.state;
      console.log(`[Workflow] 空头研究员完成，耗时 ${Math.round((Date.now()-bearStartTime)/1000)}秒`);
      this.options.callbacks.onAgentComplete?.(bearResearcher.name, bearResult.output, state);
    } catch (error) {
      console.error(`[Workflow] ${bearResearcher.name} 执行失败:`, error);
      state.bearArguments = '空头分析超时，建议谨慎看空';
    }
    
    console.log(`[Workflow] 研究阶段完成，总耗时 ${Math.round((Date.now()-phaseStartTime)/1000)}秒`);
    this.options.callbacks.onPhaseComplete?.(WorkflowPhase.RESEARCH, state);
    return state;
  }
  
  /**
   * 阶段 3: 多空辩论
   * 注意：辩论阶段每轮需要 2 次 LLM 调用，可能耗时较长
   */
  private async runDebatePhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.DEBATE, state);
    
    const debateStartTime = Date.now();
    const DEBATE_TIMEOUT_MS = 180000; // 辩论阶段最多 3 分钟
    
    for (let round = 1; round <= state.maxDebateRounds; round++) {
      // 检查辩论阶段是否超时
      const elapsed = Date.now() - debateStartTime;
      if (elapsed > DEBATE_TIMEOUT_MS) {
        console.warn(`[Workflow] 辩论阶段超时 (${Math.round(elapsed/1000)}秒)，跳过剩余轮次`);
        break;
      }
      
      state.currentDebateRound = round;
      console.log(`[Workflow] 辩论第 ${round}/${state.maxDebateRounds} 轮，已耗时 ${Math.round(elapsed/1000)}秒`);
      
      // 多头反驳
      await this.waitBetweenAgents();
      this.options.callbacks.onAgentStart?.(`${bullResearcher.name} (第${round}轮辩论)`, state);
      let bullArgument = '';
      const bullStartTime = Date.now();
      try {
        const bullResult = await Promise.race([
          bullResearcher.execute(state, userId),
          new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('多头研究员辩论超时')), 60000)
          )
        ]);
        bullArgument = bullResult.output;
        state = bullResult.state;
        console.log(`[Workflow] 多头研究员第${round}轮辩论完成，耗时 ${Math.round((Date.now()-bullStartTime)/1000)}秒`);
      } catch (error) {
        console.error(`[Workflow] 多头研究员第${round}轮辩论失败:`, error);
        bullArgument = state.bullArguments || '辩论超时，使用上一轮观点';
      }
      
      // 空头反驳
      await this.waitBetweenAgents();
      this.options.callbacks.onAgentStart?.(`${bearResearcher.name} (第${round}轮辩论)`, state);
      let bearArgument = '';
      const bearStartTime = Date.now();
      try {
        const bearResult = await Promise.race([
          bearResearcher.execute(state, userId),
          new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('空头研究员辩论超时')), 60000)
          )
        ]);
        bearArgument = bearResult.output;
        state = bearResult.state;
        console.log(`[Workflow] 空头研究员第${round}轮辩论完成，耗时 ${Math.round((Date.now()-bearStartTime)/1000)}秒`);
      } catch (error) {
        console.error(`[Workflow] 空头研究员第${round}轮辩论失败:`, error);
        bearArgument = state.bearArguments || '辩论超时，使用上一轮观点';
      }
      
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
      this.options.callbacks.onAgentComplete?.(`辩论第${round}轮`, `多头: ${bullArgument.substring(0,100)}... 空头: ${bearArgument.substring(0,100)}...`, state);
    }
    
    console.log(`[Workflow] 辩论阶段完成，共 ${state.debateRounds.length} 轮，总耗时 ${Math.round((Date.now()-debateStartTime)/1000)}秒`);
    this.options.callbacks.onPhaseComplete?.(WorkflowPhase.DEBATE, state);
    return state;
  }
  
  /**
   * 阶段 4: 研究经理决策
   */
  private async runDecisionPhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.DECISION, state);
    
    await this.waitBetweenAgents();
    this.options.callbacks.onAgentStart?.(researchManager.name, state);
    try {
      const result = await researchManager.execute(state, userId);
      state.managerDecision = result.output;
      state = result.state;
      this.options.callbacks.onAgentComplete?.(researchManager.name, result.output, state);
    } catch (error) {
      console.error(`[Workflow] ${researchManager.name} 执行失败:`, error);
      state.managerDecision = `决策失败: ${error}`;
    }
    
    this.options.callbacks.onPhaseComplete?.(WorkflowPhase.DECISION, state);
    return state;
  }
  
  /**
   * 阶段 5: 交易员制定计划
   */
  private async runExecutionPhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.EXECUTION, state);
    
    await this.waitBetweenAgents();
    this.options.callbacks.onAgentStart?.(trader.name, state);
    try {
      const result = await trader.execute(state, userId);
      state.tradingPlan = trader.parseTradingPlan(result.output, state.stockData.price);
      state = result.state;
      this.options.callbacks.onAgentComplete?.(trader.name, result.output, state);
    } catch (error) {
      console.error(`[Workflow] ${trader.name} 执行失败:`, error);
      state.tradingPlan = {
        action: 'hold',
        reasoning: `交易计划生成失败: ${error}`,
      };
    }
    
    this.options.callbacks.onPhaseComplete?.(WorkflowPhase.EXECUTION, state);
    return state;
  }
  
  /**
   * 阶段 6: 风控审核
   */
  private async runRiskPhase(state: TradingState, userId: number): Promise<TradingState> {
    this.setPhase(WorkflowPhase.RISK, state);
    
    await this.waitBetweenAgents();
    this.options.callbacks.onAgentStart?.(riskManager.name, state);
    try {
      const result = await riskManager.execute(state, userId);
      state.riskAssessment = riskManager.parseRiskAssessment(result.output);
      state = result.state;
      this.options.callbacks.onAgentComplete?.(riskManager.name, result.output, state);
    } catch (error) {
      console.error(`[Workflow] ${riskManager.name} 执行失败:`, error);
      state.riskAssessment = {
        level: RiskLevel.MEDIUM,
        factors: [`风险评估失败: ${error}`],
        mitigations: [],
      };
    }
    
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
  agentIntervalMs?: number; // 智能体调用间隔（毫秒）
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
    enableParallelAnalysis: analyzeOptions.enableParallelAnalysis ?? false, // 串行执行以便更好地跟踪进度和避免限流
    callbacks: analyzeOptions.callbacks,
    agentIntervalMs: analyzeOptions.agentIntervalMs ?? DEFAULT_AGENT_INTERVAL_MS,
  });
  
  return workflow.execute(stockCode, market, stockData, llmProvider, userId);
}
