import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Loader2, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';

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

  const handleAnalyze = async () => {
    if (!stockCode.trim()) {
      toast.error('请输入股票代码');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/trpc/trading.analyzeStock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          stockCode: stockCode.trim(),
          market,
          llmProvider,
        }),
      });

      if (!response.ok) {
        throw new Error('分析请求失败');
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.message || '分析过程中发生错误');
      }

      setResult(data.result);
      toast.success(`${stockCode} 的分析已完成`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '分析过程中发生错误';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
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
        return 'bg-yellow-500/10 text-yellow-700';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case '低':
        return 'bg-green-500/10 text-green-700';
      case '高':
        return 'bg-red-500/10 text-red-700';
      default:
        return 'bg-yellow-500/10 text-yellow-700';
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto">
        {/* 标题 */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">股票分析</h1>
          <p className="text-muted-foreground">使用 AI 进行专业的股票投资分析</p>
        </div>

        {/* 分析输入区域 */}
        <Card className="mb-8 border-border/50 bg-card/50 backdrop-blur">
          <CardHeader>
            <CardTitle>分析参数</CardTitle>
            <CardDescription>输入股票代码并选择分析参数</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              {/* 股票代码输入 */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  股票代码
                </label>
                <Input
                  placeholder="例如: 000001.SZ"
                  value={stockCode}
                  onChange={(e) => setStockCode(e.target.value)}
                  disabled={loading}
                  className="bg-background/50"
                />
              </div>

              {/* 市场选择 */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  市场
                </label>
                <Select value={market} onValueChange={(value: any) => setMarket(value)} disabled={loading}>
                  <SelectTrigger className="bg-background/50">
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
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  LLM 提供商
                </label>
                <Select value={llmProvider} onValueChange={(value: any) => setLlmProvider(value)} disabled={loading}>
                  <SelectTrigger className="bg-background/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="deepseek">DeepSeek</SelectItem>
                    <SelectItem value="dashscope">通义千问</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 分析按钮 */}
              <div className="flex items-end">
                <Button
                  onClick={handleAnalyze}
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      分析中...
                    </>
                  ) : (
                    <>
                      <TrendingUp className="mr-2 h-4 w-4" />
                      开始分析
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 错误提示 */}
        {error && (
          <Alert variant="destructive" className="mb-8">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* 分析结果 */}
        {result && (
          <div className="space-y-6">
            {/* 基本信息卡片 */}
            <Card className="border-border/50 bg-card/50 backdrop-blur">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-2xl">
                      {result.stockName || result.stockCode}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {result.stockCode} · {result.market === 'cn' ? 'A 股' : result.market === 'hk' ? '港股' : '美股'}
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-foreground">
                      ¥{result.currentPrice.toFixed(2)}
                    </div>
                    <div
                      className={`text-lg font-semibold mt-1 flex items-center justify-end gap-1 ${
                        result.priceChange >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {result.priceChange >= 0 ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : (
                        <TrendingDown className="h-4 w-4" />
                      )}
                      {result.priceChange >= 0 ? '+' : ''}
                      {result.priceChange.toFixed(2)} ({result.priceChangePercent >= 0 ? '+' : ''}
                      {result.priceChangePercent.toFixed(2)}%)
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {/* 情绪指标 */}
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">市场情绪</p>
                    <Badge className={`${getSentimentColor(result.sentiment)} border`}>
                      {result.sentiment}
                    </Badge>
                  </div>

                  {/* 置信度 */}
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">置信度</p>
                    <div className="flex items-center gap-2">
                      <div className="w-full bg-background rounded-full h-2">
                        <div
                          className="bg-blue-500 h-2 rounded-full"
                          style={{ width: `${result.confidence * 100}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{(result.confidence * 100).toFixed(0)}%</span>
                    </div>
                  </div>

                  {/* 投资建议 */}
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">投资建议</p>
                    <Badge className={`${getRecommendationColor(result.recommendation)}`}>
                      {result.recommendation}
                    </Badge>
                  </div>

                  {/* 风险等级 */}
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">风险等级</p>
                    <Badge className={`${getRiskColor(result.riskLevel)}`}>
                      {result.riskLevel}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 分析详情 */}
            <Card className="border-border/50 bg-card/50 backdrop-blur">
              <CardHeader>
                <CardTitle>分析详情</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="analysis" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="analysis">详细分析</TabsTrigger>
                    <TabsTrigger value="keypoints">关键点</TabsTrigger>
                    <TabsTrigger value="metadata">元数据</TabsTrigger>
                  </TabsList>

                  {/* 详细分析标签页 */}
                  <TabsContent value="analysis" className="mt-4">
                    <div className="prose prose-invert max-w-none">
                      <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                        {result.analysis}
                      </p>
                    </div>
                  </TabsContent>

                  {/* 关键点标签页 */}
                  <TabsContent value="keypoints" className="mt-4">
                    <ul className="space-y-3">
                      {result.keyPoints.map((point, index) => (
                        <li key={index} className="flex gap-3">
                          <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center">
                            <span className="text-xs font-bold text-blue-600">{index + 1}</span>
                          </div>
                          <span className="text-foreground">{point}</span>
                        </li>
                      ))}
                    </ul>
                  </TabsContent>

                  {/* 元数据标签页 */}
                  <TabsContent value="metadata" className="mt-4">
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">LLM 提供商:</span>
                        <span className="text-foreground font-medium">
                          {result.llmProvider === 'deepseek' ? 'DeepSeek' : '通义千问'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">分析时间:</span>
                        <span className="text-foreground font-medium">
                          {new Date(result.timestamp).toLocaleString('zh-CN')}
                        </span>
                      </div>
                      {result.usage && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">提示词 Token:</span>
                            <span className="text-foreground font-medium">{result.usage.promptTokens}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">完成 Token:</span>
                            <span className="text-foreground font-medium">{result.usage.completionTokens}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">总 Token:</span>
                            <span className="text-foreground font-medium">{result.usage.totalTokens}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* 操作按钮 */}
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1">
                保存分析结果
              </Button>
              <Button variant="outline" className="flex-1">
                导出为 PDF
              </Button>
              <Button variant="outline" className="flex-1">
                分享分析
              </Button>
            </div>
          </div>
        )}

        {/* 空状态 */}
        {!result && !loading && !error && (
          <Card className="border-border/50 bg-card/50 backdrop-blur">
            <CardContent className="pt-12 pb-12 text-center">
              <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium text-foreground mb-2">等待分析</h3>
              <p className="text-muted-foreground">
                输入股票代码并点击"开始分析"按钮来获取 AI 分析结果
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
