import { getAPIConfig } from '../db-api-config';
import { callDataApi } from './dataApi';
import { 
  DataSource, 
  DataQuality, 
  DataMetadata, 
  createDataMetadata,
  calculateDataQuality
} from './agents/types';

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
  high52w?: number;
  low52w?: number;
  timestamp: Date;
  // 新增：数据元信息
  metadata?: DataMetadata;
}

export interface StockNews {
  title: string;
  source: string;
  publishedAt: Date;
  url?: string;
}

/**
 * 检查市场是否开盘
 */
function isMarketOpen(market: 'cn' | 'hk' | 'us'): boolean {
  const now = new Date();
  const hour = now.getUTCHours();
  const minute = now.getUTCMinutes();
  const day = now.getUTCDay();
  
  // 周末不开盘
  if (day === 0 || day === 6) {
    return false;
  }
  
  // 转换为当地时间（简化处理）
  switch (market) {
    case 'cn':
      // A股：北京时间 9:30-11:30, 13:00-15:00 (UTC+8)
      const cnHour = (hour + 8) % 24;
      const cnMinute = minute;
      const cnTime = cnHour * 60 + cnMinute;
      return (cnTime >= 570 && cnTime <= 690) || (cnTime >= 780 && cnTime <= 900);
    case 'hk':
      // 港股：香港时间 9:30-12:00, 13:00-16:00 (UTC+8)
      const hkHour = (hour + 8) % 24;
      const hkMinute = minute;
      const hkTime = hkHour * 60 + hkMinute;
      return (hkTime >= 570 && hkTime <= 720) || (hkTime >= 780 && hkTime <= 960);
    case 'us':
      // 美股：纽约时间 9:30-16:00 (UTC-5 或 UTC-4 夏令时)
      // 简化处理，使用 UTC-5
      const usHour = (hour - 5 + 24) % 24;
      const usMinute = minute;
      const usTime = usHour * 60 + usMinute;
      return usTime >= 570 && usTime <= 960;
    default:
      return false;
  }
}

/**
 * 从讯投研获取股票数据
 */
export async function getStockInfoFromXuntou(
  stockCode: string,
  market: 'cn' | 'hk' | 'us',
  xuntouKey: string
): Promise<StockInfo | null> {
  try {
    console.log(`[讯投研] 获取 ${stockCode} 数据...`);
    
    // 转换股票代码为讯投研格式
    let symbol = stockCode.toUpperCase();
    
    // 对于 A 股，需要转换格式
    if (market === 'cn') {
      // 000001.SZ -> SZ000001
      if (symbol.includes('.SZ')) {
        symbol = 'SZ' + symbol.replace('.SZ', '');
      } else if (symbol.includes('.SH')) {
        symbol = 'SH' + symbol.replace('.SH', '');
      } else if (symbol.startsWith('6')) {
        symbol = 'SH' + symbol;
      } else if (symbol.startsWith('0') || symbol.startsWith('3')) {
        symbol = 'SZ' + symbol;
      }
    }

    // 调用讯投研 API
    // 讯投研 API 文档: https://dict.thinktrader.net/
    const response = await fetch(
      `https://api.xuntou.net/data/stock/realtime?token=${xuntouKey}&code=${symbol}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      console.warn(`[讯投研] API 请求失败: ${response.status}`);
      return null;
    }

    const data = await response.json();
    console.log(`[讯投研] 响应:`, JSON.stringify(data).substring(0, 200));

    if (data.code === 0 && data.data) {
      const stockData = data.data;
      const marketOpen = isMarketOpen(market);
      
      // 创建元信息
      const metadata = createDataMetadata(DataSource.XUNTOU, true, marketOpen);
      metadata.warnings = [];
      metadata.missingFields = [];
      
      // 检查缺失字段
      if (!stockData.pe) metadata.missingFields.push('市盈率');
      if (!stockData.pb) metadata.missingFields.push('市净率');
      if (!stockData.total_mv) metadata.missingFields.push('总市值');
      
      // 计算质量
      metadata.quality = calculateDataQuality({ 
        code: stockCode, 
        name: stockData.name || stockCode,
        price: parseFloat(stockData.price) || 0,
        change: parseFloat(stockData.change) || 0,
        changePercent: parseFloat(stockData.pct_chg) || 0,
        volume: parseInt(stockData.volume) || 0,
        metadata 
      });
      
      return {
        code: stockCode,
        name: stockData.name || stockCode,
        currentPrice: parseFloat(stockData.price) || parseFloat(stockData.close) || 0,
        priceChange: parseFloat(stockData.change) || 0,
        priceChangePercent: parseFloat(stockData.pct_chg) || parseFloat(stockData.changePercent) || 0,
        volume: parseInt(stockData.volume) || parseInt(stockData.vol) || 0,
        marketCap: parseFloat(stockData.total_mv) || parseFloat(stockData.marketCap) || undefined,
        peRatio: parseFloat(stockData.pe) || undefined,
        pbRatio: parseFloat(stockData.pb) || undefined,
        timestamp: new Date(),
        metadata,
      };
    }

    return null;
  } catch (error) {
    console.error('[讯投研] 获取数据失败:', error);
    return null;
  }
}

/**
 * 使用内置 YahooFinance API 获取股票数据
 */
export async function getStockInfoFromYahooAPI(
  stockCode: string,
  market: 'cn' | 'hk' | 'us'
): Promise<StockInfo | null> {
  try {
    console.log(`[YahooFinance] 获取 ${stockCode} 数据...`);
    
    // 转换股票代码为 Yahoo Finance 格式
    let symbol = stockCode.toUpperCase();
    
    if (market === 'cn') {
      // A 股：000001.SZ -> 000001.SZ
      if (!symbol.includes('.')) {
        if (symbol.startsWith('6')) {
          symbol = `${symbol}.SS`; // 上海
        } else {
          symbol = `${symbol}.SZ`; // 深圳
        }
      } else {
        // 转换 .SH 为 .SS
        symbol = symbol.replace('.SH', '.SS');
      }
    } else if (market === 'hk') {
      // 港股：00700 -> 0700.HK
      if (!symbol.includes('.')) {
        symbol = `${symbol}.HK`;
      }
    }
    // 美股不需要后缀

    const result = await callDataApi('YahooFinance/get_stock_chart', {
      query: {
        symbol: symbol,
        region: market === 'cn' ? 'CN' : market === 'hk' ? 'HK' : 'US',
        interval: '1d',
        range: '5d',
        includeAdjustedClose: 'true', // API 要求字符串类型
      },
    }) as any;

    console.log(`[YahooFinance] 响应:`, JSON.stringify(result).substring(0, 300));

    if (result?.chart?.result?.[0]) {
      const data = result.chart.result[0];
      const meta = data.meta;
      const quotes = data.indicators?.quote?.[0];
      
      const currentPrice = meta.regularMarketPrice || 0;
      const previousClose = meta.chartPreviousClose || meta.previousClose || currentPrice;
      const priceChange = currentPrice - previousClose;
      const priceChangePercent = previousClose > 0 ? (priceChange / previousClose) * 100 : 0;

      const marketOpen = isMarketOpen(market);
      
      // 创建元信息
      const metadata = createDataMetadata(DataSource.YAHOO, false, marketOpen);
      metadata.warnings = [];
      metadata.missingFields = [];
      
      // Yahoo Finance 数据通常有 15 分钟延迟
      metadata.warnings.push('Yahoo Finance 数据可能有 15 分钟延迟');
      metadata.isRealtime = false;
      
      // 检查缺失字段
      metadata.missingFields.push('市盈率'); // YahooFinance chart API 不返回 PE
      metadata.missingFields.push('市净率');
      if (!meta.fiftyTwoWeekHigh) metadata.missingFields.push('52周最高');
      if (!meta.fiftyTwoWeekLow) metadata.missingFields.push('52周最低');
      
      // 计算质量
      metadata.quality = calculateDataQuality({ 
        code: stockCode, 
        name: meta.longName || meta.shortName || stockCode,
        price: currentPrice,
        change: priceChange,
        changePercent: priceChangePercent,
        volume: meta.regularMarketVolume || 0,
        metadata 
      });

      return {
        code: stockCode,
        name: meta.longName || meta.shortName || stockCode,
        currentPrice,
        priceChange,
        priceChangePercent,
        volume: meta.regularMarketVolume || 0,
        marketCap: meta.marketCap || undefined,
        peRatio: undefined, // YahooFinance chart API 不返回 PE
        pbRatio: undefined,
        high52w: meta.fiftyTwoWeekHigh || undefined,
        low52w: meta.fiftyTwoWeekLow || undefined,
        timestamp: new Date(),
        metadata,
      };
    }

    return null;
  } catch (error) {
    console.error('[YahooFinance] 获取数据失败:', error);
    return null;
  }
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
      console.warn('[Tushare] Token 未配置');
      return null;
    }

    console.log(`[Tushare] 获取 ${stockCode} 数据...`);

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
          start_date: getDateString(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)), // 最近7天
          end_date: getDateString(new Date()),
        },
        fields: 'ts_code,trade_date,open,high,low,close,vol,amount,pct_chg,change',
      }),
    });

    const data = await response.json();
    console.log(`[Tushare] 响应:`, JSON.stringify(data).substring(0, 200));

    if (data.code !== 0 || !data.data?.items || data.data.items.length === 0) {
      console.warn(`[Tushare] 无法获取 ${stockCode} 的数据:`, data.msg);
      return null;
    }

    const latestData = data.data.items[0];
    const fields = data.data.fields;
    
    // 创建字段映射
    const fieldMap: Record<string, number> = {};
    fields.forEach((field: string, index: number) => {
      fieldMap[field] = index;
    });

    const currentPrice = parseFloat(latestData[fieldMap['close']]) || 0;
    const priceChange = parseFloat(latestData[fieldMap['change']]) || 0;
    const priceChangePercent = parseFloat(latestData[fieldMap['pct_chg']]) || 0;

    const marketOpen = isMarketOpen('cn');
    
    // 创建元信息 - Tushare 是日级别数据，不是实时的
    const metadata = createDataMetadata(DataSource.UNKNOWN, false, marketOpen);
    metadata.source = DataSource.UNKNOWN; // Tushare 暂时标记为 UNKNOWN
    metadata.warnings = ['Tushare 提供的是日级别数据，非实时行情'];
    metadata.missingFields = ['市盈率', '市净率', '总市值'];
    metadata.quality = DataQuality.MEDIUM;

    return {
      code: stockCode,
      name: normalizedCode,
      currentPrice,
      priceChange,
      priceChangePercent,
      volume: parseInt(latestData[fieldMap['vol']]) || 0,
      timestamp: new Date(),
      metadata,
    };
  } catch (error) {
    console.error('[Tushare] 获取数据失败:', error);
    return null;
  }
}

/**
 * 获取股票信息（优先使用讯投研，然后是 YahooFinance，最后是 Tushare）
 */
export async function getStockInfo(
  stockCode: string,
  market: 'cn' | 'hk' | 'us',
  userId?: number
): Promise<StockInfo | null> {
  try {
    console.log(`[股票数据] 开始获取 ${stockCode} (${market}) 的数据...`);
    
    // 1. 优先尝试讯投研
    if (userId) {
      const config = await getAPIConfig(userId);
      if (config?.xuntouKey) {
        console.log(`[股票数据] 尝试讯投研数据源...`);
        const xuntouData = await getStockInfoFromXuntou(stockCode, market, config.xuntouKey);
        if (xuntouData) {
          console.log(`[股票数据] 讯投研数据获取成功`);
          return xuntouData;
        }
      }
    }

    // 2. 尝试 YahooFinance API
    console.log(`[股票数据] 尝试 YahooFinance 数据源...`);
    const yahooData = await getStockInfoFromYahooAPI(stockCode, market);
    if (yahooData) {
      console.log(`[股票数据] YahooFinance 数据获取成功`);
      return yahooData;
    }

    // 3. 对于 A 股，尝试 Tushare
    if (market === 'cn' && userId) {
      console.log(`[股票数据] 尝试 Tushare 数据源...`);
      const tushareData = await getStockInfoFromTushare(stockCode, userId);
      if (tushareData) {
        console.log(`[股票数据] Tushare 数据获取成功`);
        return tushareData;
      }
    }

    // 4. 所有数据源都失败，返回模拟数据
    console.log(`[股票数据] 所有数据源失败，使用模拟数据`);
    return getMockStockInfo(stockCode, market);
  } catch (error) {
    console.error('[股票数据] 获取失败:', error);
    return getMockStockInfo(stockCode, market);
  }
}

/**
 * 获取模拟股票数据
 */
function getMockStockInfo(stockCode: string, market: 'cn' | 'hk' | 'us'): StockInfo {
  // 根据股票代码生成相对稳定的模拟数据
  const hash = stockCode.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const basePrice = (hash % 100) + 10;
  const priceChange = ((hash % 10) - 5) * 0.5;
  const priceChangePercent = (priceChange / basePrice) * 100;
  
  const stockNames: Record<string, string> = {
    '000001.SZ': '平安银行',
    '600519.SH': '贵州茅台',
    '000858.SZ': '五粮液',
    '601318.SH': '中国平安',
    '000333.SZ': '美的集团',
    'AAPL': '苹果公司',
    'GOOGL': '谷歌',
    'MSFT': '微软',
    'TSLA': '特斯拉',
    '00700.HK': '腾讯控股',
    '09988.HK': '阿里巴巴',
  };
  
  // 创建模拟数据的元信息
  const metadata = createDataMetadata(DataSource.MOCK, false, false);
  metadata.warnings = [
    '⚠️ 当前使用模拟数据，非真实市场数据',
    '⚠️ 所有数据源均不可用，分析结果仅供参考',
    '⚠️ 请配置有效的数据源 API 以获取真实数据'
  ];
  metadata.missingFields = ['实时价格', '真实成交量', '财务数据'];
  metadata.quality = DataQuality.LOW;
  
  return {
    code: stockCode,
    name: stockNames[stockCode.toUpperCase()] || `${stockCode}`,
    currentPrice: parseFloat(basePrice.toFixed(2)),
    priceChange: parseFloat(priceChange.toFixed(2)),
    priceChangePercent: parseFloat(priceChangePercent.toFixed(2)),
    volume: (hash * 10000) % 100000000,
    marketCap: (hash * 1000000000) % 1000000000000,
    peRatio: parseFloat(((hash % 30) + 10).toFixed(2)),
    pbRatio: parseFloat(((hash % 5) + 1).toFixed(2)),
    timestamp: new Date(),
    metadata,
  };
}

/**
 * 获取股票新闻
 * 注意：当前返回模拟新闻，实际应用中应集成真实新闻 API
 */
export async function getStockNews(
  stockCode: string,
  market: 'cn' | 'hk' | 'us',
  limit: number = 5
): Promise<StockNews[]> {
  // 返回模拟新闻，并标记为模拟数据
  const stockNames: Record<string, string> = {
    '000001.SZ': '平安银行',
    '600519.SH': '贵州茅台',
    'AAPL': '苹果',
    'GOOGL': '谷歌',
    '00700.HK': '腾讯',
  };
  
  const name = stockNames[stockCode.toUpperCase()] || stockCode;

  // 注意：这些是模拟新闻，实际应用中应该调用真实的新闻 API
  console.warn('[股票新闻] 当前返回模拟新闻数据，非实时新闻');
  
  return [
    {
      title: `[模拟] ${name}发布最新季度财报，业绩超预期`,
      source: '模拟新闻',
      publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    },
    {
      title: `[模拟] ${name}所在行业政策利好，市场看涨`,
      source: '模拟新闻',
      publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
    },
    {
      title: `[模拟] 机构分析师上调${name}目标价`,
      source: '模拟新闻',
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
        if (code.startsWith('6')) {
          code = `${code}.SH`;
        } else {
          code = `${code}.SZ`;
        }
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

/**
 * 格式化数据来源名称
 */
export function formatDataSourceName(source: DataSource): string {
  switch (source) {
    case DataSource.XUNTOU:
      return '讯投研';
    case DataSource.YAHOO:
      return 'Yahoo Finance';
    case DataSource.MOCK:
      return '模拟数据';
    default:
      return '未知来源';
  }
}

/**
 * 格式化数据质量等级
 */
export function formatDataQuality(quality: DataQuality): string {
  switch (quality) {
    case DataQuality.HIGH:
      return '高';
    case DataQuality.MEDIUM:
      return '中';
    case DataQuality.LOW:
      return '低';
    default:
      return '未知';
  }
}
