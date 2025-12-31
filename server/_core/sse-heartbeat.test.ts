/**
 * SSE 心跳机制单元测试
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('SSE 心跳机制', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('应该每 15 秒发送一次心跳', () => {
    const mockWrite = vi.fn();
    const mockRes = {
      write: mockWrite,
    };

    // 模拟心跳逻辑
    const heartbeatInterval = setInterval(() => {
      mockRes.write(`: heartbeat ${Date.now()}\n\n`);
    }, 15000);

    // 初始状态：没有心跳
    expect(mockWrite).not.toHaveBeenCalled();

    // 15 秒后：第一次心跳
    vi.advanceTimersByTime(15000);
    expect(mockWrite).toHaveBeenCalledTimes(1);
    expect(mockWrite).toHaveBeenCalledWith(expect.stringContaining(': heartbeat'));

    // 30 秒后：第二次心跳
    vi.advanceTimersByTime(15000);
    expect(mockWrite).toHaveBeenCalledTimes(2);

    // 45 秒后：第三次心跳
    vi.advanceTimersByTime(15000);
    expect(mockWrite).toHaveBeenCalledTimes(3);

    clearInterval(heartbeatInterval);
  });

  it('心跳消息应该是 SSE 注释格式', () => {
    const heartbeatMessage = `: heartbeat ${Date.now()}\n\n`;
    
    // SSE 注释以 : 开头
    expect(heartbeatMessage.startsWith(':')).toBe(true);
    // 以双换行结尾
    expect(heartbeatMessage.endsWith('\n\n')).toBe(true);
  });

  it('客户端应该能识别心跳并更新最后事件时间', () => {
    let lastEventTime = Date.now();
    
    // 模拟客户端处理 SSE 数据
    const processSSELine = (line: string) => {
      if (line.startsWith(':')) {
        // 心跳消息
        lastEventTime = Date.now();
        return 'heartbeat';
      }
      if (line.startsWith('data: ')) {
        // 数据消息
        lastEventTime = Date.now();
        return 'data';
      }
      return 'unknown';
    };

    // 测试心跳识别
    expect(processSSELine(': heartbeat 1234567890')).toBe('heartbeat');
    expect(processSSELine(':ping')).toBe('heartbeat');
    
    // 测试数据消息识别
    expect(processSSELine('data: {"type":"progress"}')).toBe('data');
    
    // 测试未知消息
    expect(processSSELine('unknown message')).toBe('unknown');
  });

  it('45 秒无事件应该触发连接警告', () => {
    const TIMEOUT_THRESHOLD = 45000; // 45 秒
    let lastEventTime = Date.now();
    let connectionStatus = 'connected';

    // 模拟心跳检测逻辑
    const checkConnection = () => {
      const timeSinceLastEvent = Date.now() - lastEventTime;
      if (timeSinceLastEvent > TIMEOUT_THRESHOLD) {
        connectionStatus = 'error';
      }
    };

    // 初始状态：连接正常
    checkConnection();
    expect(connectionStatus).toBe('connected');

    // 模拟 30 秒后检查
    vi.advanceTimersByTime(30000);
    checkConnection();
    expect(connectionStatus).toBe('connected');

    // 模拟 50 秒后检查（超过阈值）
    vi.advanceTimersByTime(20000);
    checkConnection();
    expect(connectionStatus).toBe('error');
  });

  it('收到心跳后应该重置超时计时', () => {
    const TIMEOUT_THRESHOLD = 45000;
    let lastEventTime = Date.now();
    let connectionStatus = 'connected';

    const checkConnection = () => {
      const timeSinceLastEvent = Date.now() - lastEventTime;
      if (timeSinceLastEvent > TIMEOUT_THRESHOLD) {
        connectionStatus = 'error';
      }
    };

    const receiveHeartbeat = () => {
      lastEventTime = Date.now();
    };

    // 模拟 40 秒后收到心跳
    vi.advanceTimersByTime(40000);
    receiveHeartbeat();
    checkConnection();
    expect(connectionStatus).toBe('connected');

    // 再过 40 秒后检查（距离上次心跳 40 秒，未超时）
    vi.advanceTimersByTime(40000);
    checkConnection();
    expect(connectionStatus).toBe('connected');

    // 再过 10 秒后检查（距离上次心跳 50 秒，超时）
    vi.advanceTimersByTime(10000);
    checkConnection();
    expect(connectionStatus).toBe('error');
  });
});

describe('LLM 重试机制', () => {
  it('应该识别可重试的错误', () => {
    const isRetryableError = (error: any): boolean => {
      const errorMessage = error?.message || String(error);
      
      if (errorMessage.includes('fetch failed') ||
          errorMessage.includes('network') ||
          errorMessage.includes('ECONNRESET') ||
          errorMessage.includes('ETIMEDOUT') ||
          errorMessage.includes('socket') ||
          errorMessage.includes('disconnected')) {
        return true;
      }
      
      if (errorMessage.includes('429') || 
          errorMessage.includes('rate limit') || 
          errorMessage.includes('Too Many Requests')) {
        return true;
      }
      
      if (errorMessage.includes('500') || 
          errorMessage.includes('502') || 
          errorMessage.includes('503') || 
          errorMessage.includes('504')) {
        return true;
      }
      
      if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
        return true;
      }
      
      return false;
    };

    // 网络错误 - 可重试
    expect(isRetryableError({ message: 'fetch failed' })).toBe(true);
    expect(isRetryableError({ message: 'ECONNRESET' })).toBe(true);
    expect(isRetryableError({ message: 'socket disconnected' })).toBe(true);

    // 速率限制 - 可重试
    expect(isRetryableError({ message: 'HTTP 429 Too Many Requests' })).toBe(true);
    expect(isRetryableError({ message: 'rate limit exceeded' })).toBe(true);

    // 服务器错误 - 可重试
    expect(isRetryableError({ message: 'HTTP 500 Internal Server Error' })).toBe(true);
    expect(isRetryableError({ message: 'HTTP 502 Bad Gateway' })).toBe(true);
    expect(isRetryableError({ message: 'HTTP 503 Service Unavailable' })).toBe(true);

    // 超时 - 可重试
    expect(isRetryableError({ message: 'Request timeout' })).toBe(true);

    // 其他错误 - 不可重试
    expect(isRetryableError({ message: 'Invalid API key' })).toBe(false);
    expect(isRetryableError({ message: 'HTTP 400 Bad Request' })).toBe(false);
    expect(isRetryableError({ message: 'HTTP 401 Unauthorized' })).toBe(false);
  });

  it('应该计算正确的指数退避延迟', () => {
    const calculateBackoffDelay = (attempt: number, baseDelayMs: number, maxDelayMs: number, multiplier: number): number => {
      const delayMs = baseDelayMs * Math.pow(multiplier, attempt);
      return Math.min(delayMs, maxDelayMs);
    };

    const baseDelay = 1000;
    const maxDelay = 10000;
    const multiplier = 2;

    // 第 0 次重试：1000ms
    expect(calculateBackoffDelay(0, baseDelay, maxDelay, multiplier)).toBe(1000);
    
    // 第 1 次重试：2000ms
    expect(calculateBackoffDelay(1, baseDelay, maxDelay, multiplier)).toBe(2000);
    
    // 第 2 次重试：4000ms
    expect(calculateBackoffDelay(2, baseDelay, maxDelay, multiplier)).toBe(4000);
    
    // 第 3 次重试：8000ms
    expect(calculateBackoffDelay(3, baseDelay, maxDelay, multiplier)).toBe(8000);
    
    // 第 4 次重试：应该被限制在 10000ms
    expect(calculateBackoffDelay(4, baseDelay, maxDelay, multiplier)).toBe(10000);
  });
});
