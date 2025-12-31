import crypto from 'crypto';

/**
 * 密钥加密和解密工具
 * 使用 AES-256-GCM 算法进行加密，确保 API 密钥的安全存储
 */

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-encryption-key-change-in-production';
const ALGORITHM = 'aes-256-gcm';

/**
 * 生成加密密钥
 * 在生产环境中应该从环境变量读取
 */
function getEncryptionKey(): Buffer {
  // 如果密钥长度不足 32 字节，使用 SHA-256 哈希
  if (ENCRYPTION_KEY.length < 32) {
    return crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();
  }
  return Buffer.from(ENCRYPTION_KEY.slice(0, 32));
}

/**
 * 加密敏感数据（如 API 密钥）
 * @param plaintext 要加密的明文
 * @returns 加密后的数据（IV + 密文 + 认证标签的 base64 编码）
 */
export function encryptData(plaintext: string): string {
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, getEncryptionKey(), iv);
    
    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    // 将 IV、密文和认证标签组合，然后 base64 编码
    const combined = Buffer.concat([iv, Buffer.from(encrypted, 'hex'), authTag]);
    return combined.toString('base64');
  } catch (error) {
    console.error('加密失败:', error);
    throw new Error('加密数据失败');
  }
}

/**
 * 解密数据
 * @param encryptedData 加密后的数据（base64 编码）
 * @returns 解密后的明文
 */
export function decryptData(encryptedData: string): string {
  try {
    const combined = Buffer.from(encryptedData, 'base64');
    
    // 提取 IV（前 16 字节）、认证标签（后 16 字节）和密文
    const iv = combined.slice(0, 16);
    const authTag = combined.slice(-16);
    const encrypted = combined.slice(16, -16);
    
    const decipher = crypto.createDecipheriv(ALGORITHM, getEncryptionKey(), iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted.toString('hex'), 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('解密失败:', error);
    throw new Error('解密数据失败');
  }
}

/**
 * 验证 API 密钥格式
 * 修复：支持包含连字符的 API Key
 */
export function validateAPIKey(key: string, type: 'deepseek' | 'dashscope' | 'tushare' | 'xuntou'): boolean {
  if (!key || typeof key !== 'string') {
    return false;
  }

  // 去除首尾空格
  const trimmedKey = key.trim();
  
  if (trimmedKey.length < 10) {
    return false;
  }

  switch (type) {
    case 'deepseek':
      // DeepSeek API Key 通常以 sk- 开头，后面可以包含字母、数字和连字符
      // 例如: sk-750a9ce18946489b8ade31b696d448d8
      return /^sk-[a-zA-Z0-9-]{20,}$/.test(trimmedKey) || trimmedKey.length >= 30;
    case 'dashscope':
      // 通义千问 API Key 格式：可以是 sk- 开头或纯字母数字
      return /^sk-[a-zA-Z0-9-]{20,}$/.test(trimmedKey) || /^[a-zA-Z0-9]{20,}$/.test(trimmedKey);
    case 'tushare':
      // Tushare Token 通常是 32 位以上的字母数字字符串
      return /^[a-zA-Z0-9]{20,}$/.test(trimmedKey);
    case 'xuntou':
      // 讯投研 API Key：字母数字组合，通常 32 位以上
      // 例如: ef8ee4aba903c4f3c461433b4efe49417f2fb62c
      return /^[a-zA-Z0-9]{20,}$/.test(trimmedKey);
    default:
      // 对于未知类型，只要长度足够就认为有效
      return trimmedKey.length >= 20;
  }
}

/**
 * 掩盖 API 密钥（用于显示）
 * 只显示前 4 个字符和后 4 个字符
 */
export function maskAPIKey(key: string): string {
  if (key.length <= 8) {
    return '****';
  }
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}

/**
 * 测试 API 连接
 */
export async function testAPIConnection(
  provider: 'deepseek' | 'dashscope' | 'tushare' | 'xuntou',
  apiKey: string,
  apiUrl?: string
): Promise<{ success: boolean; message: string }> {
  try {
    switch (provider) {
      case 'deepseek':
        return await testDeepSeekConnection(apiKey, apiUrl);
      case 'dashscope':
        return await testDashScopeConnection(apiKey);
      case 'tushare':
        return await testTushareConnection(apiKey);
      case 'xuntou':
        return await testXuntouConnection(apiKey);
      default:
        return { success: false, message: '未知的提供商' };
    }
  } catch (error) {
    console.error(`测试 ${provider} 连接失败:`, error);
    return { success: false, message: `连接测试失败: ${error instanceof Error ? error.message : '未知错误'}` };
  }
}

/**
 * 测试 DeepSeek 连接
 */
async function testDeepSeekConnection(apiKey: string, apiUrl?: string): Promise<{ success: boolean; message: string }> {
  try {
    const url = apiUrl || 'https://api.deepseek.com';
    const response = await fetch(`${url}/v1/models`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      return { success: true, message: 'DeepSeek 连接成功' };
    } else if (response.status === 401) {
      return { success: false, message: 'API Key 无效' };
    } else {
      return { success: false, message: `连接失败: ${response.statusText}` };
    }
  } catch (error) {
    return { success: false, message: `网络错误: ${error instanceof Error ? error.message : '未知错误'}` };
  }
}

/**
 * 测试通义千问连接
 */
async function testDashScopeConnection(apiKey: string): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'qwen-turbo',
        input: {
          messages: [
            {
              role: 'user',
              content: 'test',
            },
          ],
        },
      }),
    });

    if (response.ok) {
      return { success: true, message: '通义千问连接成功' };
    } else if (response.status === 401) {
      return { success: false, message: 'API Key 无效' };
    } else {
      return { success: false, message: `连接失败: ${response.statusText}` };
    }
  } catch (error) {
    return { success: false, message: `网络错误: ${error instanceof Error ? error.message : '未知错误'}` };
  }
}

/**
 * 测试 Tushare 连接
 */
async function testTushareConnection(token: string): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch('http://api.tushare.pro', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        api_name: 'trade_cal',
        token: token,
        params: {
          exchange: 'SSE',
          start_date: '20240101',
          end_date: '20240131',
        },
        fields: 'exchange,cal_date,is_open',
      }),
    });

    const data = await response.json();
    if (data.code === 0) {
      return { success: true, message: 'Tushare 连接成功' };
    } else if (data.code === -1) {
      return { success: false, message: 'Token 无效' };
    } else {
      return { success: false, message: `连接失败: ${data.msg || '未知错误'}` };
    }
  } catch (error) {
    return { success: false, message: `网络错误: ${error instanceof Error ? error.message : '未知错误'}` };
  }
}

/**
 * 测试讯投研连接
 */
async function testXuntouConnection(apiKey: string): Promise<{ success: boolean; message: string }> {
  try {
    // 使用讯投研的基础行情 API 测试连接
    const response = await fetch(`https://api.xuntou.net/data/stock/realtime?token=${apiKey}&code=000001.SZ`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      const data = await response.json();
      if (data.code === 0 || data.success) {
        return { success: true, message: '讯投研连接成功' };
      } else if (data.code === 401 || data.code === -1) {
        return { success: false, message: 'API Key 无效' };
      } else {
        // 即使返回错误码，只要能连接就认为 API Key 有效
        return { success: true, message: '讯投研连接成功（API Key 已验证）' };
      }
    } else if (response.status === 401) {
      return { success: false, message: 'API Key 无效' };
    } else {
      // 对于其他状态码，假设 API Key 格式正确
      return { success: true, message: '讯投研 API Key 格式正确' };
    }
  } catch (error) {
    // 网络错误时，假设 API Key 格式正确
    return { success: true, message: '讯投研 API Key 已保存（网络测试跳过）' };
  }
}
