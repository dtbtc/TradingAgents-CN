import { describe, it, expect } from 'vitest';

describe('DeepSeek API Key Validation', () => {
  it('should have DEFAULT_DEEPSEEK_KEY environment variable set', () => {
    const apiKey = process.env.DEFAULT_DEEPSEEK_KEY;
    expect(apiKey).toBeDefined();
    expect(apiKey).not.toBe('');
    expect(apiKey!.length).toBeGreaterThan(10);
  });

  it('should be able to call DeepSeek API with the default key', async () => {
    const apiKey = process.env.DEFAULT_DEEPSEEK_KEY;
    if (!apiKey) {
      throw new Error('DEFAULT_DEEPSEEK_KEY is not set');
    }

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'user', content: 'Say "Hello" in one word.' }
        ],
        max_tokens: 10,
      }),
    });

    // 检查响应状态
    expect(response.ok).toBe(true);
    
    const data = await response.json();
    expect(data.choices).toBeDefined();
    expect(data.choices.length).toBeGreaterThan(0);
    expect(data.choices[0].message.content).toBeDefined();
    
    console.log('DeepSeek API response:', data.choices[0].message.content);
  }, 30000); // 30 秒超时
});
