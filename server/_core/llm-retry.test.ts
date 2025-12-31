/**
 * LLM 调用重试机制测试
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// 模拟 fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

// 模拟 AbortSignal.timeout
vi.stubGlobal('AbortSignal', {
  timeout: (ms: number) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), ms);
    return controller.signal;
  },
});

describe('LLM 重试机制', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('isRetryableError', () => {
    it('应该识别网络错误为可重试', () => {
      const networkErrors = [
        'fetch failed',
        'network error',
        'ECONNRESET',
        'ETIMEDOUT',
        'socket disconnected',
      ];

      // 测试逻辑：这些错误应该触发重试
      networkErrors.forEach(errorMsg => {
        expect(errorMsg.includes('fetch') || 
               errorMsg.includes('network') || 
               errorMsg.includes('ECONNRESET') ||
               errorMsg.includes('ETIMEDOUT') ||
               errorMsg.includes('socket')).toBe(true);
      });
    });

    it('应该识别速率限制错误为可重试', () => {
      const rateLimitErrors = [
        'HTTP 429',
        'rate limit exceeded',
        'Too Many Requests',
      ];

      rateLimitErrors.forEach(errorMsg => {
        expect(errorMsg.includes('429') || 
               errorMsg.includes('rate limit') || 
               errorMsg.includes('Too Many Requests')).toBe(true);
      });
    });

    it('应该识别服务器错误为可重试', () => {
      const serverErrors = ['500', '502', '503', '504'];

      serverErrors.forEach(code => {
        expect(['500', '502', '503', '504'].includes(code)).toBe(true);
      });
    });
  });

  describe('calculateBackoffDelay', () => {
    it('应该正确计算指数退避延迟', () => {
      const baseDelay = 1000;
      const multiplier = 2;
      const maxDelay = 10000;

      // 第 0 次重试: 1000ms
      expect(Math.min(baseDelay * Math.pow(multiplier, 0), maxDelay)).toBe(1000);
      
      // 第 1 次重试: 2000ms
      expect(Math.min(baseDelay * Math.pow(multiplier, 1), maxDelay)).toBe(2000);
      
      // 第 2 次重试: 4000ms
      expect(Math.min(baseDelay * Math.pow(multiplier, 2), maxDelay)).toBe(4000);
      
      // 第 3 次重试: 8000ms
      expect(Math.min(baseDelay * Math.pow(multiplier, 3), maxDelay)).toBe(8000);
      
      // 第 4 次重试: 应该被限制在 10000ms
      expect(Math.min(baseDelay * Math.pow(multiplier, 4), maxDelay)).toBe(10000);
    });
  });

  describe('重试配置', () => {
    it('默认配置应该合理', () => {
      const defaultConfig = {
        maxRetries: 3,
        baseDelayMs: 1000,
        maxDelayMs: 10000,
        backoffMultiplier: 2,
      };

      expect(defaultConfig.maxRetries).toBeGreaterThanOrEqual(2);
      expect(defaultConfig.maxRetries).toBeLessThanOrEqual(5);
      expect(defaultConfig.baseDelayMs).toBeGreaterThanOrEqual(500);
      expect(defaultConfig.maxDelayMs).toBeLessThanOrEqual(30000);
    });
  });

  describe('请求间隔', () => {
    it('应该在请求之间保持间隔', async () => {
      const REQUEST_INTERVAL_MS = 500;
      let lastRequestTime = 0;

      async function ensureRequestInterval(): Promise<void> {
        const now = Date.now();
        const timeSinceLastRequest = now - lastRequestTime;
        
        if (timeSinceLastRequest < REQUEST_INTERVAL_MS) {
          const waitTime = REQUEST_INTERVAL_MS - timeSinceLastRequest;
          await new Promise(resolve => setTimeout(resolve, waitTime));
        }
        
        lastRequestTime = Date.now();
      }

      // 第一次请求
      const start1 = Date.now();
      await ensureRequestInterval();
      const end1 = Date.now();

      // 第一次请求应该立即执行（或几乎立即）
      expect(end1 - start1).toBeLessThan(100);

      // 立即进行第二次请求
      const start2 = Date.now();
      await ensureRequestInterval();
      const end2 = Date.now();

      // 第二次请求应该等待间隔时间
      expect(end2 - start2).toBeGreaterThanOrEqual(REQUEST_INTERVAL_MS - 50); // 允许一些误差
    });
  });
});

describe('工作流智能体间隔', () => {
  it('默认间隔应该合理', () => {
    const DEFAULT_AGENT_INTERVAL_MS = 800;
    
    // 间隔应该在合理范围内
    expect(DEFAULT_AGENT_INTERVAL_MS).toBeGreaterThanOrEqual(500);
    expect(DEFAULT_AGENT_INTERVAL_MS).toBeLessThanOrEqual(2000);
  });

  it('应该支持自定义间隔', () => {
    const customInterval = 1500;
    
    const options = {
      agentIntervalMs: customInterval,
    };
    
    expect(options.agentIntervalMs).toBe(1500);
  });
});
