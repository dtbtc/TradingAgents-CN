import { describe, it, expect } from 'vitest';
import {
  encryptData,
  decryptData,
  validateAPIKey,
  maskAPIKey,
} from './encryption';

describe('Encryption Utils', () => {
  describe('encryptData and decryptData', () => {
    it('应该成功加密和解密数据', () => {
      const plaintext = 'sk-test-key-12345';
      const encrypted = encryptData(plaintext);
      
      // 加密后的数据应该是 base64 格式
      expect(encrypted).toBeTruthy();
      expect(typeof encrypted).toBe('string');
      
      // 解密后应该得到原始数据
      const decrypted = decryptData(encrypted);
      expect(decrypted).toBe(plaintext);
    });

    it('应该处理特殊字符', () => {
      const plaintext = 'sk-!@#$%^&*()_+-=[]{}|;:,.<>?';
      const encrypted = encryptData(plaintext);
      const decrypted = decryptData(encrypted);
      
      expect(decrypted).toBe(plaintext);
    });

    it('应该处理长字符串', () => {
      const plaintext = 'sk-' + 'a'.repeat(1000);
      const encrypted = encryptData(plaintext);
      const decrypted = decryptData(encrypted);
      
      expect(decrypted).toBe(plaintext);
    });

    it('不同的明文应该产生不同的密文', () => {
      const plaintext1 = 'sk-key-1';
      const plaintext2 = 'sk-key-2';
      
      const encrypted1 = encryptData(plaintext1);
      const encrypted2 = encryptData(plaintext2);
      
      // 由于使用了随机 IV，即使是相同的明文也会产生不同的密文
      expect(encrypted1).not.toBe(encrypted2);
    });

    it('应该处理中文字符', () => {
      const plaintext = '测试密钥-sk-12345';
      const encrypted = encryptData(plaintext);
      const decrypted = decryptData(encrypted);
      
      expect(decrypted).toBe(plaintext);
    });
  });

  describe('validateAPIKey', () => {
    describe('DeepSeek', () => {
      it('应该验证有效的 DeepSeek Key', () => {
        expect(validateAPIKey('sk-1234567890123456789012345', 'deepseek')).toBe(true);
      });

      it('应该拒绝无效的 DeepSeek Key', () => {
        expect(validateAPIKey('invalid-key', 'deepseek')).toBe(false);
        expect(validateAPIKey('', 'deepseek')).toBe(false);
        expect(validateAPIKey('sk-short', 'deepseek')).toBe(false);
      });

      it('应该拒绝 null 或 undefined', () => {
        expect(validateAPIKey(null as any, 'deepseek')).toBe(false);
        expect(validateAPIKey(undefined as any, 'deepseek')).toBe(false);
      });
    });

    describe('DashScope', () => {
      it('应该验证有效的 DashScope Key', () => {
        expect(validateAPIKey('sk-1234567890123456789012345', 'dashscope')).toBe(true);
        expect(validateAPIKey('a'.repeat(32), 'dashscope')).toBe(true);
      });

      it('应该拒绝无效的 DashScope Key', () => {
        expect(validateAPIKey('invalid-key', 'dashscope')).toBe(false);
        expect(validateAPIKey('', 'dashscope')).toBe(false);
      });
    });

    describe('Tushare', () => {
      it('应该验证有效的 Tushare Token', () => {
        expect(validateAPIKey('a'.repeat(32), 'tushare')).toBe(true);
      });

      it('应该拒绝无效的 Tushare Token', () => {
        expect(validateAPIKey('short', 'tushare')).toBe(false);
        expect(validateAPIKey('', 'tushare')).toBe(false);
      });
    });
  });

  describe('maskAPIKey', () => {
    it('应该掩盖 API 密钥', () => {
      const key = 'sk-1234567890123456789012345';
      const masked = maskAPIKey(key);
      
      expect(masked).toBe('sk-1...2345');
      expect(masked).not.toContain('123456789');
    });

    it('应该处理短密钥', () => {
      const key = 'short';
      const masked = maskAPIKey(key);
      
      expect(masked).toBe('****');
    });

    it('应该处理长密钥', () => {
      const key = 'a'.repeat(100);
      const masked = maskAPIKey(key);
      
      expect(masked).toBe('aaaa...aaaa');
      expect(masked.length).toBeLessThan(key.length);
    });
  });
});
