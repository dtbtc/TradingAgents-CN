import { useState, useEffect } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Eye, EyeOff, Check, AlertCircle, ExternalLink, Loader2, Trash2, ArrowLeft } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';

interface APIConfigProps {
  onBack?: () => void;
}

export default function APIConfig({ onBack }: APIConfigProps = {}) {
  const { user, isAuthenticated } = useAuth();
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [formData, setFormData] = useState({
    deepseekKey: '',
    deepseekUrl: 'https://api.deepseek.com',
    dashscopeKey: '',
    tushareToken: '',
    xuntouKey: '',
    xuntouEnabled: false,
    xuntouPriority: 1,
    akshareEnabled: true,
    baostockEnabled: true,
  });

  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});
  const [testResults, setTestResults] = useState<Record<string, any>>({});

  // 获取配置
  const getConfigMutation = trpc.apiConfig.getConfig.useQuery();
  const saveConfigMutation = trpc.apiConfig.saveConfig.useMutation();
  const updateKeyMutation = trpc.apiConfig.updateKey.useMutation();
  const deleteKeyMutation = trpc.apiConfig.deleteKey.useMutation();

  // 初始化加载配置
  useEffect(() => {
    const loadConfig = async () => {
      try {
        if (getConfigMutation.data?.data) {
          setFormData(prev => ({
            ...prev,
            ...getConfigMutation.data.data,
          }));
        }
      } catch (error) {
        console.error('加载配置失败:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadConfig();
  }, [getConfigMutation.data]);

  const toggleShowKey = (key: string) => {
    setShowKeys(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = async (section: string) => {
    setIsSaving(true);
    try {
      const result = await saveConfigMutation.mutateAsync({
        deepseekKey: formData.deepseekKey || undefined,
        deepseekUrl: formData.deepseekUrl,
        dashscopeKey: formData.dashscopeKey || undefined,
        tushareToken: formData.tushareToken || undefined,
        akshareEnabled: formData.akshareEnabled,
        baostockEnabled: formData.baostockEnabled,
      });

      if (result.success) {
        setSavedKeys(prev => ({
          ...prev,
          [section]: true,
        }));

        // testResults 已移除，使用单独的测试连接功能

        toast.success(`${section} 配置已保存`);

        // 3 秒后清除成功标记
        setTimeout(() => {
          setSavedKeys(prev => ({
            ...prev,
            [section]: false,
          }));
        }, 3000);
      } else {
        toast.error(result.message || '保存失败');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存失败，请重试');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteKey = async (keyType: 'deepseek' | 'dashscope' | 'tushare' | 'xuntou') => {
    try {
      await deleteKeyMutation.mutateAsync({ keyType });
      
      // 清空对应的输入框
      switch (keyType) {
        case 'deepseek':
          setFormData(prev => ({ ...prev, deepseekKey: '' }));
          break;
        case 'dashscope':
          setFormData(prev => ({ ...prev, dashscopeKey: '' }));
          break;
        case 'tushare':
          setFormData(prev => ({ ...prev, tushareToken: '' }));
          break;
        case 'xuntou':
          setFormData(prev => ({ ...prev, xuntouKey: '' }));
          break;
      }

      toast.success(`${keyType} 密钥已删除`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除失败');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8">
          <p className="text-muted-foreground">请先登录</p>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">加载配置中...</p>
        </div>
      </div>
    );
  }

  const isDeepseekConfigured = formData.deepseekKey.length > 0;
  const isDashscopeConfigured = formData.dashscopeKey.length > 0;
  const isTushareConfigured = formData.tushareToken.length > 0;
  const isXuntouConfigured = formData.xuntouKey.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary py-6 sm:py-12">
      <div className="container mx-auto px-3 sm:px-4 max-w-4xl">
        <div className="mb-6 sm:mb-8">
          {onBack && (
            <div className="mb-4">
              <Button
                variant="outline"
                size="sm"
                onClick={onBack}
                className="gap-2 h-10 sm:h-9"
              >
                <ArrowLeft className="w-4 h-4" />
                返回分析
              </Button>
            </div>
          )}
          <h1 className="text-2xl sm:text-4xl font-bold text-foreground mb-2">API 配置</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            配置您的 LLM 提供商和数据源，以启用完整的分析功能
          </p>
        </div>

        <Tabs defaultValue="llm" className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-11 sm:h-10">
            <TabsTrigger value="llm">LLM 配置</TabsTrigger>
            <TabsTrigger value="data">数据源配置</TabsTrigger>
          </TabsList>

          {/* LLM 配置 */}
          <TabsContent value="llm" className="space-y-4 sm:space-y-6">
            {/* DeepSeek 配置 */}
            <Card className="p-4 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-0 mb-4 sm:mb-6">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-foreground">DeepSeek</h2>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    用于快速分析的国产大模型
                  </p>
                </div>
                {isDeepseekConfigured && (
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 self-start">
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">已配置</span>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    API Key
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type={showKeys['deepseek'] ? 'text' : 'password'}
                      placeholder="sk-xxxxxxxxxxxxx"
                      value={formData.deepseekKey}
                      onChange={(e) => handleInputChange('deepseekKey', e.target.value)}
                      disabled={isSaving}
                      className="flex-1 h-11 sm:h-10"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleShowKey('deepseek')}
                      disabled={!formData.deepseekKey}
                      className="h-11 w-11 sm:h-10 sm:w-10"
                    >
                      {showKeys['deepseek'] ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                    {isDeepseekConfigured && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDeleteKey('deepseek')}
                        disabled={isSaving}
                        className="text-destructive hover:text-destructive h-11 w-11 sm:h-10 sm:w-10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    从 <a href="https://www.deepseek.com/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">DeepSeek 官网</a> 获取
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    API 端点
                  </label>
                  <Input
                    type="text"
                    placeholder="https://api.deepseek.com"
                    value={formData.deepseekUrl}
                    onChange={(e) => handleInputChange('deepseekUrl', e.target.value)}
                    disabled={isSaving}
                  />
                </div>

                {testResults.deepseek && (
                  <Alert className={testResults.deepseek.success ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}>
                    <AlertCircle className={`h-4 w-4 ${testResults.deepseek.success ? 'text-green-600' : 'text-red-600'}`} />
                    <AlertDescription className={testResults.deepseek.success ? 'text-green-600' : 'text-red-600'}>
                      {testResults.deepseek.message}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  onClick={() => handleSave('deepseek')}
                  disabled={!formData.deepseekKey || isSaving}
                  className="w-full"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      保存中...
                    </>
                  ) : savedKeys['deepseek'] ? (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      已保存
                    </>
                  ) : (
                    '保存配置'
                  )}
                </Button>
              </div>
            </Card>

            {/* 通义千问配置 */}
            <Card className="p-8">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">通义千问（DashScope）</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    用于深度分析的阿里云大模型
                  </p>
                </div>
                {isDashscopeConfigured && (
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20">
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">已配置</span>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    API Key
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type={showKeys['dashscope'] ? 'text' : 'password'}
                      placeholder="sk-xxxxxxxxxxxxx"
                      value={formData.dashscopeKey}
                      onChange={(e) => handleInputChange('dashscopeKey', e.target.value)}
                      disabled={isSaving}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleShowKey('dashscope')}
                      disabled={!formData.dashscopeKey}
                    >
                      {showKeys['dashscope'] ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                    {isDashscopeConfigured && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDeleteKey('dashscope')}
                        disabled={isSaving}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    从 <a href="https://dashscope.aliyun.com/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">DashScope 官网</a> 获取
                  </p>
                </div>

                {testResults.dashscope && (
                  <Alert className={testResults.dashscope.success ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}>
                    <AlertCircle className={`h-4 w-4 ${testResults.dashscope.success ? 'text-green-600' : 'text-red-600'}`} />
                    <AlertDescription className={testResults.dashscope.success ? 'text-green-600' : 'text-red-600'}>
                      {testResults.dashscope.message}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  onClick={() => handleSave('dashscope')}
                  disabled={!formData.dashscopeKey || isSaving}
                  className="w-full"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      保存中...
                    </>
                  ) : savedKeys['dashscope'] ? (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      已保存
                    </>
                  ) : (
                    '保存配置'
                  )}
                </Button>
              </div>
            </Card>

            {/* 配置建议 */}
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>建议：</strong>同时配置 DeepSeek 和通义千问，系统会自动选择最优模型进行分析。
              </AlertDescription>
            </Alert>
          </TabsContent>

          {/* 数据源配置 */}
          <TabsContent value="data" className="space-y-6">
            {/* Tushare 配置 */}
            <Card className="p-8">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Tushare</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    专业的 A 股数据源，提供实时行情和历史数据
                  </p>
                </div>
                {isTushareConfigured && (
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20">
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">已配置</span>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Token
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type={showKeys['tushare'] ? 'text' : 'password'}
                      placeholder="输入您的 Tushare Token"
                      value={formData.tushareToken}
                      onChange={(e) => handleInputChange('tushareToken', e.target.value)}
                      disabled={isSaving}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleShowKey('tushare')}
                      disabled={!formData.tushareToken}
                    >
                      {showKeys['tushare'] ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                    {isTushareConfigured && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDeleteKey('tushare')}
                        disabled={isSaving}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    从 <a href="https://www.tushare.pro/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Tushare 官网</a> 获取
                  </p>
                </div>

                {testResults.tushare && (
                  <Alert className={testResults.tushare.success ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}>
                    <AlertCircle className={`h-4 w-4 ${testResults.tushare.success ? 'text-green-600' : 'text-red-600'}`} />
                    <AlertDescription className={testResults.tushare.success ? 'text-green-600' : 'text-red-600'}>
                      {testResults.tushare.message}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  onClick={() => handleSave('tushare')}
                  disabled={!formData.tushareToken || isSaving}
                  className="w-full"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      保存中...
                    </>
                  ) : savedKeys['tushare'] ? (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      已保存
                    </>
                  ) : (
                    '保存配置'
                  )}
                </Button>
              </div>
            </Card>

            {/* 讯投研配置 */}
            <Card className="p-8">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">讯投研</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    专业的行情数据源，支持 A 股、港股、美股（优先数据源）
                  </p>
                </div>
                {isXuntouConfigured && (
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20">
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">已配置</span>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    API Key
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type={showKeys['xuntou'] ? 'text' : 'password'}
                      placeholder="输入您的讯投研 API Key"
                      value={formData.xuntouKey}
                      onChange={(e) => handleInputChange('xuntouKey', e.target.value)}
                      disabled={isSaving}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleShowKey('xuntou')}
                      disabled={!formData.xuntouKey}
                    >
                      {showKeys['xuntou'] ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                    {isXuntouConfigured && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDeleteKey('xuntou')}
                        disabled={isSaving}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    从 <a href="https://dict.thinktrader.net/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">讯投研官网</a> 获取
                  </p>
                </div>

                {testResults.xuntou && (
                  <Alert className={testResults.xuntou.success ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}>
                    <AlertCircle className={`h-4 w-4 ${testResults.xuntou.success ? 'text-green-600' : 'text-red-600'}`} />
                    <AlertDescription className={testResults.xuntou.success ? 'text-green-600' : 'text-red-600'}>
                      {testResults.xuntou.message}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  onClick={() => handleSave('xuntou')}
                  disabled={!formData.xuntouKey || isSaving}
                  className="w-full"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      保存中...
                    </>
                  ) : savedKeys['xuntou'] ? (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      已保存
                    </>
                  ) : (
                    '保存配置'
                  )}
                </Button>
              </div>
            </Card>

            {/* 其他数据源 */}
            <Card className="p-8">
              <h2 className="text-2xl font-bold text-foreground mb-6">其他数据源</h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border border-border rounded-lg">
                  <div>
                    <h3 className="font-semibold text-foreground">AkShare</h3>
                    <p className="text-sm text-muted-foreground">
                      无需配置，自动启用
                    </p>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20">
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">已启用</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 border border-border rounded-lg">
                  <div>
                    <h3 className="font-semibold text-foreground">BaoStock</h3>
                    <p className="text-sm text-muted-foreground">
                      港股、美股数据源
                    </p>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20">
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">已启用</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 border border-border rounded-lg">
                  <div>
                    <h3 className="font-semibold text-foreground">YFinance</h3>
                    <p className="text-sm text-muted-foreground">
                      美股数据源
                    </p>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20">
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">已启用</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* 数据源说明 */}
            <Alert>
              <AlertCircle className="h-4 h-4" />
              <AlertDescription>
                <strong>说明：</strong>讯投研是优先数据源，配置后将优先使用其行情数据。AkShare、BaoStock 和 YFinance 无需配置，系统已内置支持。
              </AlertDescription>
            </Alert>
          </TabsContent>
        </Tabs>

        {/* 配置完成提示 */}
        {isDeepseekConfigured && (isTushareConfigured || isXuntouConfigured) && (
          <Card className="mt-8 p-6 bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-green-500/20">
            <div className="flex items-center gap-3">
              <Check className="w-6 h-6 text-green-600" />
              <div>
                <h3 className="font-semibold text-foreground">配置完成！</h3>
                <p className="text-sm text-muted-foreground">
                  您已配置了所有必需的服务。现在可以开始进行股票分析了。
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
