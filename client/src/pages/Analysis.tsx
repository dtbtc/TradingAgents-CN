import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  AlertCircle, Loader2, TrendingUp, TrendingDown, CheckCircle, Users, 
  MessageSquare, Shield, BarChart3, StopCircle, Save, Download, FileText, 
  History, Trash2, Eye, Sparkles, Clock, Target, AlertTriangle, 
  ChevronRight, Search, Star, Zap, Brain, Scale, Menu, RefreshCw
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useSSEAnalysis, type AnalysisResult } from '@/hooks/useSSEAnalysis';
import { AgentThinkingPanel } from '@/components/AgentThinkingPanel';
import { trpc } from '@/lib/trpc';

// 热门股票快捷选择
const POPULAR_STOCKS = [
  { code: '000001.SZ', name: '平安银行', market: 'cn' as const },
  { code: '600519.SH', name: '贵州茅台', market: 'cn' as const },
  { code: '000858.SZ', name: '五粮液', market: 'cn' as const },
  { code: '601318.SH', name: '中国平安', market: 'cn' as const },
  { code: '600036.SH', name: '招商银行', market: 'cn' as const },
  { code: '000333.SZ', name: '美的集团', market: 'cn' as const },
  { code: '002594.SZ', name: '比亚迪', market: 'cn' as const },
  { code: '600900.SH', name: '长江电力', market: 'cn' as const },
];

// 分析时间预估（分钟）
const ANALYSIS_TIME_ESTIMATES = {
  simple: { min: 0.5, max: 1 },
  multiAgent1: { min: 3, max: 5 },
  multiAgent2: { min: 5, max: 8 },
  multiAgent3: { min: 8, max: 12 },
};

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
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  
  const {
    isAnalyzing, 
    connectionStatus,
    progress, 
    result, 
    error, 
    agentThinking,
    startAnalysis, 
    cancelAnalysis,
    retryAnalysis,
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

  // 计算预估时间
  const estimatedTime = useMemo(() => {
    if (!useMultiAgent) return ANALYSIS_TIME_ESTIMATES.simple;
    switch (debateRounds) {
      case 1: return ANALYSIS_TIME_ESTIMATES.multiAgent1;
      case 2: return ANALYSIS_TIME_ESTIMATES.multiAgent2;
      case 3: return ANALYSIS_TIME_ESTIMATES.multiAgent3;
      default: return ANALYSIS_TIME_ESTIMATES.multiAgent2;
    }
  }, [useMultiAgent, debateRounds]);

  // 过滤历史记录
  const filteredHistory = useMemo(() => {
    if (!historyQuery.data?.data) return [];
    if (!searchQuery.trim()) return historyQuery.data.data;
    const query = searchQuery.toLowerCase();
    return historyQuery.data.data.filter((item: any) => 
      item.stockCode.toLowerCase().includes(query) ||
      (item.stockName && item.stockName.toLowerCase().includes(query))
    );
  }, [historyQuery.data, searchQuery]);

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

  const handleQuickSelect = (stock: typeof POPULAR_STOCKS[0]) => {
    setStockCode(stock.code);
    setMarket(stock.market);
    toast.success(`已选择 ${stock.name}`);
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
      const userInfo = localStorage.getItem('manus-runtime-user-info');
      const userId = userInfo ? JSON.parse(userInfo).id : null;
      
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

  // 格式化函数
  const getSentimentColor = (sentiment: string) => {
    const s = sentiment.toLowerCase();
    if (s.includes('bullish') || s.includes('看多')) return 'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:text-emerald-400';
    if (s.includes('bearish') || s.includes('看空')) return 'bg-rose-500/10 text-rose-600 border-rose-200 dark:text-rose-400';
    return 'bg-amber-500/10 text-amber-600 border-amber-200 dark:text-amber-400';
  };

  const getRecommendationColor = (rec: string) => {
    const r = rec.toLowerCase();
    if (r.includes('buy') || r.includes('买入')) return 'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:text-emerald-400';
    if (r.includes('sell') || r.includes('卖出')) return 'bg-rose-500/10 text-rose-600 border-rose-200 dark:text-rose-400';
    return 'bg-amber-500/10 text-amber-600 border-amber-200 dark:text-amber-400';
  };

  const getRiskColor = (risk: string) => {
    const r = risk.toLowerCase();
    if (r.includes('low') || r.includes('低')) return 'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:text-emerald-400';
    if (r.includes('high') || r.includes('高')) return 'bg-rose-500/10 text-rose-600 border-rose-200 dark:text-rose-400';
    return 'bg-amber-500/10 text-amber-600 border-amber-200 dark:text-amber-400';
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

  // 渲染结果概览卡片
  const renderResultOverview = (data: AnalysisResult | any, isHistory = false) => {
    const currentPrice = typeof data.currentPrice === 'string' ? parseFloat(data.currentPrice) : data.currentPrice;
    const priceChange = typeof data.priceChange === 'string' ? parseFloat(data.priceChange) : data.priceChange;
    const priceChangePercent = typeof data.priceChangePercent === 'string' ? parseFloat(data.priceChangePercent) : data.priceChangePercent;
    const isPositive = priceChange >= 0;
    
    return (
      <Card className="overflow-hidden">
        {/* 顶部渐变条 */}
        <div className={`h-1 ${
          data.recommendation?.toLowerCase().includes('buy') ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' :
          data.recommendation?.toLowerCase().includes('sell') ? 'bg-gradient-to-r from-rose-500 to-rose-400' :
          'bg-gradient-to-r from-amber-500 to-amber-400'
        }`} />
        
        <CardHeader className="pb-4 px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-xl sm:text-2xl font-bold truncate">{data.stockName}</CardTitle>
                <Badge variant="outline" className="font-mono text-xs sm:text-sm shrink-0">{data.stockCode}</Badge>
              </div>
              <CardDescription className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  {isHistory ? formatDate(data.createdAt) : data.timestamp?.toLocaleString()}
                </span>
                <span className="text-muted-foreground/50 hidden sm:inline">|</span>
                <span className="flex items-center gap-1">
                  <Brain className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  {data.llmProvider === 'deepseek' ? 'DeepSeek' : '通义千问'}
                </span>
                {(data.multiAgentDetails || data.useMultiAgent) && (
                  <>
                    <span className="text-muted-foreground/50 hidden sm:inline">|</span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      {data.debateRounds || data.multiAgentDetails?.debateRounds?.length || 2} 轮辩论
                    </span>
                  </>
                )}
              </CardDescription>
            </div>
            
            {/* 价格信息 */}
            <div className="text-left sm:text-right shrink-0">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight">
                ¥{currentPrice?.toFixed(2)}
              </div>
              <div className={`flex items-center sm:justify-end gap-1 text-sm font-medium ${
                isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}>
                {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                {isPositive ? '+' : ''}{priceChange?.toFixed(2)} ({isPositive ? '+' : ''}{priceChangePercent?.toFixed(2)}%)
              </div>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6 px-4 sm:px-6">
          {/* 核心指标卡片 - 移动端 2x2，桌面端 4 列 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
            <div className="relative overflow-hidden rounded-lg sm:rounded-xl bg-gradient-to-br from-muted/50 to-muted p-3 sm:p-4 transition-all hover:shadow-md">
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground mb-1.5 sm:mb-2">
                <Target className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                市场情绪
              </div>
              <Badge variant="outline" className={`text-xs sm:text-sm font-semibold ${getSentimentColor(data.sentiment || '')}`}>
                {formatSentiment(data.sentiment || '')}
              </Badge>
            </div>
            
            <div className="relative overflow-hidden rounded-lg sm:rounded-xl bg-gradient-to-br from-muted/50 to-muted p-3 sm:p-4 transition-all hover:shadow-md">
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground mb-1.5 sm:mb-2">
                <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                投资建议
              </div>
              <Badge variant="outline" className={`text-xs sm:text-sm font-semibold ${getRecommendationColor(data.recommendation || '')}`}>
                {formatRecommendation(data.recommendation || '')}
              </Badge>
            </div>
            
            <div className="relative overflow-hidden rounded-lg sm:rounded-xl bg-gradient-to-br from-muted/50 to-muted p-3 sm:p-4 transition-all hover:shadow-md">
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground mb-1.5 sm:mb-2">
                <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                风险等级
              </div>
              <Badge variant="outline" className={`text-xs sm:text-sm font-semibold ${getRiskColor(data.riskLevel || '')}`}>
                {formatRisk(data.riskLevel || '')}
              </Badge>
            </div>
            
            <div className="relative overflow-hidden rounded-lg sm:rounded-xl bg-gradient-to-br from-muted/50 to-muted p-3 sm:p-4 transition-all hover:shadow-md">
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground mb-1.5 sm:mb-2">
                <Scale className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                置信度
              </div>
              <div className="flex items-center gap-2">
                <div className="text-lg sm:text-2xl font-bold">{data.confidence}%</div>
                <div className="flex-1 hidden sm:block">
                  <Progress value={data.confidence} className="h-2" />
                </div>
              </div>
            </div>
          </div>

          {/* 操作按钮 - 移动端全宽 */}
          <div className="flex flex-col sm:flex-row gap-2">
            {!isHistory && (
              <Button 
                variant="default" 
                size="sm" 
                onClick={handleSaveResult} 
                disabled={saveAnalysisMutation.isPending}
                className="gap-2 w-full sm:w-auto min-h-[44px] sm:min-h-0"
              >
                {saveAnalysisMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                保存到历史
              </Button>
            )}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={isHistory ? () => handleExportHistoryMarkdown(data.id) : handleExportMarkdown}
              className="gap-2 w-full sm:w-auto min-h-[44px] sm:min-h-0"
            >
              <Download className="h-4 w-4" />
              导出报告
            </Button>
          </div>

          {/* 关键要点 */}
          {(data.keyPoints?.length > 0) && (
            <div className="space-y-3">
              <h4 className="font-semibold flex items-center gap-2 text-sm">
                <CheckCircle className="h-4 w-4 text-emerald-500" />
                关键要点
              </h4>
              <div className="grid gap-2">
                {data.keyPoints.map((point: string, index: number) => (
                  <div 
                    key={index} 
                    className="flex items-start gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-shrink-0 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-medium">
                      {index + 1}
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{point}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 详细分析标签页 */}
          <Tabs defaultValue="details" className="w-full">
            <TabsList className="w-full grid grid-cols-3 h-auto">
              <TabsTrigger value="details" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2 sm:py-1.5">
                <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden xs:inline">详细</span>分析
              </TabsTrigger>
              {(data.multiAgentDetails || data.useMultiAgent) && (
                <>
                  <TabsTrigger value="agents" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2 sm:py-1.5">
                    <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    智能体
                  </TabsTrigger>
                  <TabsTrigger value="debate" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2 sm:py-1.5">
                    <Scale className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="hidden xs:inline">多空</span>辩论
                  </TabsTrigger>
                </>
              )}
            </TabsList>
            
            <TabsContent value="details" className="mt-4">
              <ScrollArea className="h-[300px] sm:h-[400px] pr-4">
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <div className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed">{data.analysis || data.fullAnalysis}</div>
                </div>
              </ScrollArea>
            </TabsContent>

            {(data.multiAgentDetails || data.useMultiAgent) && (
              <>
                <TabsContent value="agents" className="mt-4">
                  <ScrollArea className="h-[300px] sm:h-[400px] pr-4">
                    <Accordion type="multiple" className="w-full space-y-2">
                      {(data.multiAgentDetails?.marketAnalysis || data.marketAnalysis) && (
                        <AccordionItem value="market" className="border rounded-lg px-3 sm:px-4">
                          <AccordionTrigger className="text-xs sm:text-sm hover:no-underline py-3">
                            <div className="flex items-center gap-2">
                              <div className="p-1 sm:p-1.5 rounded-md bg-blue-500/10">
                                <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-500" />
                              </div>
                              市场分析师
                            </div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-xs sm:text-sm text-muted-foreground whitespace-pre-wrap pl-6 sm:pl-8">{data.multiAgentDetails?.marketAnalysis || data.marketAnalysis}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}
                      
                      {(data.multiAgentDetails?.fundamentalsAnalysis || data.fundamentalAnalysis) && (
                        <AccordionItem value="fundamentals" className="border rounded-lg px-3 sm:px-4">
                          <AccordionTrigger className="text-xs sm:text-sm hover:no-underline py-3">
                            <div className="flex items-center gap-2">
                              <div className="p-1 sm:p-1.5 rounded-md bg-purple-500/10">
                                <BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-purple-500" />
                              </div>
                              基本面分析师
                            </div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-xs sm:text-sm text-muted-foreground whitespace-pre-wrap pl-6 sm:pl-8">{data.multiAgentDetails?.fundamentalsAnalysis || data.fundamentalAnalysis}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}
                      
                      {(data.multiAgentDetails?.newsAnalysis || data.newsAnalysis) && (
                        <AccordionItem value="news" className="border rounded-lg px-3 sm:px-4">
                          <AccordionTrigger className="text-xs sm:text-sm hover:no-underline py-3">
                            <div className="flex items-center gap-2">
                              <div className="p-1 sm:p-1.5 rounded-md bg-amber-500/10">
                                <MessageSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-500" />
                              </div>
                              新闻分析师
                            </div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-xs sm:text-sm text-muted-foreground whitespace-pre-wrap pl-6 sm:pl-8">{data.multiAgentDetails?.newsAnalysis || data.newsAnalysis}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}

                      {(data.multiAgentDetails?.socialAnalysis || data.socialAnalysis) && (
                        <AccordionItem value="social" className="border rounded-lg px-3 sm:px-4">
                          <AccordionTrigger className="text-xs sm:text-sm hover:no-underline py-3">
                            <div className="flex items-center gap-2">
                              <div className="p-1 sm:p-1.5 rounded-md bg-pink-500/10">
                                <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-pink-500" />
                              </div>
                              社交媒体分析师
                            </div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-xs sm:text-sm text-muted-foreground whitespace-pre-wrap pl-6 sm:pl-8">{data.multiAgentDetails?.socialAnalysis || data.socialAnalysis}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}
                      
                      {(data.multiAgentDetails?.riskAssessment || data.riskAssessment) && (
                        <AccordionItem value="risk" className="border rounded-lg px-3 sm:px-4">
                          <AccordionTrigger className="text-xs sm:text-sm hover:no-underline py-3">
                            <div className="flex items-center gap-2">
                              <div className="p-1 sm:p-1.5 rounded-md bg-red-500/10">
                                <Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-red-500" />
                              </div>
                              风控经理
                            </div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-xs sm:text-sm text-muted-foreground whitespace-pre-wrap pl-6 sm:pl-8">{formatDetailValue(data.multiAgentDetails?.riskAssessment || data.riskAssessment)}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}

                      {(data.multiAgentDetails?.managerDecision || data.researchDecision) && (
                        <AccordionItem value="manager" className="border rounded-lg px-3 sm:px-4">
                          <AccordionTrigger className="text-xs sm:text-sm hover:no-underline py-3">
                            <div className="flex items-center gap-2">
                              <div className="p-1 sm:p-1.5 rounded-md bg-indigo-500/10">
                                <Brain className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-indigo-500" />
                              </div>
                              研究经理决策
                            </div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-xs sm:text-sm text-muted-foreground whitespace-pre-wrap pl-6 sm:pl-8">{data.multiAgentDetails?.managerDecision || data.researchDecision}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}

                      {(data.multiAgentDetails?.tradingPlan || data.tradingPlan) && (
                        <AccordionItem value="trading" className="border rounded-lg px-3 sm:px-4">
                          <AccordionTrigger className="text-xs sm:text-sm hover:no-underline py-3">
                            <div className="flex items-center gap-2">
                              <div className="p-1 sm:p-1.5 rounded-md bg-emerald-500/10">
                                <Target className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-500" />
                              </div>
                              交易计划
                            </div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-xs sm:text-sm text-muted-foreground whitespace-pre-wrap pl-6 sm:pl-8">{formatDetailValue(data.multiAgentDetails?.tradingPlan || data.tradingPlan)}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}
                    </Accordion>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="debate" className="mt-4">
                  <ScrollArea className="h-[300px] sm:h-[400px] pr-4">
                    <div className="space-y-4">
                      {/* 多空对比 - 移动端单列 */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                        {(data.multiAgentDetails?.bullArguments || data.bullAnalysis) && (
                          <div className="p-3 sm:p-4 rounded-lg sm:rounded-xl bg-emerald-500/5 border border-emerald-200/50 dark:border-emerald-800/50">
                            <h4 className="font-semibold text-emerald-700 dark:text-emerald-400 mb-2 sm:mb-3 flex items-center gap-2 text-sm">
                              <TrendingUp className="h-4 w-4" />
                              多头研究员
                            </h4>
                            <div className="text-xs sm:text-sm text-emerald-600/80 dark:text-emerald-400/80 whitespace-pre-wrap leading-relaxed">
                              {typeof (data.multiAgentDetails?.bullArguments || data.bullAnalysis) === 'string' 
                                ? (data.multiAgentDetails?.bullArguments || data.bullAnalysis)
                                : formatDetailValue(data.multiAgentDetails?.bullArguments || data.bullAnalysis)}
                            </div>
                          </div>
                        )}

                        {(data.multiAgentDetails?.bearArguments || data.bearAnalysis) && (
                          <div className="p-3 sm:p-4 rounded-lg sm:rounded-xl bg-rose-500/5 border border-rose-200/50 dark:border-rose-800/50">
                            <h4 className="font-semibold text-rose-700 dark:text-rose-400 mb-2 sm:mb-3 flex items-center gap-2 text-sm">
                              <TrendingDown className="h-4 w-4" />
                              空头研究员
                            </h4>
                            <div className="text-xs sm:text-sm text-rose-600/80 dark:text-rose-400/80 whitespace-pre-wrap leading-relaxed">
                              {typeof (data.multiAgentDetails?.bearArguments || data.bearAnalysis) === 'string'
                                ? (data.multiAgentDetails?.bearArguments || data.bearAnalysis)
                                : formatDetailValue(data.multiAgentDetails?.bearArguments || data.bearAnalysis)}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 辩论记录 */}
                      {((data.multiAgentDetails?.debateRounds || data.debateHistory) && (data.multiAgentDetails?.debateRounds || data.debateHistory).length > 0) && (
                        <div className="space-y-3">
                          <h4 className="font-semibold flex items-center gap-2 text-sm">
                            <MessageSquare className="h-4 w-4" />
                            辩论记录
                          </h4>
                          {(data.multiAgentDetails?.debateRounds || data.debateHistory).map((round: any, index: number) => (
                            <div key={index} className="border rounded-lg sm:rounded-xl p-3 sm:p-4 space-y-3">
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary" className="text-xs">第 {round.round} 轮</Badge>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3">
                                <div className="p-2 sm:p-3 bg-emerald-500/5 rounded-lg">
                                  <div className="font-medium text-emerald-700 dark:text-emerald-400 mb-1 sm:mb-2 text-xs sm:text-sm flex items-center gap-1">
                                    <TrendingUp className="h-3 w-3 sm:h-3.5 sm:w-3.5" />多头
                                  </div>
                                  <div className="text-xs sm:text-sm text-emerald-600/80 dark:text-emerald-400/80 whitespace-pre-wrap">{round.bullArgument}</div>
                                </div>
                                <div className="p-2 sm:p-3 bg-rose-500/5 rounded-lg">
                                  <div className="font-medium text-rose-700 dark:text-rose-400 mb-1 sm:mb-2 text-xs sm:text-sm flex items-center gap-1">
                                    <TrendingDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />空头
                                  </div>
                                  <div className="text-xs sm:text-sm text-rose-600/80 dark:text-rose-400/80 whitespace-pre-wrap">{round.bearArgument}</div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>
              </>
            )}
          </Tabs>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'analyze' | 'history')}>
        <TabsList className="grid w-full grid-cols-2 max-w-md h-11 sm:h-10">
          <TabsTrigger value="analyze" className="flex items-center gap-2 text-sm">
            <BarChart3 className="h-4 w-4" />
            分析
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2 text-sm">
            <History className="h-4 w-4" />
            历史记录
            {historyQuery.data?.total ? (
              <Badge variant="secondary" className="ml-1 text-xs">{historyQuery.data.total}</Badge>
            ) : null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="analyze" className="space-y-4 sm:space-y-6 mt-4 sm:mt-6">
          {/* 分析配置卡片 */}
          <Card className="overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-primary via-primary/80 to-primary/60" />
            <CardHeader className="pb-4 px-4 sm:px-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                    <Sparkles className="h-5 w-5 text-primary" />
                    股票分析
                  </CardTitle>
                  <CardDescription className="mt-1 text-xs sm:text-sm">
                    {useMultiAgent 
                      ? '多智能体协作分析，包含市场、基本面、新闻、社交媒体分析及多空辩论'
                      : '单一 LLM 快速分析，适合快速了解股票概况'
                    }
                  </CardDescription>
                </div>
                {/* 预估时间 */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted text-xs sm:text-sm self-start sm:self-auto">
                      <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        约 {estimatedTime.min}-{estimatedTime.max} 分钟
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>预估分析时间，实际时间可能因网络和 API 响应速度而异</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4 sm:space-y-6 px-4 sm:px-6">
              {/* 热门股票快捷选择 */}
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Star className="h-4 w-4 text-amber-500" />
                  热门股票
                </label>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {POPULAR_STOCKS.map((stock) => (
                    <Button
                      key={stock.code}
                      variant={stockCode === stock.code ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleQuickSelect(stock)}
                      disabled={isAnalyzing}
                      className="text-xs h-8 sm:h-9 px-2.5 sm:px-3 min-w-[60px]"
                    >
                      {stock.name}
                    </Button>
                  ))}
                </div>
              </div>

              {/* 输入区域 - 移动端单列 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">股票代码</label>
                  <Input
                    placeholder="例如: 000001.SZ"
                    value={stockCode}
                    onChange={(e) => setStockCode(e.target.value.toUpperCase())}
                    disabled={isAnalyzing}
                    className="font-mono h-11 sm:h-10"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">市场</label>
                  <Select value={market} onValueChange={(v) => setMarket(v as 'cn' | 'hk' | 'us')} disabled={isAnalyzing}>
                    <SelectTrigger className="h-11 sm:h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cn">🇨🇳 A股</SelectItem>
                      <SelectItem value="hk">🇭🇰 港股</SelectItem>
                      <SelectItem value="us">🇺🇸 美股</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">LLM 提供商</label>
                  <Select value={llmProvider} onValueChange={(v) => setLlmProvider(v as 'deepseek' | 'dashscope')} disabled={isAnalyzing}>
                    <SelectTrigger className="h-11 sm:h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="deepseek">DeepSeek</SelectItem>
                      <SelectItem value="dashscope">通义千问</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">分析模式</label>
                  <div className="flex items-center space-x-2 h-11 sm:h-10 px-3 rounded-md border bg-background">
                    <Switch id="multi-agent" checked={useMultiAgent} onCheckedChange={setUseMultiAgent} disabled={isAnalyzing} />
                    <Label htmlFor="multi-agent" className="flex items-center gap-1 cursor-pointer text-sm">
                      <Users className="h-4 w-4" />
                      多智能体
                    </Label>
                  </div>
                </div>
              </div>
              
              {/* 辩论轮数配置 */}
              {useMultiAgent && (
                <div className="space-y-3 p-3 sm:p-4 rounded-lg sm:rounded-xl bg-gradient-to-br from-muted/50 to-muted border">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <Scale className="h-4 w-4" />
                      辩论轮数
                    </label>
                    <Badge variant="secondary">{debateRounds} 轮</Badge>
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
                    <span className="flex items-center gap-1"><Zap className="h-3 w-3" />1 轮</span>
                    <span>2 轮</span>
                    <span className="flex items-center gap-1"><Brain className="h-3 w-3" />3 轮</span>
                  </div>
                </div>
              )}
              
              {/* 开始分析按钮 - 移动端优化 */}
              <div className="flex flex-col sm:flex-row gap-2">
                <Button 
                  onClick={handleAnalyze} 
                  disabled={isAnalyzing} 
                  className="flex-1 h-12 sm:h-12 text-base gap-2"
                  size="lg"
                >
                  {isAnalyzing ? (
                    <><Loader2 className="h-5 w-5 animate-spin" />分析中...</>
                  ) : (
                    <>{useMultiAgent ? <Users className="h-5 w-5" /> : <Zap className="h-5 w-5" />}开始分析</>
                  )}
                </Button>
                {isAnalyzing && (
                  <Button variant="outline" onClick={handleCancel} size="lg" className="h-12 sm:h-12 w-full sm:w-auto">
                    <StopCircle className="mr-2 h-5 w-5" />取消
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 分析进度卡片 */}
          {isAnalyzing && (
            <Card className="overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 animate-pulse" />
              <CardHeader className="pb-2 px-4 sm:px-6">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                    <div className="relative">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      <div className="absolute inset-0 h-5 w-5 animate-ping opacity-20 bg-primary rounded-full" />
                    </div>
                    分析进度
                  </CardTitle>
                  {/* 分析模式指示器 */}
                  <Badge variant={useMultiAgent ? "default" : "secondary"} className="text-xs">
                    {useMultiAgent ? (
                      <><Users className="h-3 w-3 mr-1" />多智能体模式</>
                    ) : (
                      <><Zap className="h-3 w-3 mr-1" />简单模式</>
                    )}
                  </Badge>
                </div>
                {/* 连接状态指示 */}
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                  <div className={`h-2 w-2 rounded-full ${
                    connectionStatus === 'connected' ? 'bg-emerald-500 animate-pulse' :
                    connectionStatus === 'connecting' ? 'bg-yellow-500 animate-pulse' :
                    connectionStatus === 'error' ? 'bg-red-500' :
                    'bg-gray-500'
                  }`} />
                  <span>{
                    connectionStatus === 'connected' ? '实时连接中' :
                    connectionStatus === 'connecting' ? '正在连接...' :
                    connectionStatus === 'error' ? '连接异常' :
                    '未连接'
                  }</span>
                  {useMultiAgent && connectionStatus === 'connected' && <span>· {debateRounds} 轮辩论</span>}
                </div>
              </CardHeader>
              <CardContent className="space-y-4 px-4 sm:px-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span className="text-muted-foreground truncate mr-2">{progress.message}</span>
                    <span className="font-medium shrink-0">{progress.progress}%</span>
                  </div>
                  <Progress value={progress.progress} className="h-2" />
                </div>
                
                {progress.completedAgents.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs sm:text-sm font-medium">已完成的智能体</div>
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {progress.completedAgents.map((agent, index) => (
                        <Badge key={index} variant="secondary" className="flex items-center gap-1 text-xs animate-in fade-in slide-in-from-left-2">
                          <CheckCircle className="h-3 w-3 text-emerald-500" />{agent}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* 智能体思考过程展示 */}
                {agentThinking.size > 0 && (
                  <div className="space-y-2">
                    {Array.from(agentThinking.entries()).map(([agentName, content]) => (
                      <AgentThinkingPanel
                        key={agentName}
                        agentName={agentName}
                        content={content}
                        isActive={progress.currentAgent === agentName}
                      />
                    ))}
                  </div>
                )}

                {progress.currentAgent && (
                  <div className="flex items-center gap-2 text-xs sm:text-sm p-2.5 sm:p-3 rounded-lg bg-muted/50">
                    <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
                    <span className="text-muted-foreground">当前:</span>
                    <span className="font-medium truncate">{progress.currentAgent}</span>
                  </div>
                )}

                {progress.debateRounds > 0 && (
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                    <Scale className="h-4 w-4" />
                    辩论轮次: {progress.debateRounds}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* 错误提示 */}
          {error && !isAnalyzing && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-sm flex items-center justify-between gap-4">
                <span>{error}</span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={retryAnalysis}
                  className="shrink-0 border-destructive/50 hover:bg-destructive/10"
                >
                  <RefreshCw className="h-3 w-3 mr-1" />
                  重试
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* 分析结果 */}
          {result && renderResultOverview(result)}
        </TabsContent>

        {/* 历史记录标签页 */}
        <TabsContent value="history" className="space-y-4 sm:space-y-6 mt-4 sm:mt-6">
          <Card>
            <CardHeader className="pb-4 px-4 sm:px-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                    <History className="h-5 w-5" />
                    分析历史记录
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    查看和管理您的历史分析记录
                  </CardDescription>
                </div>
                {/* 搜索框 - 移动端可折叠 */}
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="搜索股票代码或名称..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-11 sm:h-10"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-4 sm:px-6">
              {historyQuery.isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                    <FileText className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground" />
                  </div>
                  <h3 className="font-medium text-base sm:text-lg mb-2">
                    {searchQuery ? '未找到匹配的记录' : '暂无分析历史记录'}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {searchQuery ? '尝试使用其他关键词搜索' : '完成分析后点击"保存到历史"即可保存'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredHistory.map((item: any) => (
                    <div 
                      key={item.id} 
                      className={`group flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 rounded-lg sm:rounded-xl border cursor-pointer transition-all duration-200 gap-3 ${
                        selectedHistoryId === item.id 
                          ? 'bg-primary/5 border-primary shadow-sm' 
                          : 'hover:bg-muted/50 hover:border-muted-foreground/20'
                      }`}
                      onClick={() => setSelectedHistoryId(item.id)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="font-semibold truncate text-sm sm:text-base">{item.stockName || item.stockCode}</span>
                          <Badge variant="outline" className="text-xs font-mono shrink-0">{item.stockCode}</Badge>
                          {item.useMultiAgent && (
                            <Badge variant="secondary" className="text-xs shrink-0 hidden sm:flex">
                              <Users className="h-3 w-3 mr-1" />多智能体
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                            {formatDate(item.createdAt)}
                          </span>
                          <span className="text-muted-foreground/50 hidden sm:inline">|</span>
                          <span className="flex items-center gap-1">
                            <Brain className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                            {item.llmProvider === 'deepseek' ? 'DeepSeek' : '通义千问'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4">
                        <div className="text-left sm:text-right">
                          <Badge variant="outline" className={`text-xs ${getRecommendationColor(item.recommendation || '')}`}>
                            {formatRecommendation(item.recommendation || '')}
                          </Badge>
                          <div className="text-xs text-muted-foreground mt-1">
                            置信度: {item.confidence}%
                          </div>
                        </div>
                        {/* 操作按钮 - 移动端始终显示 */}
                        <div className="flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-9 w-9 sm:h-8 sm:w-8"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedHistoryId(item.id);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-9 w-9 sm:h-8 sm:w-8"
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
                            className="h-9 w-9 sm:h-8 sm:w-8 text-destructive hover:text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              setHistoryToDelete(item.id);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <ChevronRight className={`h-5 w-5 text-muted-foreground transition-transform hidden sm:block ${
                          selectedHistoryId === item.id ? 'rotate-90' : ''
                        }`} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 历史详情 */}
          {selectedHistoryId && historyDetailQuery.data?.data && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
              {renderResultOverview(historyDetailQuery.data.data, true)}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* 删除确认对话框 */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-[90vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              确认删除
            </DialogTitle>
            <DialogDescription>
              确定要删除这条分析记录吗？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <DialogClose asChild>
              <Button variant="outline" className="w-full sm:w-auto">取消</Button>
            </DialogClose>
            <Button variant="destructive" onClick={handleDeleteHistory} disabled={deleteHistoryMutation.isPending} className="w-full sm:w-auto">
              {deleteHistoryMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
