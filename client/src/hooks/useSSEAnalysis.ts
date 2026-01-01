/**
 * SSE 分析 Hook
 * 用于实时接收多智能体分析进度和结果
 * 
 * 简化版本：移除复杂的自动重连机制，依赖服务端心跳保持连接
 */

import { useState, useCallback, useRef } from 'react';
import { COOKIE_NAME } from '@/const';

// SSE 事件类型
export interface SSEEvent {
  type: 'progress' | 'agent_start' | 'agent_complete' | 'agent_thinking' | 'debate_round' | 'phase_start' | 'phase_complete' | 'result' | 'error';
  data: any;
  timestamp: number;
}

// 连接状态（简化版）
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

// 进度状态
export interface ProgressState {
  message: string;
  progress: number;
  currentAgent?: string;
  currentPhase?: string;
  completedAgents: string[];
  debateRounds: number;
  analysisMode?: 'multi-agent' | 'simple';
}

// 分析结果
export interface AnalysisResult {
  stockCode: string;
  stockName: string;
  market: 'cn' | 'hk' | 'us';
  currentPrice: number;
  priceChange: number;
  priceChangePercent: number;
  sentiment: string;
  confidence: number;
  recommendation: string;
  riskLevel: string;
  analysis: string;
  keyPoints: string[];
  llmProvider: string;
  timestamp: Date;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  multiAgentDetails?: {
    marketAnalysis?: string;
    fundamentalsAnalysis?: string;
    newsAnalysis?: string;
    socialAnalysis?: string;
    bullArguments?: string;
    bearArguments?: string;
    debateRounds?: Array<{
      round: number;
      bullArgument: string;
      bearArgument: string;
      summary?: string;
    }>;
    debateRoundsConfig?: number;
    managerDecision?: string;
    tradingPlan?: any;
    riskAssessment?: any;
  };
}

// 分析参数
export interface AnalysisParams {
  stockCode: string;
  market: 'cn' | 'hk' | 'us';
  llmProvider: 'deepseek' | 'dashscope';
  useMultiAgent: boolean;
  debateRounds?: number;
}

// 智能体思考过程状态
export interface AgentThinkingState {
  agentName: string;
  content: string; // 累积的思考内容
}

// Hook 返回类型
export interface UseSSEAnalysisReturn {
  isAnalyzing: boolean;
  connectionStatus: ConnectionStatus;
  progress: ProgressState;
  result: AnalysisResult | null;
  error: string | null;
  agentThinking: Map<string, string>; // 智能体名 -> 思考内容
  startAnalysis: (params: AnalysisParams) => void;
  cancelAnalysis: () => void;
  retryAnalysis: () => void; // 新增：手动重试
}

// 获取 cookie 值
function getCookie(name: string): string | null {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return parts.pop()?.split(';').shift() || null;
  }
  return null;
}

// 从 localStorage 获取用户信息
function getUserFromStorage(): { id: number; openId: string } | null {
  try {
    const userInfo = localStorage.getItem('manus-runtime-user-info');
    if (userInfo) {
      const parsed = JSON.parse(userInfo);
      if (parsed && parsed.id) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('[SSE] 解析用户信息失败:', e);
  }
  return null;
}

export function useSSEAnalysis(): UseSSEAnalysisReturn {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [progress, setProgress] = useState<ProgressState>({
    message: '',
    progress: 0,
    completedAgents: [],
    debateRounds: 0,
  });
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [agentThinking, setAgentThinking] = useState<Map<string, string>>(new Map());
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const paramsRef = useRef<AnalysisParams | null>(null);
  const startTimeRef = useRef<number>(0);

  // 取消分析
  const cancelAnalysis = useCallback(() => {
    console.log('[SSE] 用户取消分析');
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsAnalyzing(false);
    setConnectionStatus('disconnected');
  }, []);

  // 执行分析
  const executeAnalysis = useCallback((params: AnalysisParams) => {
    // 清理之前的连接
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // 重置状态
    setResult(null);
    setError(null);
    setAgentThinking(new Map()); // 清空思考过程
    setIsAnalyzing(true);
    setConnectionStatus('connecting');
    setProgress({
      message: '正在连接分析服务...',
      progress: 0,
      completedAgents: [],
      debateRounds: 0,
      analysisMode: params.useMultiAgent ? 'multi-agent' : 'simple',
    });

    // 保存参数用于重试
    paramsRef.current = params;
    startTimeRef.current = Date.now();

    // 获取用户信息
    const user = getUserFromStorage();
    const token = getCookie(COOKIE_NAME);

    // 构建 SSE URL
    const url = new URL('/api/sse/analyze', window.location.origin);
    url.searchParams.set('stockCode', params.stockCode);
    url.searchParams.set('market', params.market);
    url.searchParams.set('llmProvider', params.llmProvider);
    url.searchParams.set('useMultiAgent', String(params.useMultiAgent));
    
    if (params.debateRounds) {
      url.searchParams.set('debateRounds', String(params.debateRounds));
    }
    
    if (token) {
      url.searchParams.set('token', token);
    }
    if (user) {
      url.searchParams.set('userId', String(user.id));
    } else {
      url.searchParams.set('userId', '0'); // 游客模式
    }

    console.log('[SSE] 开始分析', {
      stockCode: params.stockCode,
      market: params.market,
      useMultiAgent: params.useMultiAgent,
      debateRounds: params.debateRounds,
    });

    // 创建 AbortController
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    // 处理 SSE 事件
    function handleSSEEvent(event: SSEEvent) {
      switch (event.type) {
        case 'progress':
          setProgress(prev => ({
            ...prev,
            message: event.data.message,
            progress: event.data.progress ?? prev.progress,
          }));
          break;

        case 'phase_start':
          setProgress(prev => ({
            ...prev,
            currentPhase: event.data.phase,
            progress: event.data.progress ?? prev.progress,
          }));
          break;

        case 'agent_start':
          setProgress(prev => ({
            ...prev,
            currentAgent: event.data.agentName,
            message: `${event.data.agentName} 正在分析...`,
          }));
          break;

        case 'agent_complete':
          setProgress(prev => ({
            ...prev,
            completedAgents: [...prev.completedAgents, event.data.agentName],
            message: `${event.data.agentName} 分析完成`,
          }));
          break;

        case 'agent_thinking':
          // 实时更新智能体思考过程
          setAgentThinking(prev => {
            const newMap = new Map(prev);
            const agentName = event.data.agentName;
            const currentContent = newMap.get(agentName) || '';
            newMap.set(agentName, currentContent + event.data.chunk);
            return newMap;
          });
          break;

        case 'debate_round':
          setProgress(prev => ({
            ...prev,
            debateRounds: event.data.round,
            message: `辩论第 ${event.data.round}/${event.data.totalRounds || params.debateRounds} 轮完成`,
          }));
          break;

        case 'result':
          const duration = ((Date.now() - startTimeRef.current) / 1000).toFixed(1);
          console.log(`[SSE] 分析完成，耗时 ${duration} 秒`);
          
          if (event.data.success && event.data.data) {
            setResult({
              ...event.data.data,
              timestamp: new Date(event.data.data.timestamp),
            });
            setProgress(prev => ({
              ...prev,
              message: `分析完成！耗时 ${duration} 秒`,
              progress: 100,
            }));
          }
          setIsAnalyzing(false);
          setConnectionStatus('disconnected');
          break;

        case 'error':
          console.error('[SSE] 服务器返回错误', event.data);
          setError(event.data.message);
          setIsAnalyzing(false);
          setConnectionStatus('error');
          break;
      }
    }

    // 发起请求
    fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
      signal: abortController.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        setConnectionStatus('connected');
        console.log('[SSE] 连接已建立');

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('无法读取响应流');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          
          if (done) {
            console.log('[SSE] 流结束');
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          
          // 处理 SSE 数据
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            // 忽略心跳注释（以 : 开头）
            if (line.startsWith(':')) {
              continue;
            }
            if (line.startsWith('data: ')) {
              try {
                const event: SSEEvent = JSON.parse(line.slice(6));
                handleSSEEvent(event);
              } catch (e) {
                console.error('[SSE] 解析事件失败', { error: e, line });
              }
            }
          }
        }
      })
      .catch((err) => {
        if (err.name === 'AbortError') {
          console.log('[SSE] 请求已取消');
          return;
        }

        console.error('[SSE] 连接错误', err);
        setError(`连接失败: ${err.message}。请点击"重试"按钮重新分析。`);
        setIsAnalyzing(false);
        setConnectionStatus('error');
      });
  }, []);

  // 开始分析
  const startAnalysis = useCallback((params: AnalysisParams) => {
    executeAnalysis(params);
  }, [executeAnalysis]);

  // 手动重试
  const retryAnalysis = useCallback(() => {
    if (paramsRef.current) {
      console.log('[SSE] 用户手动重试');
      executeAnalysis(paramsRef.current);
    }
  }, [executeAnalysis]);

  return {
    isAnalyzing,
    connectionStatus,
    progress,
    result,
    error,
    agentThinking,
    startAnalysis,
    cancelAnalysis,
    retryAnalysis,
  };
}
