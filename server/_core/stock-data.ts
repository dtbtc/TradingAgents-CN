import { getAPIConfig } from '../db-api-config';

export interface StockInfo {
  code: string;
  name: string;
  currentPrice: number;
  priceChange: number;
  priceChangePercent: number;
  volume: number;
  marketCap?: number;
  peRatio?: number;
  pbRatio?: number;
  timestamp: Date;
}

export interface StockNews {
  title: string;
  source: string;
  publishedAt: Date;
  url?: string;
}

/**
 * 从 Tushare 获取 A 股数据
 */
export async function getStockInfoFromTushare(
  stockCode: string,
  userId: number
): Promise<StockInfo | null> {
  try {
    const config = await getAPIConfig(userId);
    if (!config?.tushareToken) {
      console.warn('Tushare Token 未配置');
      return null;
    }

    // 规范化股票代码
    const normalizedCode = normalizeStockCode(stockCode, 'cn');

    // 调用 Tushare API 获取实时行情
    const response = await fetch('http://api.tushare.pro', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        api_name: 'daily',
        token: config.tushareToken,
        params: {
          ts_code: normalizedCode,
          start_date: getDateString(new Date(Date.now() - 1000 * 60 * 60 * 24)), // 最近一天
          end_date: getDateString(new Date()),
        },
        fields: 'ts_code,trade_date,close,vol,amount',
      }),
    });

    const data = await response.json();

    if (data.code !== 0 || !data.data || data.data.length === 0) {
      console.warn(`无法获取 ${stockCode} 的数据:`, data.msg);
      return null;
    }

    const latestData = data.data[0];
    const previousData = data.data[1];

    const currentPrice = parseFloat(latestData.close);
    const previousPrice = previousData ? parseFloat(previousData.close) : currentPrice;
    const priceChange = currentPrice - previousPrice;
    const priceChangePercent = previousPrice > 0 ? (priceChange / previousPrice) * 100 : 0;

    return {
      code: stockCode,
      name: normalizedCode, // Tushare 不返回名称，使用代码代替
      currentPrice,
      priceChange,
      priceChangePercent,
      volume: parseInt(latestData.vol) || 0,
      timestamp: new Date(),
    };
  } catch (error) {
    console.error('从 Tushare 获取数据失败:', error);
    return null;
  }
}

/**
 * 从 BaoStock 获取港股/美股数据
 */
export async function getStockInfoFromBaoStock(
  stockCode: string,
  market: 'hk' | 'us'
): Promise<StockInfo | null> {
  try {
    // 规范化股票代码
    const normalizedCode = normalizeStockCode(stockCode, market);

    // 调用 BaoStock API
    const response = await fetch(
      `http://api.baostock.com/baostock/api/getHistoryFinanceData?code=${normalizedCode}&pageNum=1&pageSize=1`,
      {
        method: 'GET',
      }
    );

    const data = await response.json();

    if (data.errorCode !== '0' || !data.data || data.data.length === 0) {
      console.warn(`无法获取 ${stockCode} 的数据`);
      return null;
    }

    const latestData = data.data[0];

    return {
      code: stockCode,
      name: normalizedCode,
      currentPrice: parseFloat(latestData.closePrice),
      priceChange: parseFloat(latestData.priceChange),
      priceChangePercent: parseFloat(latestData.changePer),
      volume: parseInt(latestData.volume) || 0,
      peRatio: parseFloat(latestData.pe),
      pbRatio: parseFloat(latestData.pb),
      timestamp: new Date(),
    };
  } catch (error) {
    console.error('从 BaoStock 获取数据失败:', error);
    return null;
  }
}

/**
 * 从 YFinance 获取美股数据
 */
export async function getStockInfoFromYFinance(stockCode: string): Promise<StockInfo | null> {
  try {
    // 使用公开的 YFinance API
    const response = await fetch(
      `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${stockCode}?modules=price,summaryDetail`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0',
        },
      }
    );

    if (!response.ok) {
      console.warn(`无法获取 ${stockCode} 的数据`);
      return null;
    }

    const data = await response.json();
    const price = data.quoteSummary?.result?.[0]?.price;

    if (!price) {
      return null;
    }

    const currentPrice = price.regularMarketPrice?.raw || 0;
    const priceChange = price.regularMarketChange?.raw || 0;
    const priceChangePercent = price.regularMarketChangePercent?.raw || 0;

    return {
      code: stockCode,
      name: price.longName || stockCode,
      currentPrice,
      priceChange,
      priceChangePercent,
      volume: price.regularMarketVolume?.raw || 0,
      marketCap: price.marketCap?.raw,
      peRatio: data.quoteSummary?.result?.[0]?.summaryDetail?.trailingPE?.raw,
      pbRatio: data.quoteSummary?.result?.[0]?.summaryDetail?.priceToBook?.raw,
      timestamp: new Date(),
    };
  } catch (error) {
    console.error('从 YFinance 获取数据失败:', error);
    return null;
  }
}

/**
 * 获取股票信息（自动选择数据源）
 */
export async function getStockInfo(
  stockCode: string,
  market: 'cn' | 'hk' | 'us',
  userId?: number
): Promise<StockInfo | null> {
  try {
    switch (market) {
      case 'cn':
        if (userId) {
          return await getStockInfoFromTushare(stockCode, userId);
        }
        break;
      case 'hk':
        return await getStockInfoFromBaoStock(stockCode, 'hk');
      case 'us':
        // 优先尝试 YFinance
        const yfData = await getStockInfoFromYFinance(stockCode);
        if (yfData) return yfData;
        return await getStockInfoFromBaoStock(stockCode, 'us');
    }

    return null;
  } catch (error) {
    console.error('获取股票信息失败:', error);
    return null;
  }
}

/**
 * 获取股票新闻（模拟数据）
 * 实际应用中应该集成真实的新闻 API
 */
export async function getStockNews(
  stockCode: string,
  market: 'cn' | 'hk' | 'us',
  limit: number = 5
): Promise<StockNews[]> {
  // 这里返回模拟新闻，实际应该集成真实的新闻源
  // 可以集成的新闻源：
  // - 东财数据
  // - 新浪财经
  // - 网易财经
  // - Bloomberg API（美股）
  // - Yahoo Finance（美股）

  return [
    {
      title: `${stockCode} 公司发布最新财报`,
      source: '财经新闻',
      publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    },
    {
      title: `${stockCode} 相关产业政策更新`,
      source: '政策资讯',
      publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
    },
    {
      title: `${stockCode} 行业分析报告`,
      source: '研究报告',
      publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 72),
    },
  ].slice(0, limit);
}

/**
 * 规范化股票代码
 */
function normalizeStockCode(code: string, market: 'cn' | 'hk' | 'us'): string {
  code = code.toUpperCase().trim();

  switch (market) {
    case 'cn':
      // A 股代码格式：XXXXXX.SZ 或 XXXXXX.SH
      if (!code.includes('.')) {
        // 如果没有市场后缀，默认添加 .SZ
        code = `${code}.SZ`;
      }
      break;
    case 'hk':
      // 港股代码格式：XXXX.HK
      if (!code.includes('.')) {
        code = `${code}.HK`;
      }
      break;
    case 'us':
      // 美股代码格式：XXXX
      code = code.replace(/\..+$/, '');
      break;
  }

  return code;
}

/**
 * 将日期转换为 YYYYMMDD 格式
 */
function getDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}
