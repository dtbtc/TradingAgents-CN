# TradingAgents-CN 多智能体系统架构

## 系统概述

本系统实现了一个基于 LangGraph 的多智能体协作框架，模拟真实交易团队的决策流程。

## 智能体角色

### 1. 分析师团队 (Analysts)
- **MarketAnalyst** - 市场分析师：分析技术指标、价格走势、成交量
- **FundamentalsAnalyst** - 基本面分析师：分析财务数据、估值指标
- **NewsAnalyst** - 新闻分析师：分析市场新闻、公告、政策
- **SocialMediaAnalyst** - 社交媒体分析师：分析市场情绪、舆论

### 2. 研究团队 (Researchers)
- **BullResearcher** - 多头研究员：从看多角度分析投资机会
- **BearResearcher** - 空头研究员：从看空角度分析风险因素

### 3. 管理团队 (Managers)
- **ResearchManager** - 研究经理：综合多空观点，做出投资建议

### 4. 执行团队 (Execution)
- **Trader** - 交易员：制定具体交易策略和执行计划

### 5. 风控团队 (Risk)
- **RiskManager** - 风控经理：评估风险，设定止损止盈

## 工作流程

```
┌─────────────────────────────────────────────────────────────┐
│                      数据收集阶段                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │ 市场分析师│ │基本面分析│ │ 新闻分析师│ │社媒分析师│       │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘       │
│       └────────────┴────────────┴────────────┘              │
│                         ↓                                   │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│                      辩论阶段                                │
│       ┌──────────────┐       ┌──────────────┐              │
│       │  多头研究员   │ ←──→ │  空头研究员   │              │
│       │  (看多观点)   │       │  (看空观点)   │              │
│       └──────┬───────┘       └──────┬───────┘              │
│              └───────────┬──────────┘                       │
│                          ↓                                  │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│                      决策阶段                                │
│                 ┌──────────────┐                            │
│                 │  研究经理    │                            │
│                 │ (综合决策)   │                            │
│                 └──────┬───────┘                            │
│                        ↓                                    │
│                 ┌──────────────┐                            │
│                 │   交易员     │                            │
│                 │ (执行策略)   │                            │
│                 └──────┬───────┘                            │
│                        ↓                                    │
│                 ┌──────────────┐                            │
│                 │  风控经理    │                            │
│                 │ (风险审核)   │                            │
│                 └──────────────┘                            │
└─────────────────────────────────────────────────────────────┘
```

## 状态管理

系统使用统一的状态对象在智能体之间传递信息：

```typescript
interface TradingState {
  // 输入
  stockCode: string;
  market: string;
  stockData: StockData;
  
  // 分析师报告
  marketAnalysis?: string;
  fundamentalsAnalysis?: string;
  newsAnalysis?: string;
  socialAnalysis?: string;
  
  // 研究员观点
  bullArguments?: string;
  bearArguments?: string;
  
  // 辩论记录
  debateRounds?: DebateRound[];
  
  // 决策结果
  managerDecision?: string;
  tradingPlan?: string;
  riskAssessment?: string;
  
  // 最终输出
  finalRecommendation?: FinalRecommendation;
}
```

## 文件结构

```
server/_core/agents/
├── README.md           # 本文档
├── types.ts            # 类型定义
├── base-agent.ts       # 智能体基类
├── analysts/           # 分析师智能体
│   ├── market.ts
│   ├── fundamentals.ts
│   ├── news.ts
│   └── social.ts
├── researchers/        # 研究员智能体
│   ├── bull.ts
│   └── bear.ts
├── managers/           # 管理智能体
│   ├── research.ts
│   └── risk.ts
├── execution/          # 执行智能体
│   └── trader.ts
└── workflow.ts         # LangGraph 工作流
```
