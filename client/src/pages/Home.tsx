import { useState } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart3, Zap, ArrowRight, LogOut, Settings, TrendingUp, Menu, X, FlaskConical, User } from 'lucide-react';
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
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();
  const [currentTab, setCurrentTab] = useState('analyze');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [, navigate] = useLocation();

  // 测试版本：直接显示主界面，不需要登录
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
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-xl font-bold text-foreground truncate">TradingAgents-CN</h1>
                <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-xs shrink-0">
                  <FlaskConical className="w-3 h-3 mr-1" />
                  测试版
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {isAuthenticated ? `欢迎, ${user?.name}` : '游客模式'}
              </p>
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
              API 配置
            </Button>
            {isAuthenticated ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="gap-2"
              >
                <LogOut className="w-4 h-4" />
                退出
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => (window.location.href = getLoginUrl())}
                className="gap-2"
              >
                <User className="w-4 h-4" />
                登录
              </Button>
            )}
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
                {isAuthenticated ? (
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
                ) : (
                  <Button
                    variant="ghost"
                    className="justify-start gap-3 h-12"
                    onClick={() => {
                      window.location.href = getLoginUrl();
                      setMobileMenuOpen(false);
                    }}
                  >
                    <User className="w-5 h-5" />
                    登录账号
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* 测试版提示 */}
      <div className="container mx-auto px-3 sm:px-4 pt-4">
        <Alert className="bg-amber-500/5 border-amber-500/20">
          <FlaskConical className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-600 text-sm">
            当前为测试版本，已预置 API 配置供体验。如需使用自己的 API，请点击右上角"API 配置"进行设置。
          </AlertDescription>
        </Alert>
      </div>

      {/* Main Content - 移动端优化 */}
      <main className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        {currentTab === 'config' ? (
          <APIConfig onBack={() => setCurrentTab('analyze')} />
        ) : (
          <Analysis />
        )}
      </main>
    </div>
  );
}
