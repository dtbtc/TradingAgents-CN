import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Loader2, TrendingUp, TrendingDown, CheckCircle, Users, MessageSquare, Shield, BarChart3, StopCircle, Save, Download, FileText, History, Trash2, Eye } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useSSEAnalysis, type AnalysisResult } from '@/hooks/useSSEAnalysis';
import { trpc } from '@/lib/trpc';

export default function Analysis() {
  const [stockCode, setStockCode] = useState('000001.SZ');
  const [market, setMarket] = useState<'cn' | 'hk' | 'us'>('cn');
  const [llmProvider, setLlmProvider] = useState<'deepseek' | 'dashscope'>('deepseek');
  const [useMultiAgent, setUseMultiAgent] = useState(true);
  const [debateRounds, setDebateRounds] = useState(2);
  const [activeTab, setActiveTab] = useState<'analyze' | 'history'>('analyze');
  const [selectedHistoryId, setSelectedHistoryId] = useState<number | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [historyToDelete, setHistoryToDelete] = useState<number | null>(null);
  
  const { 
    isAnalyzing, 
    progress, 
    result, 
    error, 
    startAnalysis, 
    cancelAnalysis 
  } = useSSEAnalysis();

  // tRPC mutations and queries
  const saveAnalysisMutation = trpc.trading.saveAnalysis.useMutation();
  const historyQuery = trpc.trading.getHistory.useQuery(undefined, {
    enabled: activeTab === 'history',
  });
  const historyDetailQuery = trpc.trading.getHistoryDetail.useQuery(
    { id: selectedHistoryId! },
    { enabled: !!selectedHistoryId }
  );
  const deleteHistoryMutation = trpc.trading.deleteHistory.useMutation();

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  useEffect(() => {
    if (result) {
      toast.success(`${result.stockName} 的分析已完成`);
    }
  }, [result]);

  const handleAnalyze = () => {
    if (!stockCode.trim()) {
      toast.error('请输入股票代码');
      return;
    }
    startAnalysis({
      stockCode: stockCode.trim(),
      market,
      llmProvider,
      useMultiAgent,
      debateRounds: useMultiAgent ? debateRounds : undefined,
    });
  };

  const handleCancel = () => {
    cancelAnalysis();
    toast.info('分析已取消');
  };

  const handleSaveResult = async () => {
    if (!result) return;
    
    try {
      await saveAnalysisMutation.mutateAsync({
        stockCode: result.stockCode,
        stockName: result.stockName,
        market: result.market,
        llmProvider: result.llmProvider as 'deepseek' | 'dashscope',
        useMultiAgent: !!result.multiAgentDetails,
        debateRounds: result.multiAgentDetails?.debateRounds?.length || 2,
        currentPrice: String(result.currentPrice),
        priceChange: String(result.priceChange),
        priceChangePercent: String(result.priceChangePercent),
        sentiment: result.sentiment,
        recommendation: result.recommendation,
        riskLevel: result.riskLevel,
        confidence: result.confidence,
        keyPoints: result.keyPoints,
        fullAnalysis: result.analysis,
        marketAnalysis: result.multiAgentDetails?.marketAnalysis,
        fundamentalAnalysis: result.multiAgentDetails?.fundamentalsAnalysis,
        newsAnalysis: result.multiAgentDetails?.newsAnalysis,
        socialAnalysis: result.multiAgentDetails?.socialAnalysis,
        bullAnalysis: result.multiAgentDetails?.bullArguments,
        bearAnalysis: result.multiAgentDetails?.bearArguments,
        debateHistory: result.multiAgentDetails?.debateRounds,
        researchDecision: result.multiAgentDetails?.managerDecision,
        tradingPlan: result.multiAgentDetails?.tradingPlan,
        riskAssessment: result.multiAgentDetails?.riskAssessment,
      });
      toast.success('分析结果已保存到历史记录');
      historyQuery.refetch();
    } catch (err) {
      toast.error('保存失败: ' + (err instanceof Error ? err.message : '未知错误'));
    }
  };

  const handleExportMarkdown = async () => {
    if (!result) return;
    
    try {
      // 获取用户信息
      const userInfo = localStorage.getItem('manus-runtime-user-info');
      const userId = userInfo ? JSON.parse(userInfo).id : null;
      
      // 生成 Markdown
      const response = await fetch('/api/export/markdown/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 0,
          stockCode: result.stockCode,
          stockName: result.stockName,
          market: result.market,
          llmProvider: result.llmProvider,
          useMultiAgent: !!result.multiAgentDetails,
          debateRounds: result.multiAgentDetails?.debateRounds?.length || 2,
          currentPrice: String(result.currentPrice),
          priceChange: String(result.priceChange),
          priceChangePercent: String(result.priceChangePercent),
          sentiment: result.sentiment,
          recommendation: result.recommendation,
          riskLevel: result.riskLevel,
          confidence: result.confidence,
          keyPoints: result.keyPoints,
          marketAnalysis: result.multiAgentDetails?.marketAnalysis,
          fundamentalAnalysis: result.multiAgentDetails?.fundamentalsAnalysis,
          newsAnalysis: result.multiAgentDetails?.newsAnalysis,
          socialAnalysis: result.multiAgentDetails?.socialAnalysis,
          bullAnalysis: result.multiAgentDetails?.bullArguments,
          bearAnalysis: result.multiAgentDetails?.bearArguments,
          debateHistory: result.multiAgentDetails?.debateRounds,
          researchDecision: result.multiAgentDetails?.managerDecision,
          tradingPlan: result.multiAgentDetails?.tradingPlan,
          riskAssessment: result.multiAgentDetails?.riskAssessment,
          createdAt: result.timestamp.toISOString(),
        }),
      });
      
      const data = await response.json();
      if (data.success && data.markdown) {
        // 下载 Markdown 文件
        const blob = new Blob([data.markdown], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${result.stockCode}_analysis_${new Date().toISOString().split('T')[0]}.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('Markdown 报告已下载');
      } else {
        throw new Error('生成报告失败');
      }
    } catch (err) {
      toast.error('导出失败: ' + (err instanceof Error ? err.message : '未知错误'));
    }
  };

  const handleExportHistoryMarkdown = async (id: number) => {
    try {
      const userInfo = localStorage.getItem('manus-runtime-user-info');
      const userId = userInfo ? JSON.parse(userInfo).id : null;
      
      const url = `/api/export/markdown/${id}?userId=${userId}`;
      window.open(url, '_blank');
      toast.success('正在下载报告...');
    } catch (err) {
      toast.error('导出失败');
    }
  };

  const handleDeleteHistory = async () => {
    if (!historyToDelete) return;
    
    try {
      await deleteHistoryMutation.mutateAsync({ id: historyToDelete });
      toast.success('历史记录已删除');
      setDeleteDialogOpen(false);
      setHistoryToDelete(null);
      if (selectedHistoryId === historyToDelete) {
        setSelectedHistoryId(null);
      }
      historyQuery.refetch();
    } catch (err) {
      toast.error('删除失败');
    }
  };

  const getSentimentColor = (sentiment: string) => {
    const s = sentiment.toLowerCase();
    if (s.includes('bullish') || s.includes('看多')) return 'bg-green-500/10 text-green-700 border-green-200';
    if (s.includes('bearish') || s.includes('看空')) return 'bg-red-500/10 text-red-700 border-red-200';
    return 'bg-yellow-500/10 text-yellow-700 border-yellow-200';
  };

  const getRecommendationColor = (rec: string) => {
    const r = rec.toLowerCase();
    if (r.includes('buy') || r.includes('买入')) return 'bg-green-500/10 text-green-700 border-green-200';
    if (r.includes('sell') || r.includes('卖出')) return 'bg-red-500/10 text-red-700 border-red-200';
    return 'bg-yellow-500/10 text-yellow-700 border-yellow-200';
  };

  const getRiskColor = (risk: string) => {
    const r = risk.toLowerCase();
    if (r.includes('low') || r.includes('低')) return 'bg-green-500/10 text-green-700 border-green-200';
    if (r.includes('high') || r.includes('高')) return 'bg-red-500/10 text-red-700 border-red-200';
    return 'bg-yellow-500/10 text-yellow-700 border-yellow-200';
  };

  const formatSentiment = (sentiment: string) => {
    const s = sentiment.toLowerCase();
    if (s.includes('very_bullish')) return '强烈看多';
    if (s.includes('bullish')) return '看多';
    if (s.includes('very_bearish')) return '强烈看空';
    if (s.includes('bearish')) return '看空';
    if (s.includes('neutral')) return '中立';
    return sentiment;
  };

  const formatRecommendation = (rec: string) => {
    const r = rec.toLowerCase();
    if (r.includes('strong_buy')) return '强烈买入';
    if (r.includes('buy')) return '买入';
    if (r.includes('strong_sell')) return '强烈卖出';
    if (r.includes('sell')) return '卖出';
    if (r.includes('hold')) return '持有';
    return rec;
  };

  const formatRisk = (risk: string) => {
    const r = risk.toLowerCase();
    if (r.includes('very_high')) return '极高';
    if (r.includes('high')) return '高';
    if (r.includes('medium')) return '中等';
    if (r.includes('low')) return '低';
    return risk;
  };

  const formatDetailValue = (value: any): string => {
    if (typeof value === 'string') return value;
    if (typeof value === 'object' && value !== null) return JSON.stringify(value, null, 2);
    return String(value);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // 渲染分析结果卡片（复用于当前结果和历史详情）
  const renderResultCard = (data: AnalysisResult | any, isHistory = false) => {
    const currentPrice = typeof data.currentPrice === 'string' ? parseFloat(data.currentPrice) : data.currentPrice;
    const priceChange = typeof data.priceChange === 'string' ? parseFloat(data.priceChange) : data.priceChange;
    const priceChangePercent = typeof data.priceChangePercent === 'string' ? parseFloat(data.priceChangePercent) : data.priceChangePercent;
    
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl">{data.stockName} ({data.stockCode})</CardTitle>
              <CardDescription>
                分析时间: {isHistory ? formatDate(data.createdAt) : data.timestamp?.toLocaleString()} | 
                LLM: {data.llmProvider === 'deepseek' ? 'DeepSeek' : '通义千问'}
                {(data.multiAgentDetails || data.useMultiAgent) && ` | 多智能体分析 (${data.debateRounds || data.multiAgentDetails?.debateRounds?.length || 2} 轮辩论)`}
              </CardDescription>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">¥{currentPrice?.toFixed(2)}</div>
              <div className={`text-sm ${priceChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {priceChange >= 0 ? '+' : ''}{priceChange?.toFixed(2)} 
                ({priceChangePercent >= 0 ? '+' : ''}{priceChangePercent?.toFixed(2)}%)
              </div>
            </div>
          </div>
          
          {/* 操作按钮 */}
          <div className="flex gap-2 mt-4">
            {!isHistory && (
              <Button variant="outline" size="sm" onClick={handleSaveResult} disabled={saveAnalysisMutation.isPending}>
                {saveAnalysisMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                保存到历史
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={isHistory ? () => handleExportHistoryMarkdown(data.id) : handleExportMarkdown}>
              <Download className="mr-2 h-4 w-4" />导出 Markdown
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <div className="text-sm text-muted-foreground mb-1">情绪</div>
              <Badge variant="outline" className={getSentimentColor(data.sentiment || '')}>
                {formatSentiment(data.sentiment || '')}
              </Badge>
            </div>
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <div className="text-sm text-muted-foreground mb-1">建议</div>
              <Badge variant="outline" className={getRecommendationColor(data.recommendation || '')}>
                {formatRecommendation(data.recommendation || '')}
              </Badge>
            </div>
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <div className="text-sm text-muted-foreground mb-1">风险</div>
              <Badge variant="outline" className={getRiskColor(data.riskLevel || '')}>
                {formatRisk(data.riskLevel || '')}
              </Badge>
            </div>
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <div className="text-sm text-muted-foreground mb-1">置信度</div>
              <div className="text-lg font-semibold">{data.confidence}%</div>
            </div>
          </div>

          <Tabs defaultValue="summary" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="summary">分析摘要</TabsTrigger>
              <TabsTrigger value="details">详细分析</TabsTrigger>
              {(data.multiAgentDetails || data.useMultiAgent) && (
                <>
                  <TabsTrigger value="agents">智能体分析</TabsTrigger>
                  <TabsTrigger value="debate">多空辩论</TabsTrigger>
                </>
              )}
            </TabsList>
            
            <TabsContent value="summary" className="mt-4">
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />关键要点
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                    {(data.keyPoints || []).map((point: string, index: number) => (<li key={index}>{point}</li>))}
                  </ul>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="details" className="mt-4">
              <ScrollArea className="h-[400px] pr-4">
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <div className="whitespace-pre-wrap text-sm">{data.analysis || data.fullAnalysis}</div>
                </div>
              </ScrollArea>
            </TabsContent>

            {(data.multiAgentDetails || data.useMultiAgent) && (
              <>
                <TabsContent value="agents" className="mt-4">
                  <Accordion type="multiple" className="w-full">
                    {(data.multiAgentDetails?.marketAnalysis || data.marketAnalysis) && (
                      <AccordionItem value="market">
                        <AccordionTrigger className="text-sm">
                          <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4" />市场分析师</div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="text-sm text-muted-foreground whitespace-pre-wrap">{data.multiAgentDetails?.marketAnalysis || data.marketAnalysis}</div>
                        </AccordionContent>
                      </AccordionItem>
                    )}
                    
                    {(data.multiAgentDetails?.fundamentalsAnalysis || data.fundamentalAnalysis) && (
                      <AccordionItem value="fundamentals">
                        <AccordionTrigger className="text-sm">
                          <div className="flex items-center gap-2"><BarChart3 className="h-4 w-4" />基本面分析师</div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="text-sm text-muted-foreground whitespace-pre-wrap">{data.multiAgentDetails?.fundamentalsAnalysis || data.fundamentalAnalysis}</div>
                        </AccordionContent>
                      </AccordionItem>
                    )}
                    
                    {(data.multiAgentDetails?.newsAnalysis || data.newsAnalysis) && (
                      <AccordionItem value="news">
                        <AccordionTrigger className="text-sm">
                          <div className="flex items-center gap-2"><MessageSquare className="h-4 w-4" />新闻分析师</div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="text-sm text-muted-foreground whitespace-pre-wrap">{data.multiAgentDetails?.newsAnalysis || data.newsAnalysis}</div>
                        </AccordionContent>
                      </AccordionItem>
                    )}

                    {(data.multiAgentDetails?.socialAnalysis || data.socialAnalysis) && (
                      <AccordionItem value="social">
                        <AccordionTrigger className="text-sm">
                          <div className="flex items-center gap-2"><Users className="h-4 w-4" />社交媒体分析师</div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="text-sm text-muted-foreground whitespace-pre-wrap">{data.multiAgentDetails?.socialAnalysis || data.socialAnalysis}</div>
                        </AccordionContent>
                      </AccordionItem>
                    )}
                    
                    {(data.multiAgentDetails?.riskAssessment || data.riskAssessment) && (
                      <AccordionItem value="risk">
                        <AccordionTrigger className="text-sm">
                          <div className="flex items-center gap-2"><Shield className="h-4 w-4" />风控经理</div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="text-sm text-muted-foreground whitespace-pre-wrap">{formatDetailValue(data.multiAgentDetails?.riskAssessment || data.riskAssessment)}</div>
                        </AccordionContent>
                      </AccordionItem>
                    )}

                    {(data.multiAgentDetails?.managerDecision || data.researchDecision) && (
                      <AccordionItem value="manager">
                        <AccordionTrigger className="text-sm">
                          <div className="flex items-center gap-2"><Users className="h-4 w-4" />研究经理决策</div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="text-sm text-muted-foreground whitespace-pre-wrap">{data.multiAgentDetails?.managerDecision || data.researchDecision}</div>
                        </AccordionContent>
                      </AccordionItem>
                    )}

                    {(data.multiAgentDetails?.tradingPlan || data.tradingPlan) && (
                      <AccordionItem value="trading">
                        <AccordionTrigger className="text-sm">
                          <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4" />交易计划</div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="text-sm text-muted-foreground whitespace-pre-wrap">{formatDetailValue(data.multiAgentDetails?.tradingPlan || data.tradingPlan)}</div>
                        </AccordionContent>
                      </AccordionItem>
                    )}
                  </Accordion>
                </TabsContent>

                <TabsContent value="debate" className="mt-4">
                  <div className="space-y-4">
                    {(data.multiAgentDetails?.bullArguments || data.bullAnalysis) && (
                      <div className="p-4 bg-green-500/5 border border-green-200 rounded-lg">
                        <h4 className="font-medium text-green-700 mb-2 flex items-center gap-2">
                          <TrendingUp className="h-4 w-4" />多头研究员论点
                        </h4>
                        <div className="text-sm text-green-600 whitespace-pre-wrap">
                          {typeof (data.multiAgentDetails?.bullArguments || data.bullAnalysis) === 'string' 
                            ? (data.multiAgentDetails?.bullArguments || data.bullAnalysis)
                            : formatDetailValue(data.multiAgentDetails?.bullArguments || data.bullAnalysis)}
                        </div>
                      </div>
                    )}

                    {(data.multiAgentDetails?.bearArguments || data.bearAnalysis) && (
                      <div className="p-4 bg-red-500/5 border border-red-200 rounded-lg">
                        <h4 className="font-medium text-red-700 mb-2 flex items-center gap-2">
                          <TrendingDown className="h-4 w-4" />空头研究员论点
                        </h4>
                        <div className="text-sm text-red-600 whitespace-pre-wrap">
                          {typeof (data.multiAgentDetails?.bearArguments || data.bearAnalysis) === 'string'
                            ? (data.multiAgentDetails?.bearArguments || data.bearAnalysis)
                            : formatDetailValue(data.multiAgentDetails?.bearArguments || data.bearAnalysis)}
                        </div>
                      </div>
                    )}

                    {((data.multiAgentDetails?.debateRounds || data.debateHistory) && (data.multiAgentDetails?.debateRounds || data.debateHistory).length > 0) && (
                      <div className="space-y-3">
                        <h4 className="font-medium flex items-center gap-2">
                          <MessageSquare className="h-4 w-4" />辩论记录
                        </h4>
                        {(data.multiAgentDetails?.debateRounds || data.debateHistory).map((round: any, index: number) => (
                          <div key={index} className="border rounded-lg p-3">
                            <div className="text-xs text-muted-foreground mb-2">第 {round.round} 轮</div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div className="p-2 bg-green-500/5 rounded text-sm">
                                <div className="font-medium text-green-700 mb-1">多头</div>
                                <div className="text-green-600 whitespace-pre-wrap">{round.bullArgument}</div>
                              </div>
                              <div className="p-2 bg-red-500/5 rounded text-sm">
                                <div className="font-medium text-red-700 mb-1">空头</div>
                                <div className="text-red-600 whitespace-pre-wrap">{round.bearArgument}</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>
              </>
            )}
          </Tabs>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'analyze' | 'history')}>
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="analyze" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />分析
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <History className="h-4 w-4" />历史记录
          </TabsTrigger>
        </TabsList>

        <TabsContent value="analyze" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                股票分析
              </CardTitle>
              <CardDescription>
                {useMultiAgent 
                  ? '使用多智能体系统进行深度分析，包括市场分析、基本面分析、多空辩论等'
                  : '使用单一 LLM 进行快速分析'
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">股票代码</label>
                  <Input
                    placeholder="例如: 000001.SZ"
                    value={stockCode}
                    onChange={(e) => setStockCode(e.target.value)}
                    disabled={isAnalyzing}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">市场</label>
                  <Select value={market} onValueChange={(v) => setMarket(v as 'cn' | 'hk' | 'us')} disabled={isAnalyzing}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cn">A股</SelectItem>
                      <SelectItem value="hk">港股</SelectItem>
                      <SelectItem value="us">美股</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">LLM 提供商</label>
                  <Select value={llmProvider} onValueChange={(v) => setLlmProvider(v as 'deepseek' | 'dashscope')} disabled={isAnalyzing}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="deepseek">DeepSeek</SelectItem>
                      <SelectItem value="dashscope">通义千问</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">分析模式</label>
                  <div className="flex items-center space-x-2 h-10">
                    <Switch id="multi-agent" checked={useMultiAgent} onCheckedChange={setUseMultiAgent} disabled={isAnalyzing} />
                    <Label htmlFor="multi-agent" className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      多智能体
                    </Label>
                  </div>
                </div>
              </div>
              
              {/* 辩论轮数配置 */}
              {useMultiAgent && (
                <div className="space-y-2 p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium">辩论轮数</label>
                    <span className="text-sm text-muted-foreground">{debateRounds} 轮</span>
                  </div>
                  <Slider
                    value={[debateRounds]}
                    onValueChange={(v) => setDebateRounds(v[0])}
                    min={1}
                    max={3}
                    step={1}
                    disabled={isAnalyzing}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>1 轮 (快速)</span>
                    <span>2 轮 (标准)</span>
                    <span>3 轮 (深度)</span>
                  </div>
                </div>
              )}
              
              <div className="flex gap-2">
                <Button onClick={handleAnalyze} disabled={isAnalyzing} className="flex-1">
                  {isAnalyzing ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />分析中...</>
                  ) : (
                    <>{useMultiAgent ? <Users className="mr-2 h-4 w-4" /> : <BarChart3 className="mr-2 h-4 w-4" />}开始分析</>
                  )}
                </Button>
                {isAnalyzing && (
                  <Button variant="outline" onClick={handleCancel}>
                    <StopCircle className="mr-2 h-4 w-4" />取消
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {isAnalyzing && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" />分析进度
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>{progress.message}</span>
                    <span>{progress.progress}%</span>
                  </div>
                  <Progress value={progress.progress} className="h-2" />
                </div>
                
                {progress.completedAgents.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-sm font-medium">已完成的智能体:</div>
                    <div className="flex flex-wrap gap-2">
                      {progress.completedAgents.map((agent, index) => (
                        <Badge key={index} variant="secondary" className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3 text-green-500" />{agent}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {progress.currentAgent && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />当前: {progress.currentAgent}
                  </div>
                )}

                {progress.debateRounds > 0 && (
                  <div className="text-sm text-muted-foreground">辩论轮次: {progress.debateRounds}</div>
                )}
              </CardContent>
            </Card>
          )}

          {error && !isAnalyzing && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {result && renderResultCard(result)}
        </TabsContent>

        <TabsContent value="history" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                分析历史记录
              </CardTitle>
              <CardDescription>
                查看和管理您的历史分析记录
              </CardDescription>
            </CardHeader>
            <CardContent>
              {historyQuery.isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : historyQuery.data?.data.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>暂无分析历史记录</p>
                  <p className="text-sm">完成分析后点击"保存到历史"即可保存</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {historyQuery.data?.data.map((item: any) => (
                    <div 
                      key={item.id} 
                      className={`flex items-center justify-between p-4 rounded-lg border cursor-pointer transition-colors ${
                        selectedHistoryId === item.id ? 'bg-primary/5 border-primary' : 'hover:bg-muted/50'
                      }`}
                      onClick={() => setSelectedHistoryId(item.id)}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{item.stockName || item.stockCode}</span>
                          <Badge variant="outline" className="text-xs">{item.stockCode}</Badge>
                          {item.useMultiAgent && (
                            <Badge variant="secondary" className="text-xs">
                              <Users className="h-3 w-3 mr-1" />多智能体
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {formatDate(item.createdAt)} | 
                          {item.llmProvider === 'deepseek' ? ' DeepSeek' : ' 通义千问'}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <Badge variant="outline" className={getRecommendationColor(item.recommendation || '')}>
                            {formatRecommendation(item.recommendation || '')}
                          </Badge>
                          <div className="text-sm text-muted-foreground mt-1">
                            置信度: {item.confidence}%
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleExportHistoryMarkdown(item.id);
                            }}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              setHistoryToDelete(item.id);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 历史详情 */}
          {selectedHistoryId && historyDetailQuery.data?.data && (
            renderResultCard(historyDetailQuery.data.data, true)
          )}
        </TabsContent>
      </Tabs>

      {/* 删除确认对话框 */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>
              确定要删除这条分析记录吗？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">取消</Button>
            </DialogClose>
            <Button variant="destructive" onClick={handleDeleteHistory} disabled={deleteHistoryMutation.isPending}>
              {deleteHistoryMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
