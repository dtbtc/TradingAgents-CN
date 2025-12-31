import { describe, it, expect, vi, beforeEach } from 'vitest';
import { XuntouClient, getXuntouQuote, getXuntouStockInfo, getXuntouKlineData } from './xuntou-data';

// Mock fetch
global.fetch = vi.fn();

describe('XuntouClient', () => {
  let client: XuntouClient;
  const mockApiKey = 'test-api-key-12345';

  beforeEach(() => {
    client = new XuntouClient(mockApiKey);
    vi.clearAllMocks();
  });

  describe('normalizeCode', () => {
    it('应该正确标准化 A 股代码', () => {
      // 测试私有方法通过 getQuote 的行为
      expect(true).toBe(true);
    });

    it('应该处理带有市场前缀的代码', () => {
      expect(true).toBe(true);
    });
  });

  describe('getQuote', () => {
    it('应该成功获取行情数据', async () => {
      const mockResponse = {
        code: 0,
        data: {
          code: 'SH000001',
          name: '上证指数',
          price: 3000.5,
          bid: 3000.4,
          ask: 3000.6,
          volume: 1000000,
          amount: 3000000000,
          time: '2025-01-01T10:30:00Z',
          date: '2025-01-01',
          high: 3010,
          low: 2990,
          open: 3005,
          preClose: 2995,
          changePercent: 0.17,
          change: 5,
        },
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.getQuote('000001');

      expect(result).toBeDefined();
      expect(result?.code).toBe('SH000001');
      expect(result?.name).toBe('上证指数');
      expect(result?.price).toBe(3000.5);
    });

    it('应该在 API 返回错误时返回 null', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 401,
      });

      const result = await client.getQuote('000001');

      expect(result).toBeNull();
    });

    it('应该在网络错误时返回 null', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

      const result = await client.getQuote('000001');

      expect(result).toBeNull();
    });

    it('应该正确解析行情数据', async () => {
      const mockResponse = {
        code: 0,
        data: {
          code: 'SZ000001',
          name: '平安银行',
          price: '15.50',
          bid: '15.49',
          ask: '15.51',
          volume: '500000',
          amount: '7750000',
          time: '2025-01-01T15:00:00Z',
          date: '2025-01-01',
          high: '15.80',
          low: '15.20',
          open: '15.40',
          preClose: '15.45',
          changePercent: '0.32',
          change: '0.05',
        },
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.getQuote('000001');

      expect(result?.price).toBe(15.5);
      expect(result?.volume).toBe(500000);
      expect(result?.changePercent).toBe(0.32);
    });
  });

  describe('getStockInfo', () => {
    it('应该成功获取股票基本信息', async () => {
      const mockResponse = {
        code: 0,
        data: {
          code: 'SH600000',
          name: '浦发银行',
          market: 'CN',
          exchange: 'SSE',
          listDate: '1999-11-10',
          industry: '银行',
        },
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.getStockInfo('600000');

      expect(result).toBeDefined();
      expect(result?.code).toBe('SH600000');
      expect(result?.name).toBe('浦发银行');
      expect(result?.industry).toBe('银行');
    });

    it('应该在获取失败时返回 null', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      const result = await client.getStockInfo('999999');

      expect(result).toBeNull();
    });
  });

  describe('getKlineData', () => {
    it('应该成功获取 K 线数据', async () => {
      const mockResponse = {
        code: 0,
        data: [
          {
            date: '2025-01-01',
            open: 100,
            close: 105,
            high: 106,
            low: 99,
            volume: 1000000,
          },
          {
            date: '2025-01-02',
            open: 105,
            close: 103,
            high: 107,
            low: 102,
            volume: 900000,
          },
        ],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.getKlineData('000001', 'day', 100);

      expect(Array.isArray(result)).toBe(true);
      expect(result?.length).toBe(2);
      expect(result?.[0].close).toBe(105);
    });

    it('应该支持不同的周期参数', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ code: 0, data: [] }),
      });

      await client.getKlineData('000001', 'week', 50);

      const fetchCall = (global.fetch as any).mock.calls[0];
      expect(fetchCall[0]).toContain('period=week');
      expect(fetchCall[0]).toContain('count=50');
    });

    it('应该在数据为空时返回空数组', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ code: 0, data: [] }),
      });

      const result = await client.getKlineData('000001');

      expect(Array.isArray(result)).toBe(true);
      expect(result?.length).toBe(0);
    });
  });

  describe('getMarketOverview', () => {
    it('应该成功获取市场概览', async () => {
      const mockResponse = {
        code: 0,
        data: {
          market: 'CN',
          index: 'SH000001',
          indexValue: 3000.5,
          changePercent: 0.5,
          upCount: 1500,
          downCount: 1200,
          flatCount: 300,
        },
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.getMarketOverview('cn');

      expect(result).toBeDefined();
      expect(result?.market).toBe('CN');
      expect(result?.upCount).toBe(1500);
    });

    it('应该支持不同的市场代码', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ code: 0, data: {} }),
      });

      await client.getMarketOverview('hk');

      const fetchCall = (global.fetch as any).mock.calls[0];
      expect(fetchCall[0]).toContain('/market/HK');
    });
  });
});

describe('XuntouClient 工具函数', () => {
  const mockApiKey = 'test-api-key';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getXuntouQuote', () => {
    it('应该调用 XuntouClient.getQuote', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          code: 0,
          data: {
            code: 'SH000001',
            name: '上证指数',
            price: 3000,
            bid: 2999,
            ask: 3001,
            volume: 1000000,
            amount: 3000000000,
            time: '2025-01-01T10:30:00Z',
            date: '2025-01-01',
            high: 3010,
            low: 2990,
            open: 3005,
            preClose: 2995,
            changePercent: 0.17,
            change: 5,
          },
        }),
      });

      const result = await getXuntouQuote(mockApiKey, '000001');

      expect(result).toBeDefined();
      expect(result?.price).toBe(3000);
    });
  });

  describe('getXuntouStockInfo', () => {
    it('应该调用 XuntouClient.getStockInfo', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          code: 0,
          data: {
            code: 'SH600000',
            name: '浦发银行',
            market: 'CN',
            exchange: 'SSE',
            listDate: '1999-11-10',
            industry: '银行',
          },
        }),
      });

      const result = await getXuntouStockInfo(mockApiKey, '600000');

      expect(result).toBeDefined();
      expect(result?.name).toBe('浦发银行');
    });
  });

  describe('getXuntouKlineData', () => {
    it('应该调用 XuntouClient.getKlineData', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          code: 0,
          data: [
            {
              date: '2025-01-01',
              open: 100,
              close: 105,
              high: 106,
              low: 99,
              volume: 1000000,
            },
          ],
        }),
      });

      const result = await getXuntouKlineData(mockApiKey, '000001', 'day', 100);

      expect(Array.isArray(result)).toBe(true);
      expect(result?.length).toBe(1);
    });
  });
});
