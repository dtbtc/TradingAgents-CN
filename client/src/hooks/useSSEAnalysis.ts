/**
 * SSE 分析 Hook
 * 用于实时接收多智能体分析进度和结果
 * 包含连接状态监控、断开重连机制和详细日志
 */

import { useState, useCallback, useRef } from 'react';
import { COOKIE_NAME } from '@/const';

// SSE 事件类型
export interface SSEEvent {
  type: 'progress' | 'agent_start' | 'agent_complete' | 'debate_round' | 'phase_start' | 'phase_complete' | 'result' | 'error';
  data: any;
  timestamp: number;
}

// 连接状态
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error';

// 进度状态
export interface ProgressState {
  message: string;
  progress: number;
  currentAgent?: string;
  currentPhase?: string;
  completedAgents: string[];
  debateRounds: number;
  analysisMode?: 'multi-agent' | 'simple'; // 当前分析模式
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
  debateRounds?: number; // 辩论轮数，默认 2，范围 1-3
}

// Hook 返回类型
export interface UseSSEAnalysisReturn {
  isAnalyzing: boolean;
  connectionStatus: ConnectionStatus;
  progress: ProgressState;
  result: AnalysisResult | null;
  error: string | null;
  startAnalysis: (params: AnalysisParams) => void;
  cancelAnalysis: () => void;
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

// 日志函数
function log(level: 'info' | 'warn' | 'error', message: string, data?: any) {
  const timestamp = new Date().toISOString();
  const prefix = `[SSE ${timestamp}]`;
  if (data) {
    console[level](prefix, message, data);
  } else {
    console[level](prefix, message);
  }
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
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const paramsRef = useRef<AnalysisParams | null>(null);
  const retryCountRef = useRef(0);
  const maxRetries = 3;
  const lastEventTimeRef = useRef<number>(0);
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 清理函数
  const cleanup = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
  }, []);

  const cancelAnalysis = useCallback(() => {
    log('info', '用户取消分析');
    cleanup();
    setIsAnalyzing(false);
    setConnectionStatus('disconnected');
    retryCountRef.current = 0;
  }, [cleanup]);

  // 执行分析的核心函数
  const executeAnalysis = useCallback((params: AnalysisParams, isRetry: boolean = false) => {
    // 清理之前的连接
    cleanup();
    
    if (!isRetry) {
      // 重置状态（仅在非重试时）
      setResult(null);
      setError(null);
      setProgress({
        message: '正在连接分析服务...',
        progress: 0,
        completedAgents: [],
        debateRounds: 0,
        analysisMode: params.useMultiAgent ? 'multi-agent' : 'simple',
      });
    }

    setConnectionStatus(isRetry ? 'reconnecting' : 'connecting');
    log('info', isRetry ? '尝试重新连接...' : '开始分析', {
      stockCode: params.stockCode,
      market: params.market,
      useMultiAgent: params.useMultiAgent,
      debateRounds: params.debateRounds,
      retryCount: retryCountRef.current,
    });

    // 获取用户信息
    const user = getUserFromStorage();
    const token = getCookie(COOKIE_NAME);
    
    const isGuestMode = !user && !token;
    if (isGuestMode) {
      log('info', '游客模式访问');
    }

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
      url.searchParams.set('userId', '0');
    }

    log('info', '请求 URL', url.toString());

    // 创建 AbortController
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    // 记录开始时间
    const startTime = Date.now();
    lastEventTimeRef.current = startTime;

    // 设置心跳检测（每 30 秒检查一次）
    // 服务端每 15 秒发送心跳，所以 45 秒无事件表示连接可能有问题
    heartbeatIntervalRef.current = setInterval(() => {
      const timeSinceLastEvent = Date.now() - lastEventTimeRef.current;
      if (timeSinceLastEvent > 45000) { // 45 秒无事件（服务端心跳间隔 15 秒 x 3）
        log('warn', '连接可能已断开，超过 45 秒无事件');
        setConnectionStatus('error');
        setProgress(prev => ({
          ...prev,
          message: '连接可能已断开，请检查网络...',
        }));
      }
    }, 20000); // 每 20 秒检查一次

    // 处理 SSE 事件
    function handleSSEEvent(event: SSEEvent) {
      lastEventTimeRef.current = Date.now();
      log('info', `收到事件: ${event.type}`, event.data);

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

        case 'debate_round':
          setProgress(prev => ({
            ...prev,
            debateRounds: event.data.round,
            message: `辩论第 ${event.data.round}/${event.data.totalRounds || params.debateRounds} 轮完成`,
          }));
          break;

        case 'result':
          const duration = ((Date.now() - startTime) / 1000).toFixed(1);
          log('info', `分析完成，耗时 ${duration} 秒`);
          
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
          cleanup();
          retryCountRef.current = 0;
          break;

        case 'error':
          log('error', '服务器返回错误', event.data);
          setError(event.data.message);
          setIsAnalyzing(false);
          setConnectionStatus('error');
          cleanup();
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
        log('info', '连接已建立');
        retryCountRef.current = 0; // 连接成功，重置重试计数

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('无法读取响应流');
        }

        const decoder = new TextDecoder();
        let buffer = '';
        let eventCount = 0;

        while (true) {
          const { done, value } = await reader.read();
          
          if (done) {
            log('info', `流结束，共收到 ${eventCount} 个事件`);
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          
          // 处理 SSE 数据
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            // 处理服务端心跳（以 : 开头的行是 SSE 注释/心跳）
            if (line.startsWith(':')) {
              lastEventTimeRef.current = Date.now();
              // 心跳不记录日志，避免日志污染
              continue;
            }
            if (line.startsWith('data: ')) {
              try {
                const event: SSEEvent = JSON.parse(line.slice(6));
                eventCount++;
                handleSSEEvent(event);
              } catch (e) {
                log('error', '解析 SSE 事件失败', { error: e, line });
              }
            }
          }
        }
      })
      .catch((err) => {
        if (err.name === 'AbortError') {
          log('info', '请求已取消');
          return;
        }

        log('error', '连接错误', err);

        // 尝试重连
        if (retryCountRef.current < maxRetries && paramsRef.current) {
          retryCountRef.current++;
          log('info', `尝试重连 (${retryCountRef.current}/${maxRetries})...`);
          setConnectionStatus('reconnecting');
          setProgress(prev => ({
            ...prev,
            message: `连接中断，正在重连 (${retryCountRef.current}/${maxRetries})...`,
          }));
          
          // 延迟重连
          setTimeout(() => {
            if (paramsRef.current) {
              executeAnalysis(paramsRef.current, true);
            }
          }, 2000 * retryCountRef.current); // 递增延迟
        } else {
          setError(`连接失败: ${err.message}。请检查网络后重试。`);
          setIsAnalyzing(false);
          setConnectionStatus('error');
          cleanup();
        }
      });
  }, [cleanup]);

  const startAnalysis = useCallback((params: AnalysisParams) => {
    // 保存参数用于重连
    paramsRef.current = params;
    retryCountRef.current = 0;
    
    // 取消之前的分析
    cancelAnalysis();
    
    // 设置分析状态
    setIsAnalyzing(true);
    
    // 执行分析
    executeAnalysis(params, false);
  }, [cancelAnalysis, executeAnalysis]);

  return {
    isAnalyzing,
    connectionStatus,
    progress,
    result,
    error,
    startAnalysis,
    cancelAnalysis,
  };
}
