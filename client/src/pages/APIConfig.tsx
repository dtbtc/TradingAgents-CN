import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Eye, EyeOff, Check, AlertCircle, ExternalLink } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';

export default function APIConfig() {
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    deepseekKey: '',
    deepseekUrl: 'https://api.deepseek.com',
    dashscopeKey: '',
    tushareToken: '',
    akshareEnabled: true,
    baostockEnabled: true,
  });

  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});

  const toggleShowKey = (key: string) => {
    setShowKeys(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = async (section: string) => {
    setIsSaving(true);
    try {
      // 这里调用后端 API 保存配置
      // 模拟保存
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setSavedKeys(prev => ({
        ...prev,
        [section]: true,
      }));

      toast.success(`${section} 配置已保存`);

      // 3 秒后清除成功标记
      setTimeout(() => {
        setSavedKeys(prev => ({
          ...prev,
          [section]: false,
        }));
      }, 3000);
    } catch (error) {
      toast.error('保存失败，请重试');
    } finally {
      setIsSaving(false);
    }
  };

  const isDeepseekConfigured = formData.deepseekKey.length > 0;
  const isDashscopeConfigured = formData.dashscopeKey.length > 0;
  const isTushareConfigured = formData.tushareToken.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">API 配置</h1>
          <p className="text-muted-foreground">
            配置您的 LLM 提供商和数据源，以启用完整的分析功能
          </p>
        </div>

        <Tabs defaultValue="llm" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="llm">LLM 配置</TabsTrigger>
            <TabsTrigger value="data">数据源配置</TabsTrigger>
          </TabsList>

          {/* LLM 配置 */}
          <TabsContent value="llm" className="space-y-6">
            {/* DeepSeek 配置 */}
            <Card className="p-8">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">DeepSeek</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    用于快速分析的国产大模型
                  </p>
                </div>
                {isDeepseekConfigured && (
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
                      type={showKeys['deepseek'] ? 'text' : 'password'}
                      placeholder="sk-xxxxxxxxxxxxx"
                      value={formData.deepseekKey}
                      onChange={(e) => handleInputChange('deepseekKey', e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleShowKey('deepseek')}
                    >
                      {showKeys['deepseek'] ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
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
                  />
                </div>

                <Button
                  onClick={() => handleSave('deepseek')}
                  disabled={!isDeepseekConfigured || isSaving}
                  className="w-full"
                >
                  {savedKeys['deepseek'] ? '✓ 已保存' : '保存配置'}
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
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleShowKey('dashscope')}
                    >
                      {showKeys['dashscope'] ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    从 <a href="https://dashscope.aliyun.com/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">DashScope 官网</a> 获取
                  </p>
                </div>

                <Button
                  onClick={() => handleSave('dashscope')}
                  disabled={!isDashscopeConfigured || isSaving}
                  className="w-full"
                >
                  {savedKeys['dashscope'] ? '✓ 已保存' : '保存配置'}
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
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleShowKey('tushare')}
                    >
                      {showKeys['tushare'] ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    从 <a href="https://www.tushare.pro/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Tushare 官网</a> 获取
                  </p>
                </div>

                <Button
                  onClick={() => handleSave('tushare')}
                  disabled={!isTushareConfigured || isSaving}
                  className="w-full"
                >
                  {savedKeys['tushare'] ? '✓ 已保存' : '保存配置'}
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
                <strong>说明：</strong>AkShare、BaoStock 和 YFinance 无需配置，系统已内置支持。只需配置 Tushare 即可获得完整的 A 股数据。
              </AlertDescription>
            </Alert>
          </TabsContent>
        </Tabs>

        {/* 配置完成提示 */}
        {isDeepseekConfigured && isTushareConfigured && (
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
