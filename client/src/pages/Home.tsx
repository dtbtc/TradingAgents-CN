import { useState } from 'react';
import { Menu, X, Github, BookOpen, Code2, Zap, Shield, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');

  const sections = [
    { id: 'overview', label: '项目概览', icon: BookOpen },
    { id: 'architecture', label: '核心架构', icon: Code2 },
    { id: 'features', label: '技术栈', icon: Zap },
    { id: 'agents', label: '智能体角色', icon: Users },
    { id: 'advantages', label: '优势与展望', icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Code2 className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">TradingAgents-CN</h1>
              <p className="text-xs text-muted-foreground">多智能体金融分析平台</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeSection === section.id
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                }`}
              >
                {section.label}
              </button>
            ))}
          </nav>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 hover:bg-secondary rounded-lg transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-background/95 backdrop-blur-sm">
            <nav className="container mx-auto px-4 py-4 flex flex-col gap-2">
              {sections.map((section) => (
                <button
                  key={section.id}
                  onClick={() => {
                    setActiveSection(section.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-4 py-2 rounded-lg text-sm font-medium text-left transition-all ${
                    activeSection === section.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                  }`}
                >
                  {section.label}
                </button>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        {/* Overview Section */}
        {activeSection === 'overview' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="space-y-4">
              <h2 className="text-4xl font-bold text-foreground">项目概览</h2>
              <p className="text-lg text-muted-foreground max-w-2xl">
                TradingAgents-CN 是一个基于 LangGraph 框架构建的多智能体 LLM 金融交易研究平台，专门针对中国市场（A股、港股）进行了深度本地化。
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Card className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">学习与研究</h3>
                    <p className="text-sm text-muted-foreground">
                      项目定位为学习与研究平台，不提供实盘交易指令，旨在推动 AI 金融技术在中文社区的普及与正确使用。
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Zap className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">多智能体协作</h3>
                    <p className="text-sm text-muted-foreground">
                      通过模拟真实交易团队的协作模式，利用大模型进行多角度的辩论和决策。
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Code2 className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">深度本地化</h3>
                    <p className="text-sm text-muted-foreground">
                      完整支持 A 股、港股数据，集成国产 LLM（DeepSeek、通义千问等）。
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Shield className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">风险管理</h3>
                    <p className="text-sm text-muted-foreground">
                      多角度风险评估机制，确保决策的全面性和安全性。
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-8 bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
              <h3 className="text-xl font-semibold text-foreground mb-4">中文增强特色</h3>
              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div className="flex gap-3">
                  <span className="text-primary font-bold">✓</span>
                  <span className="text-foreground">智能新闻分析与多层次过滤</span>
                </div>
                <div className="flex gap-3">
                  <span className="text-primary font-bold">✓</span>
                  <span className="text-foreground">多 LLM 提供商集成与模型选择持久化</span>
                </div>
                <div className="flex gap-3">
                  <span className="text-primary font-bold">✓</span>
                  <span className="text-foreground">专业报告导出（Markdown/Word/PDF）</span>
                </div>
                <div className="flex gap-3">
                  <span className="text-primary font-bold">✓</span>
                  <span className="text-foreground">Docker 多架构部署支持</span>
                </div>
                <div className="flex gap-3">
                  <span className="text-primary font-bold">✓</span>
                  <span className="text-foreground">完整 A 股数据支持</span>
                </div>
                <div className="flex gap-3">
                  <span className="text-primary font-bold">✓</span>
                  <span className="text-foreground">成本优化与智能会话管理</span>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Architecture Section */}
        {activeSection === 'architecture' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="space-y-4">
              <h2 className="text-4xl font-bold text-foreground">核心架构</h2>
              <p className="text-lg text-muted-foreground max-w-2xl">
                基于 LangGraph 框架构建的复杂多智能体协作工作流，模拟现实世界中金融研究团队的结构和决策过程。
              </p>
            </div>

            <Card className="p-8 bg-card border-primary/20">
              <h3 className="text-2xl font-bold text-foreground mb-6">工作流程（LangGraph DAG）</h3>
              <div className="space-y-4">
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">1</div>
                  <div>
                    <h4 className="font-semibold text-foreground">数据收集与初步分析</h4>
                    <p className="text-sm text-muted-foreground">所有选定的分析师（市场、新闻、基本面）依次运行，利用工具获取数据并生成报告。</p>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">2</div>
                  <div>
                    <h4 className="font-semibold text-foreground">多角度辩论</h4>
                    <p className="text-sm text-muted-foreground">看多研究员和看空研究员基于分析师报告进行循环辩论，直到达成共识或信息饱和。</p>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">3</div>
                  <div>
                    <h4 className="font-semibold text-foreground">投资决策</h4>
                    <p className="text-sm text-muted-foreground">研究经理综合辩论结果，形成投资建议。</p>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">4</div>
                  <div>
                    <h4 className="font-semibold text-foreground">交易计划</h4>
                    <p className="text-sm text-muted-foreground">交易员将投资建议转化为模拟交易指令。</p>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">5</div>
                  <div>
                    <h4 className="font-semibold text-foreground">风险评估</h4>
                    <p className="text-sm text-muted-foreground">激进、中立、保守三位风险分析师对交易计划进行风险辩论，风险评判官给出最终风险结论。</p>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-8 bg-card border-primary/20">
              <h3 className="text-2xl font-bold text-foreground mb-6">架构优势</h3>
              <ul className="space-y-3">
                <li className="flex gap-3">
                  <span className="text-primary font-bold">→</span>
                  <span className="text-foreground">通过多智能体的协作和辩论机制，有效避免了单一 LLM 的片面性</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-primary font-bold">→</span>
                  <span className="text-foreground">提高了分析的鲁棒性和可靠性</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-primary font-bold">→</span>
                  <span className="text-foreground">决策过程透明可追溯</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-primary font-bold">→</span>
                  <span className="text-foreground">模拟真实交易团队的工作方式</span>
                </li>
              </ul>
            </Card>
          </div>
        )}

        {/* Features Section */}
        {activeSection === 'features' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="space-y-4">
              <h2 className="text-4xl font-bold text-foreground">技术栈</h2>
              <p className="text-lg text-muted-foreground max-w-2xl">
                项目采用前沿的技术栈，支持多种 LLM、数据源和部署方式。
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">LLM 适配器</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-muted-foreground">国际模型</span>
                    <span className="text-foreground font-medium">OpenAI, Anthropic, Google</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-muted-foreground">国产模型</span>
                    <span className="text-foreground font-medium">DeepSeek, DashScope, Zhipu</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-muted-foreground">配置策略</span>
                    <span className="text-foreground font-medium">双模型（快速/深度）</span>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">数据源集成</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-muted-foreground">A 股数据</span>
                    <span className="text-foreground font-medium">Tushare, AkShare</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-muted-foreground">其他市场</span>
                    <span className="text-foreground font-medium">BaoStock, YFinance</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-muted-foreground">新闻数据</span>
                    <span className="text-foreground font-medium">多源聚合</span>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">框架与库</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-muted-foreground">工作流编排</span>
                    <span className="text-foreground font-medium">LangGraph</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-muted-foreground">LLM 框架</span>
                    <span className="text-foreground font-medium">LangChain</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-muted-foreground">Web 框架</span>
                    <span className="text-foreground font-medium">Streamlit / FastAPI</span>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">部署与存储</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-muted-foreground">容器化</span>
                    <span className="text-foreground font-medium">Docker 多架构</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-muted-foreground">数据库</span>
                    <span className="text-foreground font-medium">MongoDB + Redis</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-muted-foreground">缓存策略</span>
                    <span className="text-foreground font-medium">多级缓存</span>
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-8 bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
              <h3 className="text-xl font-semibold text-foreground mb-4">架构演进</h3>
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-foreground mb-2">当前版本（main 分支）</h4>
                  <p className="text-sm text-muted-foreground">使用 Streamlit 快速构建 Web 界面，提供用户登录、分析表单、结果展示和进度跟踪等功能。</p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-2">未来版本（v1.0.0-preview 分支）</h4>
                  <p className="text-sm text-muted-foreground">向 FastAPI + Vue 3 的企业级架构迁移，解决性能和扩展性瓶颈，引入用户权限管理、MongoDB + Redis 数据库优化等高级功能。</p>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Agents Section */}
        {activeSection === 'agents' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="space-y-4">
              <h2 className="text-4xl font-bold text-foreground">智能体角色</h2>
              <p className="text-lg text-muted-foreground max-w-2xl">
                系统中的智能体被划分为多个角色，各司其职，形成完整的协作体系。
              </p>
            </div>

            <div className="grid gap-6">
              <Card className="p-6 border-l-4 border-l-primary">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-foreground">分析师 (Analysts)</h3>
                  <span className="text-xs bg-primary/10 text-primary px-3 py-1 rounded-full">Quick LLM</span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">收集、处理和分析特定领域的数据，生成初步报告。</p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-secondary px-2 py-1 rounded">市场分析师</span>
                  <span className="text-xs bg-secondary px-2 py-1 rounded">基本面分析师</span>
                  <span className="text-xs bg-secondary px-2 py-1 rounded">新闻分析师</span>
                  <span className="text-xs bg-secondary px-2 py-1 rounded">社交媒体分析师</span>
                  <span className="text-xs bg-secondary px-2 py-1 rounded">中国市场分析师</span>
                </div>
              </Card>

              <Card className="p-6 border-l-4 border-l-primary">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-foreground">研究员 (Researchers)</h3>
                  <span className="text-xs bg-primary/10 text-primary px-3 py-1 rounded-full">Quick LLM</span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">基于分析师的报告，从对立角度进行辩论和深入研究。</p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-secondary px-2 py-1 rounded">看多研究员</span>
                  <span className="text-xs bg-secondary px-2 py-1 rounded">看空研究员</span>
                </div>
              </Card>

              <Card className="p-6 border-l-4 border-l-accent">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-foreground">管理者 (Managers)</h3>
                  <span className="text-xs bg-accent/10 text-accent px-3 py-1 rounded-full">Deep LLM</span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">仲裁研究员的辩论结果，形成最终的投资建议。</p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-secondary px-2 py-1 rounded">研究经理</span>
                </div>
              </Card>

              <Card className="p-6 border-l-4 border-l-primary">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-foreground">交易员 (Trader)</h3>
                  <span className="text-xs bg-primary/10 text-primary px-3 py-1 rounded-full">Quick LLM</span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">根据研究经理的建议，制定具体的交易执行计划（在模拟环境中）。</p>
              </Card>

              <Card className="p-6 border-l-4 border-l-destructive">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-foreground">风险管理 (Risk Mgmt)</h3>
                  <span className="text-xs bg-destructive/10 text-destructive px-3 py-1 rounded-full">Mixed LLM</span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">对交易计划进行多角度的风险评估和辩论，最终由风险评判官给出风险结论。</p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-secondary px-2 py-1 rounded">激进分析师</span>
                  <span className="text-xs bg-secondary px-2 py-1 rounded">中立分析师</span>
                  <span className="text-xs bg-secondary px-2 py-1 rounded">保守分析师</span>
                  <span className="text-xs bg-secondary px-2 py-1 rounded">风险评判官</span>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* Advantages Section */}
        {activeSection === 'advantages' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="space-y-4">
              <h2 className="text-4xl font-bold text-foreground">优势与展望</h2>
              <p className="text-lg text-muted-foreground max-w-2xl">
                项目的核心竞争力和未来发展方向。
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100/50 dark:from-green-950/20 dark:to-green-900/10 border-green-200 dark:border-green-800">
                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <span className="text-2xl">✓</span> 项目优势
                </h3>
                <ul className="space-y-3 text-sm">
                  <li className="flex gap-2">
                    <span className="text-green-600 font-bold">•</span>
                    <span className="text-foreground"><strong>架构先进</strong>：采用 LangGraph 编排多智能体，逻辑严谨，决策过程透明可追溯</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-green-600 font-bold">•</span>
                    <span className="text-foreground"><strong>深度本地化</strong>：对中国市场的数据源、LLM 和市场特性进行了全面支持</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-green-600 font-bold">•</span>
                    <span className="text-foreground"><strong>功能全面</strong>：覆盖了从数据收集、多角度分析、辩论、决策到风险评估的完整研究流程</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-green-600 font-bold">•</span>
                    <span className="text-foreground"><strong>技术栈前沿</strong>：积极拥抱多 LLM 生态，并向现代 Web 架构升级</span>
                  </li>
                </ul>
              </Card>

              <Card className="p-6 bg-gradient-to-br from-orange-50 to-orange-100/50 dark:from-orange-950/20 dark:to-orange-900/10 border-orange-200 dark:border-orange-800">
                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <span className="text-2xl">⚠</span> 潜在挑战
                </h3>
                <ul className="space-y-3 text-sm">
                  <li className="flex gap-2">
                    <span className="text-orange-600 font-bold">•</span>
                    <span className="text-foreground"><strong>部署复杂度</strong>：多个 LLM API 配置、数据源 Token 配置以及数据库部署相对复杂</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-orange-600 font-bold">•</span>
                    <span className="text-foreground"><strong>数据依赖</strong>：分析质量高度依赖于 Tushare、AkShare 等数据源的稳定性</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-orange-600 font-bold">•</span>
                    <span className="text-foreground"><strong>研究性质</strong>：项目定位为研究用途，用户需清楚其不适用于直接的实盘交易</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-orange-600 font-bold">•</span>
                    <span className="text-foreground"><strong>学习曲线</strong>：理解多智能体工作流和 LLM 集成需要一定的技术基础</span>
                  </li>
                </ul>
              </Card>
            </div>

            <Card className="p-8 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 border-primary/30">
              <h3 className="text-2xl font-bold text-foreground mb-6">总体评价</h3>
              <p className="text-foreground leading-relaxed mb-4">
                <strong>TradingAgents-CN</strong> 是一个高质量、高活跃度的开源项目，为希望利用 LLM 和多智能体技术进行金融研究的中文开发者和学习者提供了一个功能强大且高度本地化的平台。
              </p>
              <p className="text-foreground leading-relaxed">
                项目不仅在技术架构上体现了前沿的设计理念，更在中国市场的适配上做出了大量工作。无论是对于学习 AI 金融技术、进行股票分析研究，还是构建自己的交易分析系统，这个项目都提供了坚实的基础和参考。
              </p>
            </Card>

            <Card className="p-8 bg-card border-primary/20">
              <h3 className="text-2xl font-bold text-foreground mb-6">项目统计</h3>
              <div className="grid md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary mb-2">13K+</div>
                  <p className="text-sm text-muted-foreground">GitHub Stars</p>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary mb-2">v1.0.0</div>
                  <p className="text-sm text-muted-foreground">Latest Version</p>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary mb-2">5+</div>
                  <p className="text-sm text-muted-foreground">LLM Providers</p>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary mb-2">3</div>
                  <p className="text-sm text-muted-foreground">Markets Supported</p>
                </div>
              </div>
            </Card>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-secondary/30 mt-16">
        <div className="container mx-auto px-4 py-8">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <h4 className="font-semibold text-foreground mb-3">关于项目</h4>
              <p className="text-sm text-muted-foreground">
                基于多智能体 LLM 的中文金融交易框架，专注学习与研究。
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-3">快速链接</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="https://github.com/hsliuping/TradingAgents-CN" className="text-primary hover:text-primary/80 transition-colors">GitHub 仓库</a></li>
                <li><a href="https://github.com/TauricResearch/TradingAgents" className="text-primary hover:text-primary/80 transition-colors">原项目</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-3">联系方式</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>邮箱: hsliup@163.com</li>
                <li>QQ 群: 1009816091</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-6 flex flex-col md:flex-row items-center justify-between">
            <p className="text-sm text-muted-foreground">
              © 2025 TradingAgents-CN Analysis. 由 Manus AI 创建。
            </p>
            <div className="flex gap-4 mt-4 md:mt-0">
              <a href="https://github.com/hsliuping/TradingAgents-CN" className="text-muted-foreground hover:text-primary transition-colors">
                <Github className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
