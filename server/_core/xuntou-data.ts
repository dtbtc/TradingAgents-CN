/**
 * 讯投研数据获取模块
 * 基于讯投研 API 获取实时行情数据
 * 文档: https://dict.thinktrader.net/
 */

export interface XuntouQuoteData {
  code: string;
  name: string;
  price: number;
  bid: number;
  ask: number;
  volume: number;
  amount: number;
  time: string;
  date: string;
  high: number;
  low: number;
  open: number;
  preClose: number;
  changePercent: number;
  change: number;
}

export interface XuntouStockInfo {
  code: string;
  name: string;
  market: string;
  exchange: string;
  listDate: string;
  industry: string;
}

/**
 * 讯投研 API 客户端
 */
export class XuntouClient {
  private apiKey: string;
  private baseUrl: string = 'https://api.thinktrader.net';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /**
   * 获取实时行情数据
   */
  async getQuote(stockCode: string): Promise<XuntouQuoteData | null> {
    try {
      // 标准化股票代码
      const normalizedCode = this.normalizeCode(stockCode);

      // 调用讯投研 API
      const response = await fetch(`${this.baseUrl}/quote/${normalizedCode}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        console.error(`获取 ${stockCode} 行情数据失败: ${response.status}`);
        return null;
      }

      const data = await response.json();

      // 解析响应数据
      if (data.code === 0 && data.data) {
        return this.parseQuoteData(data.data);
      }

      return null;
    } catch (error) {
      console.error(`获取讯投研行情数据失败 (${stockCode}):`, error);
      return null;
    }
  }

  /**
   * 获取股票基本信息
   */
  async getStockInfo(stockCode: string): Promise<XuntouStockInfo | null> {
    try {
      const normalizedCode = this.normalizeCode(stockCode);

      const response = await fetch(`${this.baseUrl}/stock/${normalizedCode}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        console.error(`获取 ${stockCode} 基本信息失败: ${response.status}`);
        return null;
      }

      const data = await response.json();

      if (data.code === 0 && data.data) {
        return this.parseStockInfo(data.data);
      }

      return null;
    } catch (error) {
      console.error(`获取讯投研股票信息失败 (${stockCode}):`, error);
      return null;
    }
  }

  /**
   * 获取历史 K 线数据
   */
  async getKlineData(
    stockCode: string,
    period: 'day' | 'week' | 'month' = 'day',
    count: number = 100
  ): Promise<any[] | null> {
    try {
      const normalizedCode = this.normalizeCode(stockCode);

      const response = await fetch(
        `${this.baseUrl}/kline/${normalizedCode}?period=${period}&count=${count}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        console.error(`获取 ${stockCode} K线数据失败: ${response.status}`);
        return null;
      }

      const data = await response.json();

      if (data.code === 0 && Array.isArray(data.data)) {
        return data.data;
      }

      return null;
    } catch (error) {
      console.error(`获取讯投研 K线数据失败 (${stockCode}):`, error);
      return null;
    }
  }

  /**
   * 获取市场行情概览
   */
  async getMarketOverview(market: 'cn' | 'hk' | 'us'): Promise<any | null> {
    try {
      const marketCode = this.getMarketCode(market);

      const response = await fetch(`${this.baseUrl}/market/${marketCode}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        console.error(`获取 ${market} 市场概览失败: ${response.status}`);
        return null;
      }

      const data = await response.json();

      if (data.code === 0 && data.data) {
        return data.data;
      }

      return null;
    } catch (error) {
      console.error(`获取讯投研市场概览失败 (${market}):`, error);
      return null;
    }
  }

  /**
   * 标准化股票代码
   */
  private normalizeCode(code: string): string {
    // 移除所有非字母数字字符
    const cleaned = code.toUpperCase().replace(/[^A-Z0-9]/g, '');

    // 处理中国股票代码
    if (cleaned.startsWith('SZ') || cleaned.startsWith('SH')) {
      return cleaned;
    }

    // 自动添加市场前缀
    if (cleaned.startsWith('6')) {
      return `SH${cleaned}`;
    } else if (cleaned.startsWith('0') || cleaned.startsWith('3')) {
      return `SZ${cleaned}`;
    }

    // 港股和美股直接返回
    return cleaned;
  }

  /**
   * 获取市场代码
   */
  private getMarketCode(market: 'cn' | 'hk' | 'us'): string {
    const marketMap: Record<string, string> = {
      cn: 'CN',
      hk: 'HK',
      us: 'US',
    };
    return marketMap[market] || 'CN';
  }

  /**
   * 解析行情数据
   */
  private parseQuoteData(data: any): XuntouQuoteData {
    return {
      code: data.code || '',
      name: data.name || '',
      price: parseFloat(data.price) || 0,
      bid: parseFloat(data.bid) || 0,
      ask: parseFloat(data.ask) || 0,
      volume: parseInt(data.volume) || 0,
      amount: parseFloat(data.amount) || 0,
      time: data.time || new Date().toISOString(),
      date: data.date || new Date().toISOString().split('T')[0],
      high: parseFloat(data.high) || 0,
      low: parseFloat(data.low) || 0,
      open: parseFloat(data.open) || 0,
      preClose: parseFloat(data.preClose) || 0,
      changePercent: parseFloat(data.changePercent) || 0,
      change: parseFloat(data.change) || 0,
    };
  }

  /**
   * 解析股票信息
   */
  private parseStockInfo(data: any): XuntouStockInfo {
    return {
      code: data.code || '',
      name: data.name || '',
      market: data.market || '',
      exchange: data.exchange || '',
      listDate: data.listDate || '',
      industry: data.industry || '',
    };
  }
}

/**
 * 获取讯投研行情数据
 */
export async function getXuntouQuote(apiKey: string, stockCode: string): Promise<XuntouQuoteData | null> {
  const client = new XuntouClient(apiKey);
  return client.getQuote(stockCode);
}

/**
 * 获取讯投研股票信息
 */
export async function getXuntouStockInfo(apiKey: string, stockCode: string): Promise<XuntouStockInfo | null> {
  const client = new XuntouClient(apiKey);
  return client.getStockInfo(stockCode);
}

/**
 * 获取讯投研 K线数据
 */
export async function getXuntouKlineData(
  apiKey: string,
  stockCode: string,
  period: 'day' | 'week' | 'month' = 'day',
  count: number = 100
): Promise<any[] | null> {
  const client = new XuntouClient(apiKey);
  return client.getKlineData(stockCode, period, count);
}
