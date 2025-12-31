/**
 * 数据时效性和真实性判断功能测试
 */

import { describe, it, expect } from 'vitest';
import {
  DataSource,
  DataQuality,
  DataMetadata,
  createDataMetadata,
  calculateDataQuality,
  validateStockData,
  StockData,
} from './agents/types';

describe('数据元信息功能', () => {
  describe('createDataMetadata', () => {
    it('应该创建讯投研数据源的元信息', () => {
      const metadata = createDataMetadata(DataSource.XUNTOU, true, true);
      
      expect(metadata.source).toBe(DataSource.XUNTOU);
      expect(metadata.isRealtime).toBe(true);
      expect(metadata.isMarketOpen).toBe(true);
      expect(metadata.updateTime).toBeInstanceOf(Date);
      expect(metadata.fetchTime).toBeInstanceOf(Date);
    });

    it('应该创建 Yahoo Finance 数据源的元信息', () => {
      const metadata = createDataMetadata(DataSource.YAHOO, false, false);
      
      expect(metadata.source).toBe(DataSource.YAHOO);
      expect(metadata.isRealtime).toBe(false);
      expect(metadata.isMarketOpen).toBe(false);
    });

    it('应该创建模拟数据源的元信息', () => {
      const metadata = createDataMetadata(DataSource.MOCK, false, false);
      
      expect(metadata.source).toBe(DataSource.MOCK);
      expect(metadata.isRealtime).toBe(false);
      // createDataMetadata 默认返回 MEDIUM，质量由 calculateDataQuality 计算
      expect(metadata.quality).toBe(DataQuality.MEDIUM);
    });
  });

  describe('calculateDataQuality', () => {
    it('应该为完整的实时数据返回高质量', () => {
      const stockData = {
        code: '000001.SZ',
        name: '平安银行',
        price: 10.5,
        change: 0.2,
        changePercent: 1.94,
        volume: 50000000,
        metadata: createDataMetadata(DataSource.XUNTOU, true, true),
      };
      
      const quality = calculateDataQuality(stockData);
      expect(quality).toBe(DataQuality.HIGH);
    });

    it('应该为延迟数据返回中等质量', () => {
      const metadata = createDataMetadata(DataSource.YAHOO, false, true);
      metadata.warnings = ['数据有 15 分钟延迟'];
      
      const stockData = {
        code: 'AAPL',
        name: 'Apple Inc.',
        price: 150.0,
        change: 2.5,
        changePercent: 1.69,
        volume: 80000000,
        metadata,
      };
      
      const quality = calculateDataQuality(stockData);
      expect(quality).toBe(DataQuality.MEDIUM);
    });

    it('应该为模拟数据返回低质量', () => {
      const stockData = {
        code: '000001.SZ',
        name: '平安银行',
        price: 10.5,
        change: 0.2,
        changePercent: 1.94,
        volume: 50000000,
        metadata: createDataMetadata(DataSource.MOCK, false, false),
      };
      
      const quality = calculateDataQuality(stockData);
      expect(quality).toBe(DataQuality.LOW);
    });

    it('应该为缺失元信息的数据返回低质量', () => {
      const stockData = {
        code: '000001.SZ',
        name: '平安银行',
        price: 10.5,
        change: 0.2,
        changePercent: 1.94,
        volume: 50000000,
      };
      
      const quality = calculateDataQuality(stockData);
      expect(quality).toBe(DataQuality.LOW);
    });
  });

  describe('validateStockData', () => {
    it('应该验证有效的 A 股数据', () => {
      const stockData: StockData = {
        code: '000001.SZ',
        name: '平安银行',
        price: 10.5,
        change: 0.2,
        changePercent: 1.94,
        volume: 50000000,
      };
      
      const result = validateStockData(stockData, 'cn');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('应该检测价格为零的无效数据', () => {
      const stockData: StockData = {
        code: '000001.SZ',
        name: '平安银行',
        price: 0,
        change: 0,
        changePercent: 0,
        volume: 50000000,
      };
      
      const result = validateStockData(stockData, 'cn');
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(e => e.includes('价格'))).toBe(true);
    });

    it('应该检测负价格的无效数据', () => {
      const stockData: StockData = {
        code: '000001.SZ',
        name: '平安银行',
        price: -10,
        change: 0,
        changePercent: 0,
        volume: 50000000,
      };
      
      const result = validateStockData(stockData, 'cn');
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('价格'))).toBe(true);
    });

    it('应该警告 A 股涨跌幅超过 10%', () => {
      const stockData: StockData = {
        code: '000001.SZ',
        name: '平安银行',
        price: 10.5,
        change: 1.2,
        changePercent: 12.9,
        volume: 50000000,
      };
      
      // 使用 'A股' 或 'A' 作为 market 参数，以匹配 getMaxChangePercent 的逻辑
      const result = validateStockData(stockData, 'A股');
      // 超过 10% 应该有警告
      expect(result.warnings.some(w => w.includes('涨跌幅'))).toBe(true);
    });

    it('应该验证有效的美股数据', () => {
      const stockData: StockData = {
        code: 'AAPL',
        name: 'Apple Inc.',
        price: 150.0,
        change: 5.0,
        changePercent: 3.45,
        volume: 80000000,
      };
      
      const result = validateStockData(stockData, 'us');
      expect(result.isValid).toBe(true);
    });

    it('应该警告成交量为零', () => {
      const stockData: StockData = {
        code: '000001.SZ',
        name: '平安银行',
        price: 10.5,
        change: 0.2,
        changePercent: 1.94,
        volume: 0,
      };
      
      const result = validateStockData(stockData, 'cn');
      expect(result.warnings.some(w => w.includes('成交量'))).toBe(true);
    });

    it('应该检测模拟数据并返回低质量', () => {
      const metadata = createDataMetadata(DataSource.MOCK, false, false);
      const stockData: StockData = {
        code: '000001.SZ',
        name: '平安银行',
        price: 10.5,
        change: 0.2,
        changePercent: 1.94,
        volume: 50000000,
        metadata,
      };
      
      // validateStockData 不检测模拟数据，但 calculateDataQuality 会返回低质量
      const result = validateStockData(stockData, 'cn');
      expect(result.isValid).toBe(true); // 数据本身是有效的
      
      // 模拟数据的质量应该为低
      const quality = calculateDataQuality(stockData);
      expect(quality).toBe(DataQuality.LOW);
    });
  });
});

describe('DataSource 枚举', () => {
  it('应该包含所有预期的数据源', () => {
    expect(DataSource.XUNTOU).toBeDefined();
    expect(DataSource.YAHOO).toBeDefined();
    expect(DataSource.MOCK).toBeDefined();
    expect(DataSource.UNKNOWN).toBeDefined();
  });
});

describe('DataQuality 枚举', () => {
  it('应该包含所有预期的质量等级', () => {
    expect(DataQuality.HIGH).toBeDefined();
    expect(DataQuality.MEDIUM).toBeDefined();
    expect(DataQuality.LOW).toBeDefined();
  });
});
