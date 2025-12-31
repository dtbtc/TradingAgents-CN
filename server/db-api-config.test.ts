import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getAPIConfig,
  saveAPIConfig,
  updateAPIKey,
  deleteAPIKey,
  hasAPIKey,
  type APIConfigData,
} from './db-api-config';

// Mock getDb 函数
vi.mock('./db', () => ({
  getDb: vi.fn(),
}));

// Mock 加密函数
vi.mock('./_core/encryption', () => ({
  encryptData: (data: string) => `encrypted_${data}`,
  decryptData: (data: string) => data.replace('encrypted_', ''),
  validateAPIKey: vi.fn(() => true),
  testAPIConnection: vi.fn(() => ({ success: true, message: 'OK' })),
  maskAPIKey: (key: string) => `${key.slice(0, 4)}...${key.slice(-4)}`,
}));

describe('API Config Database Operations', () => {
  describe('getAPIConfig', () => {
    it('应该返回 null 当数据库不可用时', async () => {
      const { getDb } = await import('./db');
      vi.mocked(getDb).mockResolvedValue(null);

      const result = await getAPIConfig(1);
      expect(result).toBeNull();
    });

    it('应该返回 null 当用户没有配置时', async () => {
      const { getDb } = await import('./db');
      const mockDb = {
        select: vi.fn().mockReturnValue({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([]),
            }),
          }),
        }),
      };
      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      const result = await getAPIConfig(1);
      expect(result).toBeNull();
    });

    it('应该正确解密返回的配置', async () => {
      const { getDb } = await import('./db');
      const mockDb = {
        select: vi.fn().mockReturnValue({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: 1,
                  userId: 1,
                  deepseekKey: 'encrypted_sk-test',
                  deepseekUrl: 'https://api.deepseek.com',
                  dashscopeKey: 'encrypted_sk-dashscope',
                  tushareToken: 'encrypted_token',
                  akshareEnabled: 1,
                  baostockEnabled: 1,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                },
              ]),
            }),
          }),
        }),
      };
      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      const result = await getAPIConfig(1);
      expect(result).toBeTruthy();
      expect(result?.deepseekKey).toBe('sk-test');
      expect(result?.dashscopeKey).toBe('sk-dashscope');
      expect(result?.tushareToken).toBe('token');
      expect(result?.akshareEnabled).toBe(true);
    });
  });

  describe('saveAPIConfig', () => {
    it('应该在数据库不可用时抛出错误', async () => {
      const { getDb } = await import('./db');
      vi.mocked(getDb).mockResolvedValue(null);

      await expect(
        saveAPIConfig(1, { deepseekKey: 'sk-test' })
      ).rejects.toThrow('保存 API 配置失败');
    });

    it('应该创建新配置', async () => {
      const { getDb } = await import('./db');
      const mockInsert = vi.fn().mockReturnValue({
        values: vi.fn().mockResolvedValue(undefined),
      });
      const mockDb = {
        select: vi.fn().mockReturnValue({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([]),
            }),
          }),
        }),
        insert: mockInsert,
      };
      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      const result = await saveAPIConfig(1, {
        deepseekKey: 'sk-test',
        akshareEnabled: true,
      });

      expect(result.userId).toBe(1);
      expect(mockInsert).toHaveBeenCalled();
    });

    it('应该更新现有配置', async () => {
      const { getDb } = await import('./db');
      const mockUpdate = vi.fn().mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      });
      const mockDb = {
        select: vi.fn().mockReturnValue({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: 1,
                  userId: 1,
                  deepseekKey: 'encrypted_old',
                },
              ]),
            }),
          }),
        }),
        update: mockUpdate,
      };
      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      await saveAPIConfig(1, { deepseekKey: 'sk-new' });

      expect(mockUpdate).toHaveBeenCalled();
    });
  });

  describe('updateAPIKey', () => {
    it('应该在数据库不可用时抛出错误', async () => {
      const { getDb } = await import('./db');
      vi.mocked(getDb).mockResolvedValue(null);

      await expect(
        updateAPIKey(1, 'deepseek', 'sk-test')
      ).rejects.toThrow('更新 deepseek 密钥失败');
    });

    it('应该更新 DeepSeek 密钥', async () => {
      const { getDb } = await import('./db');
      const mockUpdate = vi.fn().mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      });
      const mockDb = {
        update: mockUpdate,
      };
      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      await updateAPIKey(1, 'deepseek', 'sk-test');

      expect(mockUpdate).toHaveBeenCalled();
    });
  });

  describe('deleteAPIKey', () => {
    it('应该删除指定的 API 密钥', async () => {
      const { getDb } = await import('./db');
      const mockUpdate = vi.fn().mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      });
      const mockDb = {
        update: mockUpdate,
      };
      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      await deleteAPIKey(1, 'deepseek');

      expect(mockUpdate).toHaveBeenCalled();
    });
  });

  describe('hasAPIKey', () => {
    it('应该返回 true 当密钥存在时', async () => {
      const { getDb } = await import('./db');
      const mockDb = {
        select: vi.fn().mockReturnValue({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: 1,
                  userId: 1,
                  deepseekKey: 'encrypted_sk-test',
                  dashscopeKey: null,
                  tushareToken: null,
                  akshareEnabled: 1,
                  baostockEnabled: 1,
                },
              ]),
            }),
          }),
        }),
      };
      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      const result = await hasAPIKey(1, 'deepseek');
      expect(result).toBe(true);
    });

    it('应该返回 false 当密钥不存在时', async () => {
      const { getDb } = await import('./db');
      const mockDb = {
        select: vi.fn().mockReturnValue({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: 1,
                  userId: 1,
                  deepseekKey: null,
                  dashscopeKey: null,
                  tushareToken: null,
                  akshareEnabled: 1,
                  baostockEnabled: 1,
                },
              ]),
            }),
          }),
        }),
      };
      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      const result = await hasAPIKey(1, 'deepseek');
      expect(result).toBe(false);
    });

    it('应该返回 false 当用户没有配置时', async () => {
      const { getDb } = await import('./db');
      const mockDb = {
        select: vi.fn().mockReturnValue({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([]),
            }),
          }),
        }),
      };
      vi.mocked(getDb).mockResolvedValue(mockDb as any);

      const result = await hasAPIKey(1, 'deepseek');
      expect(result).toBe(false);
    });
  });
});
