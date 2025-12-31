/**
 * SSE 分析 Hook
 * 用于实时接收多智能体分析进度和结果
 */

import { useState, useCallback, useRef } from 'react';
import { COOKIE_NAME } from '@/const';

// SSE 事件类型
export interface SSEEvent {
  type: 'progress' | 'agent_start' | 'agent_complete' | 'debate_round' | 'phase_start' | 'phase_complete' | 'result' | 'error';
  data: any;
  timestamp: number;
}

// 进度状态
export interface ProgressState {
  message: string;
  progress: number;
  currentAgent?: string;
  currentPhase?: string;
  completedAgents: string[];
  debateRounds: number;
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
    console.error('解析用户信息失败:', e);
  }
  return null;
}

export function useSSEAnalysis(): UseSSEAnalysisReturn {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState<ProgressState>({
    message: '',
    progress: 0,
    completedAgents: [],
    debateRounds: 0,
  });
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const eventSourceRef = useRef<EventSource | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const cancelAnalysis = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsAnalyzing(false);
  }, []);

  const startAnalysis = useCallback((params: AnalysisParams) => {
    // 取消之前的分析
    cancelAnalysis();
    
    // 重置状态
    setIsAnalyzing(true);
    setResult(null);
    setError(null);
    setProgress({
      message: '正在连接分析服务...',
      progress: 0,
      completedAgents: [],
      debateRounds: 0,
    });

    // 获取用户信息（测试版本：允许游客访问）
    const user = getUserFromStorage();
    const token = getCookie(COOKIE_NAME);
    
    // 测试版本：即使未登录也允许使用（游客模式）
    const isGuestMode = !user && !token;
    if (isGuestMode) {
      console.log('[SSE] 游客模式访问');
    }

    // 构建 SSE URL
    const url = new URL('/api/sse/analyze', window.location.origin);
    url.searchParams.set('stockCode', params.stockCode);
    url.searchParams.set('market', params.market);
    url.searchParams.set('llmProvider', params.llmProvider);
    url.searchParams.set('useMultiAgent', String(params.useMultiAgent));
    // 辩论轮数
    if (params.debateRounds) {
      url.searchParams.set('debateRounds', String(params.debateRounds));
    }
    // 优先使用 cookie，如果没有则使用 userId，游客模式使用 userId=0
    if (token) {
      url.searchParams.set('token', token);
    }
    if (user) {
      url.searchParams.set('userId', String(user.id));
    } else {
      // 游客模式：使用 userId=0
      url.searchParams.set('userId', '0');
    }

    // 使用 fetch + ReadableStream 处理 SSE（更好的错误处理）
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'text/event-stream',
      },
      signal: abortController.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('无法读取响应流');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          
          if (done) {
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          
          // 处理 SSE 数据
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; // 保留不完整的行

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const event: SSEEvent = JSON.parse(line.slice(6));
                handleSSEEvent(event);
              } catch (e) {
                console.error('解析 SSE 事件失败:', e, line);
              }
            }
          }
        }
      })
      .catch((err) => {
        if (err.name === 'AbortError') {
          console.log('分析已取消');
          return;
        }
        console.error('SSE 连接错误:', err);
        setError(err.message || '连接分析服务失败');
        setIsAnalyzing(false);
      });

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

        case 'debate_round':
          setProgress(prev => ({
            ...prev,
            debateRounds: event.data.round,
            message: `辩论第 ${event.data.round} 轮完成`,
          }));
          break;

        case 'result':
          if (event.data.success && event.data.data) {
            setResult({
              ...event.data.data,
              timestamp: new Date(event.data.data.timestamp),
            });
            setProgress(prev => ({
              ...prev,
              message: '分析完成！',
              progress: 100,
            }));
          }
          setIsAnalyzing(false);
          break;

        case 'error':
          setError(event.data.message);
          setIsAnalyzing(false);
          break;
      }
    }
  }, [cancelAnalysis]);

  return {
    isAnalyzing,
    progress,
    result,
    error,
    startAnalysis,
    cancelAnalysis,
  };
}
