import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Loader2, TrendingUp, TrendingDown, CheckCircle, Users, MessageSquare, Shield, BarChart3, StopCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Progress } from '@/components/ui/progress';
import { useSSEAnalysis } from '@/hooks/useSSEAnalysis';

export default function Analysis() {
  const [stockCode, setStockCode] = useState('000001.SZ');
  const [market, setMarket] = useState<'cn' | 'hk' | 'us'>('cn');
  const [llmProvider, setLlmProvider] = useState<'deepseek' | 'dashscope'>('deepseek');
  const [useMultiAgent, setUseMultiAgent] = useState(true);
  
  const { 
    isAnalyzing, 
    progress, 
    result, 
    error, 
    startAnalysis, 
    cancelAnalysis 
  } = useSSEAnalysis();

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
    });
  };

  const handleCancel = () => {
    cancelAnalysis();
    toast.info('分析已取消');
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

  return (
    <div className="space-y-6">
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

      {result && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl">{result.stockName} ({result.stockCode})</CardTitle>
                <CardDescription>
                  分析时间: {result.timestamp.toLocaleString()} | 
                  LLM: {result.llmProvider === 'deepseek' ? 'DeepSeek' : '通义千问'}
                  {result.multiAgentDetails && ' | 多智能体分析'}
                </CardDescription>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">¥{result.currentPrice.toFixed(2)}</div>
                <div className={`text-sm ${result.priceChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {result.priceChange >= 0 ? '+' : ''}{result.priceChange.toFixed(2)} 
                  ({result.priceChangePercent >= 0 ? '+' : ''}{result.priceChangePercent.toFixed(2)}%)
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">情绪</div>
                <Badge variant="outline" className={getSentimentColor(result.sentiment)}>
                  {formatSentiment(result.sentiment)}
                </Badge>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">建议</div>
                <Badge variant="outline" className={getRecommendationColor(result.recommendation)}>
                  {formatRecommendation(result.recommendation)}
                </Badge>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">风险</div>
                <Badge variant="outline" className={getRiskColor(result.riskLevel)}>
                  {formatRisk(result.riskLevel)}
                </Badge>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">置信度</div>
                <div className="text-lg font-semibold">{result.confidence}%</div>
              </div>
            </div>

            <Tabs defaultValue="summary" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="summary">分析摘要</TabsTrigger>
                <TabsTrigger value="details">详细分析</TabsTrigger>
                {result.multiAgentDetails && (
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
                      {result.keyPoints.map((point, index) => (<li key={index}>{point}</li>))}
                    </ul>
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="details" className="mt-4">
                <ScrollArea className="h-[400px] pr-4">
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <div className="whitespace-pre-wrap text-sm">{result.analysis}</div>
                  </div>
                </ScrollArea>
              </TabsContent>

              {result.multiAgentDetails && (
                <>
                  <TabsContent value="agents" className="mt-4">
                    <Accordion type="multiple" className="w-full">
                      {result.multiAgentDetails.marketAnalysis && (
                        <AccordionItem value="market">
                          <AccordionTrigger className="text-sm">
                            <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4" />市场分析师</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-sm text-muted-foreground whitespace-pre-wrap">{result.multiAgentDetails.marketAnalysis}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}
                      
                      {result.multiAgentDetails.fundamentalsAnalysis && (
                        <AccordionItem value="fundamentals">
                          <AccordionTrigger className="text-sm">
                            <div className="flex items-center gap-2"><BarChart3 className="h-4 w-4" />基本面分析师</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-sm text-muted-foreground whitespace-pre-wrap">{result.multiAgentDetails.fundamentalsAnalysis}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}
                      
                      {result.multiAgentDetails.newsAnalysis && (
                        <AccordionItem value="news">
                          <AccordionTrigger className="text-sm">
                            <div className="flex items-center gap-2"><MessageSquare className="h-4 w-4" />新闻分析师</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-sm text-muted-foreground whitespace-pre-wrap">{result.multiAgentDetails.newsAnalysis}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}

                      {result.multiAgentDetails.socialAnalysis && (
                        <AccordionItem value="social">
                          <AccordionTrigger className="text-sm">
                            <div className="flex items-center gap-2"><Users className="h-4 w-4" />社交媒体分析师</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-sm text-muted-foreground whitespace-pre-wrap">{result.multiAgentDetails.socialAnalysis}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}
                      
                      {result.multiAgentDetails.riskAssessment && (
                        <AccordionItem value="risk">
                          <AccordionTrigger className="text-sm">
                            <div className="flex items-center gap-2"><Shield className="h-4 w-4" />风控经理</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-sm text-muted-foreground whitespace-pre-wrap">{formatDetailValue(result.multiAgentDetails.riskAssessment)}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}

                      {result.multiAgentDetails.managerDecision && (
                        <AccordionItem value="manager">
                          <AccordionTrigger className="text-sm">
                            <div className="flex items-center gap-2"><Users className="h-4 w-4" />研究经理决策</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-sm text-muted-foreground whitespace-pre-wrap">{result.multiAgentDetails.managerDecision}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}

                      {result.multiAgentDetails.tradingPlan && (
                        <AccordionItem value="trading">
                          <AccordionTrigger className="text-sm">
                            <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4" />交易计划</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="text-sm text-muted-foreground whitespace-pre-wrap">{formatDetailValue(result.multiAgentDetails.tradingPlan)}</div>
                          </AccordionContent>
                        </AccordionItem>
                      )}
                    </Accordion>
                  </TabsContent>

                  <TabsContent value="debate" className="mt-4">
                    <div className="space-y-4">
                      {result.multiAgentDetails.bullArguments && (
                        <div className="p-4 bg-green-500/5 border border-green-200 rounded-lg">
                          <h4 className="font-medium text-green-700 mb-2 flex items-center gap-2">
                            <TrendingUp className="h-4 w-4" />多头研究员论点
                          </h4>
                          <div className="text-sm text-green-600 whitespace-pre-wrap">
                            {typeof result.multiAgentDetails.bullArguments === 'string' 
                              ? result.multiAgentDetails.bullArguments
                              : formatDetailValue(result.multiAgentDetails.bullArguments)}
                          </div>
                        </div>
                      )}

                      {result.multiAgentDetails.bearArguments && (
                        <div className="p-4 bg-red-500/5 border border-red-200 rounded-lg">
                          <h4 className="font-medium text-red-700 mb-2 flex items-center gap-2">
                            <TrendingDown className="h-4 w-4" />空头研究员论点
                          </h4>
                          <div className="text-sm text-red-600 whitespace-pre-wrap">
                            {typeof result.multiAgentDetails.bearArguments === 'string'
                              ? result.multiAgentDetails.bearArguments
                              : formatDetailValue(result.multiAgentDetails.bearArguments)}
                          </div>
                        </div>
                      )}

                      {result.multiAgentDetails.debateRounds && result.multiAgentDetails.debateRounds.length > 0 && (
                        <div className="space-y-3">
                          <h4 className="font-medium flex items-center gap-2">
                            <MessageSquare className="h-4 w-4" />辩论记录
                          </h4>
                          {result.multiAgentDetails.debateRounds.map((round, index) => (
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

            {result.usage && (
              <div className="mt-4 pt-4 border-t text-xs text-muted-foreground">
                Token 使用: 提示词 {result.usage.promptTokens} | 
                生成 {result.usage.completionTokens} | 
                总计 {result.usage.totalTokens}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
