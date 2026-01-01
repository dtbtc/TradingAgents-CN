# TradingAgents-CN 项目分析

基于多智能体协作的股票分析系统，集成市场分析、基本面分析、新闻分析、社交媒体分析和多空辩论等功能。

## ✨ 核心特性

- **多智能体协作分析** - 5个专业智能体从不同维度分析股票
- **实时思考过程展示** - 流式输出每个智能体的分析思路
- **多空辩论机制** - 多头和空头研究员进行多轮辩论
- **支持多个市场** - A股、港股、美股
- **多LLM支持** - DeepSeek、通义千问
- **Markdown渲染** - 美观的分析结果展示

## 🤖 智能体团队

### 市场分析师
- **角色定位**：技术派交易员
- **分析框架**：趋势-位置-量能
- **专长**：技术指标分析、价格走势判断

### 基本面分析师
- **角色定位**：资深财务专家
- **分析框架**：估值-成长-风险
- **专长**：财务数据分析、估值评估

### 新闻分析师
- **角色定位**：资深财经记者
- **分析框架**：事件-影响-应对
- **专长**：新闻解读、事件影响分析

### 社交媒体分析师
- **角色定位**：社交媒体观察者
- **专长**：舆情分析、情绪判断

### 多空研究员
- **多头研究员**：寻找投资机会，提出买入理由
- **空头研究员**：识别风险，提出谨慎观点
- **辩论机制**：多轮辩论后由研究经理综合决策

## 🚀 快速开始

### 环境要求

- Node.js 22.x
- pnpm 9.x

### 安装依赖

```bash
pnpm install
```

### 配置环境变量

复制 `.env.example` 到 `.env` 并配置：

```env
# LLM API Keys
DEFAULT_DEEPSEEK_KEY=your_deepseek_api_key
DEFAULT_XUNTOU_KEY=your_dashscope_api_key

# Database
DATABASE_URL=your_database_url

# JWT
JWT_SECRET=your_jwt_secret

# OAuth (可选)
OAUTH_SERVER_URL=your_oauth_server_url
```

### 启动开发服务器

```bash
pnpm dev
```

访问 http://localhost:3000

## 📖 使用指南

### 1. 选择股票

- 输入股票代码（如：000001.SZ）
- 或点击热门股票快捷按钮

### 2. 配置分析参数

- **市场**：A股/港股/美股
- **LLM提供商**：DeepSeek/通义千问
- **分析模式**：多智能体/简单模式
- **辩论轮数**：1-3轮

### 3. 查看分析结果

- **实时进度**：查看当前分析进度和智能体状态
- **思考过程**：点击智能体查看详细思考过程
- **综合报告**：查看最终的投资建议和风险评估

### 4. 历史记录

- 查看历史分析记录
- 导出分析报告（PDF/Word）

## 🛠️ 技术栈

### 前端
- React 19
- TypeScript
- Tailwind CSS 4
- Wouter (路由)
- shadcn/ui (UI组件)
- react-markdown (Markdown渲染)

### 后端
- Node.js
- TypeScript
- Fastify (Web框架)
- Drizzle ORM (数据库)
- tRPC (类型安全API)

### AI/LLM
- DeepSeek API
- 阿里云通义千问 (DashScope)

### 数据源
- Yahoo Finance (股票数据)
- 支持扩展：Tushare Pro、AKShare

## 📁 项目结构

```
agent_trading_analysis/
├── client/                 # 前端代码
│   ├── src/
│   │   ├── pages/         # 页面组件
│   │   ├── components/    # UI组件
│   │   ├── hooks/         # 自定义Hooks
│   │   └── lib/           # 工具函数
│   └── public/            # 静态资源
├── server/                # 后端代码
│   ├── _core/             # 核心模块
│   │   ├── agents/        # 智能体实现
│   │   ├── llm-providers.ts  # LLM调用
│   │   └── sse-analysis.ts   # SSE流式输出
│   ├── routers.ts         # API路由
│   └── index.ts           # 服务器入口
├── shared/                # 共享类型定义
└── drizzle/              # 数据库迁移
```

## 🔧 核心功能实现

### 多智能体协作

每个智能体独立分析，使用不同的Prompt和分析框架：

```typescript
// 市场分析师
const marketAnalyst = new MarketAnalyst();
await marketAnalyst.execute(state, userId, onThinking);

// 基本面分析师
const fundamentalsAnalyst = new FundamentalsAnalyst();
await fundamentalsAnalyst.execute(state, userId, onThinking);

// ... 其他智能体
```

### 实时思考过程展示

使用SSE (Server-Sent Events) 实现流式输出：

```typescript
// 后端推送
sendSSEEvent(res, 'agent_thinking', {
  agentName: '市场分析师',
  content: thinkingContent,
  append: true
});

// 前端接收
useSSEAnalysis() // 自定义Hook处理SSE连接
```

### 多空辩论机制

```typescript
for (let round = 1; round <= debateRounds; round++) {
  // 多头论证
  const bullArgument = await bullAgent.execute(state);
  
  // 空头论证
  const bearArgument = await bearAgent.execute(state);
  
  // 记录辩论轮次
  state.multiAgentDetails.debateRounds.push({
    round,
    bullArgument,
    bearArgument
  });
}

// 研究经理综合决策
const finalDecision = await managerAgent.execute(state);
```

## 🎨 设计特点

### 智能体个性化

每个智能体都有独特的：
- **表达风格**：技术派、财务专家、新闻记者等
- **分析框架**：不同的分析维度和重点
- **输出格式**：Markdown格式，清晰易读

### 用户体验优化

- **标签页切换保护**：分析过程中切换标签不会中断
- **实时进度展示**：清晰的进度条和智能体状态
- **思考过程可视化**：实时查看智能体的分析思路
- **Markdown渲染**：美观的分析结果展示

## 🐛 已知问题

### 数据源限制

- Yahoo Finance 对A股支持有限
- 部分财务指标缺失（ROE、ROA等）
- 建议集成 Tushare Pro 获取完整数据

### LLM输出质量

- 偶尔出现文本重复
- 部分句子不完整
- 持续优化Prompt中

## 🔮 未来计划

- [ ] 集成 Tushare Pro 数据源
- [ ] 添加更多技术指标分析
- [ ] 支持自定义智能体
- [ ] 添加回测功能
- [ ] 支持组合分析
- [ ] 移动端适配

## 📝 开发日志

详见 [todo.md](./todo.md)

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📧 联系方式

如有问题或建议，请通过 GitHub Issues 联系。

---

**免责声明**：本系统仅供学习和研究使用，不构成任何投资建议。投资有风险，决策需谨慎。
