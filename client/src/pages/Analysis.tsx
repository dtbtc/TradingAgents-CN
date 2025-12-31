'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Loader2, TrendingUp, TrendingDown, AlertTriangle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';

interface AnalysisResult {
  stockCode: string;
  stockName: string;
  market: 'cn' | 'hk' | 'us';
  currentPrice: number;
  priceChange: number;
  priceChangePercent: number;
  sentiment: '看多' | '看空' | '中立';
  confidence: number;
  recommendation: '买入' | '卖出' | '持有';
  riskLevel: '低' | '中等' | '高';
  analysis: string;
  keyPoints: string[];
  llmProvider: 'deepseek' | 'dashscope';
  timestamp: Date;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export default function Analysis() {
  const [stockCode, setStockCode] = useState('000001.SZ');
  const [market, setMarket] = useState<'cn' | 'hk' | 'us'>('cn');
  const [llmProvider, setLlmProvider] = useState<'deepseek' | 'dashscope'>('deepseek');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>('');

  // 使用 tRPC mutation
  const analyzeStockMutation = trpc.trading.analyzeStock.useMutation({
    onSuccess: (data) => {
      if (data.success && data.data) {
        setResult({
          ...data.data,
          timestamp: new Date(data.data.timestamp),
        });
        toast.success(`${stockCode} 的分析已完成`);
      } else {
        throw new Error('分析返回数据格式错误');
      }
    },
    onError: (err) => {
      const errorMessage = err.message || '分析过程中发生错误';
      console.error('分析错误:', errorMessage);
      setError(errorMessage);
      toast.error(errorMessage);
    },
  });

  const handleAnalyze = async () => {
    if (!stockCode.trim()) {
      toast.error('请输入股票代码');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setProgress('正在获取股票数据...');

    try {
      // 调用真实的后端 API
      await analyzeStockMutation.mutateAsync({
        stockCode: stockCode.trim(),
        market,
        llmProvider,
      });
    } catch (err) {
      // 错误已在 onError 中处理
    } finally {
      setLoading(false);
      setProgress('');
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case '看多':
        return 'bg-green-500/10 text-green-700 border-green-200';
      case '看空':
        return 'bg-red-500/10 text-red-700 border-red-200';
      default:
        return 'bg-yellow-500/10 text-yellow-700 border-yellow-200';
    }
  };

  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation) {
      case '买入':
        return 'bg-green-500/10 text-green-700';
      case '卖出':
        return 'bg-red-500/10 text-red-700';
      default:
        return 'bg-blue-500/10 text-blue-700';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case '低':
        return 'bg-green-500/10 text-green-700';
      case '中等':
        return 'bg-yellow-500/10 text-yellow-700';
      case '高':
        return 'bg-red-500/10 text-red-700';
      default:
        return 'bg-gray-500/10 text-gray-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* 分析参数卡片 */}
      <Card className="border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            分析参数
          </CardTitle>
          <CardDescription>输入股票代码并选择分析参数，使用真实 AI 进行分析</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 股票代码输入 */}
            <div className="space-y-2">
              <label className="text-sm font-medium">股票代码</label>
              <Input
                placeholder="例如: 000001.SZ, AAPL, 00700.HK"
                value={stockCode}
                onChange={(e) => setStockCode(e.target.value)}
                disabled={loading}
              />
              <p className="text-xs text-gray-500">
                A股: 000001.SZ | 港股: 00700.HK | 美股: AAPL
              </p>
            </div>

            {/* 市场选择 */}
            <div className="space-y-2">
              <label className="text-sm font-medium">市场</label>
              <Select value={market} onValueChange={(value: any) => setMarket(value)} disabled={loading}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cn">A 股</SelectItem>
                  <SelectItem value="hk">港股</SelectItem>
                  <SelectItem value="us">美股</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* LLM 提供商选择 */}
            <div className="space-y-2">
              <label className="text-sm font-medium">LLM 提供商</label>
              <Select value={llmProvider} onValueChange={(value: any) => setLlmProvider(value)} disabled={loading}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="deepseek">DeepSeek</SelectItem>
                  <SelectItem value="dashscope">通义千问</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 开始分析按钮 */}
          <Button
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {progress || '分析中...'}
              </>
            ) : (
              <>
                <TrendingUp className="w-4 h-4 mr-2" />
                开始分析
              </>
            )}
          </Button>

          {/* 提示信息 */}
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <AlertTriangle className="w-4 h-4" />
            <span>请确保已在配置页面设置 DeepSeek 或通义千问 API Key</span>
          </div>
        </CardContent>
      </Card>

      {/* 错误提示 */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* 分析结果 */}
      {result && (
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">概览</TabsTrigger>
            <TabsTrigger value="analysis">详细分析</TabsTrigger>
            <TabsTrigger value="metrics">指标</TabsTrigger>
          </TabsList>

          {/* 概览标签页 */}
          <TabsContent value="overview" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl">{result.stockName}</CardTitle>
                    <CardDescription>
                      {result.market === 'cn' ? 'A 股' : result.market === 'hk' ? '港股' : '美股'} | {result.stockCode}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" />
                    {result.llmProvider === 'deepseek' ? 'DeepSeek' : '通义千问'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* 价格信息 */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-gray-600">当前价格</p>
                    <p className="text-2xl font-bold">{result.currentPrice.toFixed(2)}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-600">涨跌</p>
                    <div className="flex items-center gap-2">
                      {result.priceChange >= 0 ? (
                        <TrendingUp className="w-5 h-5 text-green-600" />
                      ) : (
                        <TrendingDown className="w-5 h-5 text-red-600" />
                      )}
                      <span className={`text-lg font-bold ${result.priceChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {result.priceChange >= 0 ? '+' : ''}{result.priceChange.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-600">涨跌幅</p>
                    <p className={`text-lg font-bold ${result.priceChangePercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {result.priceChangePercent >= 0 ? '+' : ''}{result.priceChangePercent.toFixed(2)}%
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-600">置信度</p>
                    <p className="text-lg font-bold">{(result.confidence * 100).toFixed(0)}%</p>
                  </div>
                </div>

                {/* 投资建议 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="bg-gray-50">
                    <CardContent className="pt-6">
                      <p className="text-sm text-gray-600 mb-2">情绪</p>
                      <Badge className={`${getSentimentColor(result.sentiment)} border`}>
                        {result.sentiment}
                      </Badge>
                    </CardContent>
                  </Card>
                  <Card className="bg-gray-50">
                    <CardContent className="pt-6">
                      <p className="text-sm text-gray-600 mb-2">建议</p>
                      <Badge className={`${getRecommendationColor(result.recommendation)} border`}>
                        {result.recommendation}
                      </Badge>
                    </CardContent>
                  </Card>
                  <Card className="bg-gray-50">
                    <CardContent className="pt-6">
                      <p className="text-sm text-gray-600 mb-2">风险</p>
                      <Badge className={`${getRiskColor(result.riskLevel)} border`}>
                        {result.riskLevel}
                      </Badge>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 详细分析标签页 */}
          <TabsContent value="analysis">
            <Card>
              <CardHeader>
                <CardTitle>AI 分析报告</CardTitle>
                <CardDescription>
                  由 {result.llmProvider === 'deepseek' ? 'DeepSeek' : '通义千问'} 生成
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <p className="whitespace-pre-wrap text-gray-700 leading-relaxed">{result.analysis}</p>
                </div>

                {result.keyPoints && result.keyPoints.length > 0 && (
                  <div className="mt-6 space-y-2">
                    <h4 className="font-semibold">关键要点</h4>
                    <ul className="space-y-2">
                      {result.keyPoints.map((point, index) => (
                        <li key={index} className="flex gap-2 text-sm">
                          <span className="text-blue-600 font-bold">•</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 指标标签页 */}
          <TabsContent value="metrics">
            <Card>
              <CardHeader>
                <CardTitle>API 使用情况</CardTitle>
              </CardHeader>
              <CardContent>
                {result.usage ? (
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <p className="text-sm text-gray-600">提示词 Token</p>
                      <p className="text-2xl font-bold">{result.usage.promptTokens}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-gray-600">完成 Token</p>
                      <p className="text-2xl font-bold">{result.usage.completionTokens}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-gray-600">总 Token</p>
                      <p className="text-2xl font-bold">{result.usage.totalTokens}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-600">暂无 API 使用数据</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* 等待分析提示 */}
      {!result && !error && !loading && (
        <Card className="border-dashed">
          <CardContent className="pt-12 pb-12 text-center">
            <TrendingUp className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600">等待分析</p>
            <p className="text-sm text-gray-500 mt-2">输入股票代码并点击"开始分析"获取真实 AI 分析结果</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
