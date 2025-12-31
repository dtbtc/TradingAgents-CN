import { eq } from 'drizzle-orm';
import { getDb } from './db';
import { apiConfigs } from '../drizzle/schema';
import { encryptData, decryptData } from './_core/encryption';

export interface APIConfigData {
  deepseekKey?: string;
  deepseekUrl?: string;
  dashscopeKey?: string;
  tushareToken?: string;
  xuntouKey?: string;
  xuntouEnabled?: boolean;
  xuntouPriority?: number;
  akshareEnabled?: boolean;
  baostockEnabled?: boolean;
}

export interface APIConfigResponse {
  id?: number;
  userId: number;
  deepseekKey?: string;
  deepseekUrl?: string;
  dashscopeKey?: string;
  tushareToken?: string;
  xuntouKey?: string;
  xuntouEnabled: boolean;
  xuntouPriority: number;
  akshareEnabled: boolean;
  baostockEnabled: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * 获取用户的 API 配置
 */
export async function getAPIConfig(userId: number): Promise<APIConfigResponse | null> {
  try {
    const db = await getDb();
    if (!db) {
      console.warn('数据库不可用');
      return null;
    }

    const result = await db
      .select()
      .from(apiConfigs)
      .where(eq(apiConfigs.userId, userId))
      .limit(1);

    if (result.length === 0) {
      return null;
    }

    const config = result[0];

    // 解密敏感数据
    const decrypted: APIConfigResponse = {
      id: config.id,
      userId: config.userId,
      xuntouEnabled: config.xuntouEnabled === 1,
      xuntouPriority: config.xuntouPriority || 1,
      akshareEnabled: config.akshareEnabled === 1,
      baostockEnabled: config.baostockEnabled === 1,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    };

    if (config.deepseekKey) {
      try {
        decrypted.deepseekKey = decryptData(config.deepseekKey);
      } catch (error) {
        console.error('解密 DeepSeek Key 失败:', error);
      }
    }

    if (config.deepseekUrl) {
      decrypted.deepseekUrl = config.deepseekUrl;
    }

    if (config.dashscopeKey) {
      try {
        decrypted.dashscopeKey = decryptData(config.dashscopeKey);
      } catch (error) {
        console.error('解密 DashScope Key 失败:', error);
      }
    }

    if (config.tushareToken) {
      try {
        decrypted.tushareToken = decryptData(config.tushareToken);
      } catch (error) {
        console.error('解密 Tushare Token 失败:', error);
      }
    }

    if (config.xuntouKey) {
      try {
        decrypted.xuntouKey = decryptData(config.xuntouKey);
      } catch (error) {
        console.error('解密 Xuntou Key 失败:', error);
      }
    }

    return decrypted;
  } catch (error) {
    console.error('获取 API 配置失败:', error);
    throw new Error('获取 API 配置失败');
  }
}

/**
 * 保存或更新用户的 API 配置
 */
export async function saveAPIConfig(userId: number, config: APIConfigData): Promise<APIConfigResponse> {
  try {
    const db = await getDb();
    if (!db) {
      throw new Error('数据库不可用');
    }

    // 检查是否已存在配置
    const existingResult = await db
      .select()
      .from(apiConfigs)
      .where(eq(apiConfigs.userId, userId))
      .limit(1);

    const existingConfig = existingResult.length > 0 ? existingResult[0] : null;

    // 准备加密的数据
    const encryptedData: any = {
      updatedAt: new Date(),
    };

    if (config.deepseekKey) {
      encryptedData.deepseekKey = encryptData(config.deepseekKey);
    }

    if (config.deepseekUrl) {
      encryptedData.deepseekUrl = config.deepseekUrl;
    }

    if (config.dashscopeKey) {
      encryptedData.dashscopeKey = encryptData(config.dashscopeKey);
    }

    if (config.tushareToken) {
      encryptedData.tushareToken = encryptData(config.tushareToken);
    }

    if (config.xuntouKey) {
      encryptedData.xuntouKey = encryptData(config.xuntouKey);
    }

    if (config.xuntouEnabled !== undefined) {
      encryptedData.xuntouEnabled = config.xuntouEnabled ? 1 : 0;
    }

    if (config.xuntouPriority !== undefined) {
      encryptedData.xuntouPriority = config.xuntouPriority;
    }

    if (config.akshareEnabled !== undefined) {
      encryptedData.akshareEnabled = config.akshareEnabled ? 1 : 0;
    }

    if (config.baostockEnabled !== undefined) {
      encryptedData.baostockEnabled = config.baostockEnabled ? 1 : 0;
    }

    if (existingConfig) {
      // 更新现有配置
      await db
        .update(apiConfigs)
        .set(encryptedData)
        .where(eq(apiConfigs.userId, userId));
    } else {
      // 创建新配置
      await db.insert(apiConfigs).values({
        userId,
        deepseekUrl: config.deepseekUrl || 'https://api.deepseek.com',
        akshareEnabled: config.akshareEnabled !== false ? 1 : 0,
        baostockEnabled: config.baostockEnabled !== false ? 1 : 0,
        ...encryptedData,
      });
    }

    // 返回保存后的配置（不包含敏感信息）
    return {
      userId,
      xuntouEnabled: config.xuntouEnabled !== false,
      xuntouPriority: config.xuntouPriority || 1,
      akshareEnabled: config.akshareEnabled !== false,
      baostockEnabled: config.baostockEnabled !== false,
      deepseekUrl: config.deepseekUrl || 'https://api.deepseek.com',
    };
  } catch (error) {
    console.error('保存 API 配置失败:', error);
    throw new Error('保存 API 配置失败');
  }
}

/**
 * 更新特定的 API 密钥
 */
export async function updateAPIKey(
  userId: number,
  keyType: 'deepseek' | 'dashscope' | 'tushare' | 'xuntou',
  keyValue: string
): Promise<void> {
  try {
    const db = await getDb();
    if (!db) {
      throw new Error('数据库不可用');
    }

    const updateData: any = {
      updatedAt: new Date(),
    };

    switch (keyType) {
      case 'deepseek':
        updateData.deepseekKey = encryptData(keyValue);
        break;
      case 'dashscope':
        updateData.dashscopeKey = encryptData(keyValue);
        break;
      case 'tushare':
        updateData.tushareToken = encryptData(keyValue);
        break;
      case 'xuntou':
        updateData.xuntouKey = encryptData(keyValue);
        break;
    }

    await db
      .update(apiConfigs)
      .set(updateData)
      .where(eq(apiConfigs.userId, userId));
  } catch (error) {
    console.error(`更新 ${keyType} 密钥失败:`, error);
    throw new Error(`更新 ${keyType} 密钥失败`);
  }
}

/**
 * 删除特定的 API 密钥
 */
export async function deleteAPIKey(
  userId: number,
  keyType: 'deepseek' | 'dashscope' | 'tushare' | 'xuntou'
): Promise<void> {
  try {
    const db = await getDb();
    if (!db) {
      throw new Error('数据库不可用');
    }

    const updateData: any = {
      updatedAt: new Date(),
    };

    switch (keyType) {
      case 'deepseek':
        updateData.deepseekKey = null;
        break;
      case 'dashscope':
        updateData.dashscopeKey = null;
        break;
      case 'tushare':
        updateData.tushareToken = null;
        break;
      case 'xuntou':
        updateData.xuntouKey = null;
        break;
    }

    await db
      .update(apiConfigs)
      .set(updateData)
      .where(eq(apiConfigs.userId, userId));
  } catch (error) {
    console.error(`删除 ${keyType} 密钥失败:`, error);
    throw new Error(`删除 ${keyType} 密钥失败`);
  }
}

/**
 * 删除用户的所有 API 配置
 */
export async function deleteAllAPIConfigs(userId: number): Promise<void> {
  try {
    const db = await getDb();
    if (!db) {
      throw new Error('数据库不可用');
    }

    // 不完全删除，而是清空所有密钥
    await db
      .update(apiConfigs)
      .set({
        deepseekKey: null,
        dashscopeKey: null,
        tushareToken: null,
        xuntouKey: null,
        updatedAt: new Date(),
      })
      .where(eq(apiConfigs.userId, userId));
  } catch (error) {
    console.error('删除 API 配置失败:', error);
    throw new Error('删除 API 配置失败');
  }
}

/**
 * 检查用户是否已配置特定的 API
 * 测试版本：游客模式 (userId=0) 使用默认配置
 */
export async function hasAPIKey(userId: number, keyType: 'deepseek' | 'dashscope' | 'tushare' | 'xuntou'): Promise<boolean> {
  try {
    // 测试版本：游客模式使用默认 API 配置
    if (userId === 0) {
      // 游客模式默认使用 DeepSeek
      if (keyType === 'deepseek') {
        return true; // 使用预置的测试 API
      }
      return false;
    }
    
    const config = await getAPIConfig(userId);
    if (!config) {
      return false;
    }

    switch (keyType) {
      case 'deepseek':
        return !!config.deepseekKey;
      case 'dashscope':
        return !!config.dashscopeKey;
      case 'tushare':
        return !!config.tushareToken;
      case 'xuntou':
        return !!config.xuntouKey;
      default:
        return false;
    }
  } catch (error) {
    console.error('检查 API Key 失败:', error);
    return false;
  }
}

/**
 * 获取默认测试 API 配置（游客模式使用）
 */
export function getDefaultTestConfig(): APIConfigResponse {
  return {
    userId: 0,
    deepseekKey: process.env.DEFAULT_DEEPSEEK_KEY || '', // 从环境变量读取
    deepseekUrl: 'https://api.deepseek.com',
    xuntouEnabled: false,
    xuntouPriority: 1,
    akshareEnabled: true,
    baostockEnabled: true,
  };
}
