import { useState } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { BarChart3, Zap, ArrowRight, LogOut, Settings, TrendingUp, Menu, X } from 'lucide-react';
import { getLoginUrl } from '@/const';
import { useLocation } from 'wouter';
import APIConfig from './APIConfig';
import Analysis from './Analysis';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();
  const [currentTab, setCurrentTab] = useState('analyze');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [, navigate] = useLocation();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary">
        {/* Hero Section - 移动端优化 */}
        <div className="container mx-auto px-4 py-12 sm:py-20">
          <div className="max-w-3xl mx-auto text-center space-y-6 sm:space-y-8">
            <div className="space-y-3 sm:space-y-4">
              <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-foreground">
                TradingAgents-CN
              </h1>
              <p className="text-base sm:text-xl text-muted-foreground px-4">
                基于多智能体 LLM 的专业金融交易分析平台
              </p>
            </div>

            {/* 特性卡片 - 移动端单列 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 py-8 sm:py-12">
              <Card className="p-5 sm:p-6 hover:shadow-lg transition-shadow">
                <div className="flex sm:flex-col items-center sm:items-center gap-4 sm:gap-0">
                  <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 sm:mb-4 shrink-0">
                    <TrendingUp className="w-6 h-6 text-primary" />
                  </div>
                  <div className="text-left sm:text-center">
                    <h3 className="font-semibold text-foreground mb-1 sm:mb-2">多智能体分析</h3>
                    <p className="text-sm text-muted-foreground">
                      模拟真实交易团队，多角度深度分析
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-5 sm:p-6 hover:shadow-lg transition-shadow">
                <div className="flex sm:flex-col items-center sm:items-center gap-4 sm:gap-0">
                  <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 sm:mb-4 shrink-0">
                    <BarChart3 className="w-6 h-6 text-primary" />
                  </div>
                  <div className="text-left sm:text-center">
                    <h3 className="font-semibold text-foreground mb-1 sm:mb-2">全球市场支持</h3>
                    <p className="text-sm text-muted-foreground">
                      A 股、港股、美股一站式分析
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-5 sm:p-6 hover:shadow-lg transition-shadow">
                <div className="flex sm:flex-col items-center sm:items-center gap-4 sm:gap-0">
                  <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 sm:mb-4 shrink-0">
                    <Zap className="w-6 h-6 text-primary" />
                  </div>
                  <div className="text-left sm:text-center">
                    <h3 className="font-semibold text-foreground mb-1 sm:mb-2">实时决策</h3>
                    <p className="text-sm text-muted-foreground">
                      秒级响应，专业报告输出
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            {/* CTA 按钮 - 移动端全宽 */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center pt-4 sm:pt-8 px-4 sm:px-0">
              <Button
                size="lg"
                onClick={() => (window.location.href = getLoginUrl())}
                className="gap-2 w-full sm:w-auto h-12 sm:h-11 text-base"
              >
                立即开始 <ArrowRight className="w-4 h-4" />
              </Button>
              <Button size="lg" variant="outline" className="w-full sm:w-auto h-12 sm:h-11 text-base">
                了解更多
              </Button>
            </div>
          </div>
        </div>

        {/* Features Section - 移动端优化 */}
        <div className="bg-secondary/30 py-12 sm:py-20">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-8 sm:mb-12 text-center">
              核心功能
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8">
              <Card className="p-5 sm:p-8">
                <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-3 sm:mb-4">
                  智能体协作
                </h3>
                <ul className="space-y-2 sm:space-y-3 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
                    <span>分析师、研究员、经理、交易员、风险官</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
                    <span>多角度辩论，科学决策</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
                    <span>完整的决策链路可追溯</span>
                  </li>
                </ul>
              </Card>

              <Card className="p-5 sm:p-8">
                <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-3 sm:mb-4">
                  LLM 集成
                </h3>
                <ul className="space-y-2 sm:space-y-3 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
                    <span>DeepSeek、通义千问等国产模型</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
                    <span>OpenAI、Claude 等国际模型</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
                    <span>灵活的模型切换和配置</span>
                  </li>
                </ul>
              </Card>

              <Card className="p-5 sm:p-8">
                <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-3 sm:mb-4">
                  数据源丰富
                </h3>
                <ul className="space-y-2 sm:space-y-3 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
                    <span>Tushare、AkShare 等专业数据源</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
                    <span>实时行情、历史数据、新闻资讯</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
                    <span>多市场数据统一接口</span>
                  </li>
                </ul>
              </Card>

              <Card className="p-5 sm:p-8">
                <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-3 sm:mb-4">
                  专业输出
                </h3>
                <ul className="space-y-2 sm:space-y-3 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
                    <span>结构化分析报告</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
                    <span>风险评估和建议</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary shrink-0">✓</span>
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
      {/* Header - 移动端优化 */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-foreground truncate">TradingAgents-CN</h1>
              <p className="text-xs text-muted-foreground truncate">欢迎, {user?.name}</p>
            </div>
          </div>

          {/* 桌面端导航 */}
          <div className="hidden sm:flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentTab('config')}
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

          {/* 移动端汉堡菜单 */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild className="sm:hidden">
              <Button variant="ghost" size="icon" className="h-10 w-10">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] sm:w-[350px]">
              <SheetHeader>
                <SheetTitle className="text-left">菜单</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-2 mt-6">
                <Button
                  variant={currentTab === 'analyze' ? 'secondary' : 'ghost'}
                  className="justify-start gap-3 h-12"
                  onClick={() => {
                    setCurrentTab('analyze');
                    setMobileMenuOpen(false);
                  }}
                >
                  <BarChart3 className="w-5 h-5" />
                  股票分析
                </Button>
                <Button
                  variant={currentTab === 'config' ? 'secondary' : 'ghost'}
                  className="justify-start gap-3 h-12"
                  onClick={() => {
                    setCurrentTab('config');
                    setMobileMenuOpen(false);
                  }}
                >
                  <Settings className="w-5 h-5" />
                  API 配置
                </Button>
                <div className="border-t my-2" />
                <Button
                  variant="ghost"
                  className="justify-start gap-3 h-12 text-destructive hover:text-destructive"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                >
                  <LogOut className="w-5 h-5" />
                  退出登录
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Main Content - 移动端优化 */}
      <main className="container mx-auto px-3 sm:px-4 py-6 sm:py-12">
        {currentTab === 'config' ? (
          <APIConfig onBack={() => setCurrentTab('analyze')} />
        ) : (
          <Analysis />
        )}
      </main>
    </div>
  );
}
