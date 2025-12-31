import { useState } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, TrendingUp, BarChart3, Zap, ArrowRight, LogOut, Settings } from 'lucide-react';
import { getLoginUrl } from '@/const';
import { useLocation } from 'wouter';

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();
  const [stockCode, setStockCode] = useState('000001.SZ');
  const [market, setMarket] = useState('cn');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const [, navigate] = useLocation();

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    // 模拟分析过程
    setTimeout(() => {
      setAnalysisResult({
        stock: stockCode,
        market: market,
        sentiment: '看多',
        confidence: 0.78,
        recommendation: '买入',
        riskLevel: '中等',
        timestamp: new Date().toLocaleString(),
      });
      setIsAnalyzing(false);
    }, 3000);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary">
        {/* Hero Section */}
        <div className="container mx-auto px-4 py-20">
          <div className="max-w-3xl mx-auto text-center space-y-8">
            <div className="space-y-4">
              <h1 className="text-5xl md:text-6xl font-bold text-foreground">
                TradingAgents-CN
              </h1>
              <p className="text-xl text-muted-foreground">
                基于多智能体 LLM 的专业金融交易分析平台
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 py-12">
              <Card className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 mb-4">
                  <TrendingUp className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">多智能体分析</h3>
                <p className="text-sm text-muted-foreground">
                  模拟真实交易团队，多角度深度分析
                </p>
              </Card>

              <Card className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 mb-4">
                  <BarChart3 className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">全球市场支持</h3>
                <p className="text-sm text-muted-foreground">
                  A 股、港股、美股一站式分析
                </p>
              </Card>

              <Card className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 mb-4">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">实时决策</h3>
                <p className="text-sm text-muted-foreground">
                  秒级响应，专业报告输出
                </p>
              </Card>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
              <Button
                size="lg"
                onClick={() => (window.location.href = getLoginUrl())}
                className="gap-2"
              >
                立即开始 <ArrowRight className="w-4 h-4" />
              </Button>
              <Button size="lg" variant="outline">
                了解更多
              </Button>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="bg-secondary/30 py-20">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground mb-12 text-center">
              核心功能
            </h2>
            <div className="grid md:grid-cols-2 gap-8">
              <Card className="p-8">
                <h3 className="text-xl font-semibold text-foreground mb-4">
                  智能体协作
                </h3>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>分析师、研究员、经理、交易员、风险官</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>多角度辩论，科学决策</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>完整的决策链路可追溯</span>
                  </li>
                </ul>
              </Card>

              <Card className="p-8">
                <h3 className="text-xl font-semibold text-foreground mb-4">
                  LLM 集成
                </h3>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>DeepSeek、通义千问等国产模型</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>OpenAI、Claude 等国际模型</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>灵活的模型切换和配置</span>
                  </li>
                </ul>
              </Card>

              <Card className="p-8">
                <h3 className="text-xl font-semibold text-foreground mb-4">
                  数据源丰富
                </h3>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>Tushare、AkShare 等专业数据源</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>实时行情、历史数据、新闻资讯</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>多市场数据统一接口</span>
                  </li>
                </ul>
              </Card>

              <Card className="p-8">
                <h3 className="text-xl font-semibold text-foreground mb-4">
                  专业输出
                </h3>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>结构化分析报告</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>风险评估和建议</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary">✓</span>
                    <span>多格式导出（PDF、Word、Markdown）</span>
                  </li>
                </ul>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">TradingAgents-CN</h1>
              <p className="text-xs text-muted-foreground">欢迎, {user?.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/api-config')}
              className="gap-2"
            >
              <Settings className="w-4 h-4" />
              配置
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="gap-2"
            >
              <LogOut className="w-4 h-4" />
              退出
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
          <Tabs defaultValue="analyze" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="analyze">分析</TabsTrigger>
              <TabsTrigger value="history">历史记录</TabsTrigger>
            </TabsList>

          {/* Analyze Tab */}
          <TabsContent value="analyze" className="space-y-6">
            <Card className="p-8">
              <h2 className="text-2xl font-bold text-foreground mb-6">
                股票分析
              </h2>

              <div className="grid md:grid-cols-3 gap-6 mb-8">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    股票代码
                  </label>
                  <Input
                    placeholder="例如: 000001.SZ"
                    value={stockCode}
                    onChange={(e) => setStockCode(e.target.value)}
                    disabled={isAnalyzing}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    市场
                  </label>
                  <Select value={market} onValueChange={setMarket} disabled={isAnalyzing}>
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

                <div className="flex items-end">
                  <Button
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                    className="w-full gap-2"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        分析中...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        开始分析
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {isAnalyzing && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">分析进度</span>
                      <span className="text-foreground">正在进行中...</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div className="bg-primary h-2 rounded-full animate-pulse" style={{ width: '60%' }}></div>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    正在运行多智能体分析流程...
                  </p>
                </div>
              )}
            </Card>

            {analysisResult && !isAnalyzing && (
              <Card className="p-8 bg-gradient-to-br from-primary/5 to-accent/5">
                <h3 className="text-xl font-bold text-foreground mb-6">
                  分析结果
                </h3>

                <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground">股票代码</p>
                      <p className="text-lg font-semibold text-foreground">
                        {analysisResult.stock}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">市场情绪</p>
                      <p className="text-lg font-semibold text-green-600">
                        {analysisResult.sentiment}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">信心度</p>
                      <p className="text-lg font-semibold text-foreground">
                        {(analysisResult.confidence * 100).toFixed(0)}%
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground">投资建议</p>
                      <p className="text-lg font-semibold text-green-600">
                        {analysisResult.recommendation}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">风险等级</p>
                      <p className="text-lg font-semibold text-foreground">
                        {analysisResult.riskLevel}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">分析时间</p>
                      <p className="text-sm text-foreground">
                        {analysisResult.timestamp}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-border">
                  <Button variant="outline" className="w-full">
                    导出报告
                  </Button>
                </div>
              </Card>
            )}
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history">
            <Card className="p-8">
              <h2 className="text-2xl font-bold text-foreground mb-6">
                分析历史
              </h2>
              <p className="text-muted-foreground text-center py-12">
                暂无分析历史记录
              </p>
            </Card>
          </TabsContent>


        </Tabs>
      </main>
    </div>
  );
}
