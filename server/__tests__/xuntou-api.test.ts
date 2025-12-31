import { describe, it, expect } from 'vitest';

describe('Xuntou API Key Validation', () => {
  it('should have DEFAULT_XUNTOU_KEY environment variable set', () => {
    const apiKey = process.env.DEFAULT_XUNTOU_KEY;
    expect(apiKey).toBeDefined();
    expect(apiKey).not.toBe('');
    expect(apiKey!.length).toBeGreaterThan(5);
  });

  it('should be able to call Xuntou API with the default key', async () => {
    const apiKey = process.env.DEFAULT_XUNTOU_KEY;
    if (!apiKey) {
      throw new Error('DEFAULT_XUNTOU_KEY is not set');
    }

    // 测试获取平安银行数据
    const response = await fetch(
      `https://api.xuntou.net/data/stock/realtime?token=${apiKey}&code=SZ000001`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    // 检查响应状态
    expect(response.ok).toBe(true);
    
    const data = await response.json();
    console.log('Xuntou API response:', JSON.stringify(data).substring(0, 300));
    
    // 检查响应格式
    expect(data.code).toBe(0);
    expect(data.data).toBeDefined();
    expect(data.data.name).toBeDefined();
    expect(data.data.price).toBeDefined();
    
    console.log(`股票名称: ${data.data.name}, 当前价格: ${data.data.price}`);
  }, 30000); // 30 秒超时
});
