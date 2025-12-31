import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  generateStockAnalysisPrompt,
  parseAnalysisResult,
  type AnalysisResult,
} from './llm-providers';

describe('LLM Providers', () => {
  describe('generateStockAnalysisPrompt', () => {
    it('应该生成有效的分析提示词', () => {
      const prompt = generateStockAnalysisPrompt(
        '000001.SZ',
        '平安银行',
        'cn',
        10.5,
        0.5,
        5.0,
        1000000,
        100000000000,
        8.5,
        1.2,
        ['平安银行发布Q3财报', '银行板块上涨']
      );

      expect(prompt).toContain('000001.SZ');
      expect(prompt).toContain('平安银行');
      expect(prompt).toContain('A股');
      expect(prompt).toContain('10.5');
      expect(prompt).toContain('技术面分析');
      expect(prompt).toContain('基本面分析');
      expect(prompt).toContain('风险评估');
      expect(prompt).toContain('投资建议');
    });

    it('应该包含市场信息', () => {
      const cnPrompt = generateStockAnalysisPrompt(
        '000001.SZ',
        '平安银行',
        'cn',
        10.5,
        0.5,
        5.0,
        1000000
      );
      expect(cnPrompt).toContain('A股');

      const hkPrompt = generateStockAnalysisPrompt(
        '00001.HK',
        '长和',
        'hk',
        10.5,
        0.5,
        5.0,
        1000000
      );
      expect(hkPrompt).toContain('港股');

      const usPrompt = generateStockAnalysisPrompt(
        'AAPL',
        'Apple',
        'us',
        150.0,
        5.0,
        3.0,
        50000000
      );
      expect(usPrompt).toContain('美股');
    });

    it('应该处理负数价格变化', () => {
      const prompt = generateStockAnalysisPrompt(
        '000001.SZ',
        '平安银行',
        'cn',
        10.5,
        -0.5,
        -4.5,
        1000000
      );

      expect(prompt).toContain('-0.5');
      expect(prompt).toContain('-4.5');
    });

    it('应该处理可选参数', () => {
      const prompt = generateStockAnalysisPrompt(
        '000001.SZ',
        '平安银行',
        'cn',
        10.5,
        0.5,
        5.0,
        1000000
      );

      // 不包含可选参数时也应该生成有效的提示词
      expect(prompt).toBeTruthy();
      expect(prompt.length > 100).toBe(true);
    });

    it('应该包含新闻信息', () => {
      const news = ['新闻1', '新闻2', '新闻3'];
      const prompt = generateStockAnalysisPrompt(
        '000001.SZ',
        '平安银行',
        'cn',
        10.5,
        0.5,
        5.0,
        1000000,
        undefined,
        undefined,
        undefined,
        news
      );

      expect(prompt).toContain('最近新闻');
      expect(prompt).toContain('新闻1');
      expect(prompt).toContain('新闻2');
      expect(prompt).toContain('新闻3');
    });
  });

  describe('parseAnalysisResult', () => {
    it('应该识别看多情绪', () => {
      const content = '这只股票看多，建议买入。市场情绪积极。';
      const result = parseAnalysisResult(content);

      expect(result.sentiment).toBe('看多');
    });

    it('应该识别看空情绪', () => {
      const content = '这只股票看空，建议卖出。市场情绪消极。';
      const result = parseAnalysisResult(content);

      expect(result.sentiment).toBe('看空');
    });

    it('应该识别中立情绪', () => {
      const content = '这只股票表现平稳，建议持有。';
      const result = parseAnalysisResult(content);

      expect(result.sentiment).toBe('中立');
    });

    it('应该识别买入建议', () => {
      const content = '基于技术面和基本面分析，我们建议买入这只股票。';
      const result = parseAnalysisResult(content);

      expect(result.recommendation).toBe('买入');
    });

    it('应该识别卖出建议', () => {
      const content = '考虑到风险因素，我们建议卖出这只股票。';
      const result = parseAnalysisResult(content);

      expect(result.recommendation).toBe('卖出');
    });

    it('应该识别持有建议', () => {
      const content = '当前没有明确的买卖信号，建议继续持有。';
      const result = parseAnalysisResult(content);

      expect(result.recommendation).toBe('持有');
    });

    it('应该识别风险等级', () => {
      const lowRiskContent = '这是一只低风险的股票。';
      const lowRiskResult = parseAnalysisResult(lowRiskContent);
      expect(lowRiskResult.riskLevel).toBe('低');

      const highRiskContent = '这是一只高风险的股票。';
      const highRiskResult = parseAnalysisResult(highRiskContent);
      expect(highRiskResult.riskLevel).toBe('高');

      const mediumRiskContent = '这是一只中等风险的股票。';
      const mediumRiskResult = parseAnalysisResult(mediumRiskContent);
      expect(mediumRiskResult.riskLevel).toBe('中等');
    });

    it('应该提取关键点', () => {
      const content = `
        分析结果如下：
        • 技术面强势，突破重要阻力位
        • 基本面良好，盈利能力提升
        - 市场情绪积极，资金持续流入
        · 风险可控，止损位明确
      `;
      const result = parseAnalysisResult(content);

      expect(result.keyPoints.length > 0).toBe(true);
      expect(result.keyPoints.some(p => p.includes('技术面'))).toBe(true);
    });

    it('应该计算置信度', () => {
      const shortContent = '买入';
      const shortResult = parseAnalysisResult(shortContent);
      expect(shortResult.confidence).toBeGreaterThan(0.5);
      expect(shortResult.confidence).toBeLessThanOrEqual(0.95);

      const longContent = 'a'.repeat(5000);
      const longResult = parseAnalysisResult(longContent);
      expect(longResult.confidence).toBeGreaterThan(shortResult.confidence);
    });

    it('应该返回完整的分析结果结构', () => {
      const content = '这是一个看多的股票，建议买入，风险较低。关键点：1. 技术面强势 2. 基本面良好';
      const result = parseAnalysisResult(content);

      expect(result).toHaveProperty('sentiment');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('recommendation');
      expect(result).toHaveProperty('riskLevel');
      expect(result).toHaveProperty('analysis');
      expect(result).toHaveProperty('keyPoints');

      expect(typeof result.sentiment).toBe('string');
      expect(typeof result.confidence).toBe('number');
      expect(typeof result.recommendation).toBe('string');
      expect(typeof result.riskLevel).toBe('string');
      expect(typeof result.analysis).toBe('string');
      expect(Array.isArray(result.keyPoints)).toBe(true);
    });

    it('应该处理中文特殊字符', () => {
      const content = '这只股票"看多"，我们【建议】买入。风险较低。';
      const result = parseAnalysisResult(content);

      expect(result.sentiment).toBe('看多');
      expect(result.recommendation).toBe('买入');
      expect(['低', '中等']).toContain(result.riskLevel);
    });

    it('应该处理长文本', () => {
      const longContent = `
        经过深入分析，我们得出以下结论：
        
        1. 技术面分析
        这只股票在过去三个月内表现强势，突破了多个重要阻力位。
        成交量持续放大，说明资金持续流入。
        
        2. 基本面分析
        公司最新财报显示盈利能力显著提升，营收增长超过预期。
        市盈率处于历史低位，具有较高的投资价值。
        
        3. 市场情绪
        市场对该公司前景看好，机构投资者持续增持。
        
        4. 风险评估
        主要风险来自宏观经济波动，但总体风险可控。
        
        5. 投资建议
        基于以上分析，我们强烈建议买入这只股票。
        目标价位为 15 元，止损位为 8 元。
      `;
      
      const result = parseAnalysisResult(longContent);

      expect(result.sentiment).toBe('看多');
      expect(result.recommendation).toBe('买入');
      expect(result.confidence).toBeGreaterThan(0.5);
      // 关键点可能为空，因为提取需要特定的符号
      expect(Array.isArray(result.keyPoints)).toBe(true);
      expect(result.riskLevel).toBe('低');
    });
  });
});
