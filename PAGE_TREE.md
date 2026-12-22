# LEXIQUE AI Studio — 页面树与交互结构

> 审计基准：当前仓库 `main` 分支。  
> 当前应用为单页工作台，以下区分当前页面区域与目标交互流程。

## 1. 当前页面树

```text
index.html (唯一 HTML 页面)
|
|-- Header / 顶部区域
|   |-- 品牌与页面标题
|   `-- 模型连接状态 (#status)
|
|-- 主导航 / 工作台切换
|   |-- 学习对话与流程区域 (#chatPanel)
|   |-- 学习驾驶舱 (#dashboardPanel)
|   |-- Skill 管理 (#skillManagerPanel)
|   |-- 模型设置 (#settingsPanel)
|   |-- 模型性能测试 (#benchmarkPanel)
|   |-- System Prompt 管理 (#promptPanel)
|   |-- 词汇学习记录 (#learningRecordsPanel)
|   `-- 模型测试记录 (#recordsPanel)
|
|-- 学习工作区 (#chatPanel)
|   |-- 主题词汇推荐
|   |   |-- #themeInput
|   |   |-- #themeLevel
|   |   |-- #themeCount
|   |   |-- #recommendThemeBtn
|   |   `-- #themeRecommendations
|   |
|   |-- 词汇精学 / 学习前诊断
|   |   |-- #learningWord
|   |   |-- #priorKnowledge
|   |   |-- #learningGoal
|   |   `-- #learningStrategy
|   |
|   |-- 学习后自评
|   |   |-- #reflectionFields
|   |   |-- #selfConfidence
|   |   `-- #strategyEffect
|   |
|   |-- 对话消息 (#messages)
|   |-- 输入框 (#promptInput)
|   |-- 发送按钮 (#sendBtn)
|   `-- 清空对话 (#clearChat)
|
|-- 学习驾驶舱 (#dashboardPanel)
|   |-- #dashboardCount
|   |-- #dashboardBar
|   |-- #dashboardWord
|   `-- #dashboardStrategy
|
|-- Skill 管理 (#skillManagerPanel)
|   |-- #skillManagerList
|   |-- #skillDocumentViewer
|   |-- #skillDocumentTitle
|   |-- #skillDocumentContent
|   `-- #skillManagerStatus
|
|-- 模型设置 (#settingsPanel)
|   |-- #connectionMode
|   |-- #localEndpointField / #endpoint
|   |-- #model
|   |-- #studioAccessTokenField / #studioAccessToken
|   |-- #testConnection
|   |-- #saveConfig
|   `-- #connectionInfo
|
|-- 模型性能 (#benchmarkPanel)
|   |-- #benchmarkModelA / #benchmarkModelB
|   |-- #refreshBenchmarkModels
|   |-- #runBenchmark
|   `-- #benchmarkResults
|
|-- Prompt 管理 (#promptPanel)
|   |-- #systemPrompt
|   |-- #savePrompt
|   `-- #clearPrompt
|
|-- 学习记录 (#learningRecordsPanel)
|   `-- #learningRecords
|
`-- 测试记录 (#recordsPanel)
    |-- #records
    `-- #clearRecords
```

## 2. 页面文件与资源引用

- 页面：`index.html`
- 样式：`css/studio.css`
- 脚本按页面引用顺序加载：
  1. `js/skills/theme-vocabulary.js`
  2. `js/skills/word-meaning-analysis.js`
  3. `js/skills/vocabulary-practice.js`
  4. `js/skills/registry.js`

当前未发现独立路由或其他 HTML 子页面。导航主要是在单页内切换工作区/面板。

## 3. 核心用户路径（目标）

```text
打开 Studio
   |
   v
Supabase Auth 登录
   |
   v
输入独立 AI 访问口令
   |
   v
取得有效 Studio 会话
   |
   v
进入学习工作台
   |
   +--> 主题词汇推荐 --> 选择目标词
   |
   `--> 直接输入目标词
             |
             v
       Planning：诊断 + 目标 + 策略
             |
             v
       智能体生成并保存计划
             |
             v
       词义讲解 / 学习任务
             |
             v
       语境练习 --> 学习者作答
             |
             v
       Monitoring：记录表现与困难
             |
             v
       Evaluation：答案证据 + 学习者自评
             |
             v
       Regulation：下一轮计划
             |
             v
       保存会话 / 后续复习
```

## 4. 驾驶舱的目标组件

驾驶舱应展示真实事件状态，而非静态表单完成度：

| 区域 | 展示内容 | 数据依据 |
|---|---|---|
| Planning | 目标、策略、计划摘要 | 已保存的 plan 事件 |
| Learning | 讲解完成、词义分析结果 | learning event |
| Monitoring | 答案、困难、过程表现 | answer/submission event |
| Evaluation | 正确性、信心、策略效果 | grading + self-assessment |
| Regulation | 下一轮目标和复习任务 | next_plan event |
| 会话状态 | 进行中、已完成、暂停 | session 状态及时间戳 |

## 5. 页面交互要求

- 页面刷新后应恢复当前未完成会话，不仅仅恢复历史列表。
- 退出登录后清除内存中的用户态和会话态；重新登录后按 user_id 加载自己的记录。
- AI 口令过期时提示重新验证，不丢失已保存学习会话。
- 错误提示区分身份认证失败、AI 口令失效、模型不可用、输出校验失败和数据保存失败。
- 重要学习步骤提供明确的保存状态，避免误以为已经写入数据库。
- 移动端导航、学习卡片、练习输入和反馈区域必须保持可操作。

## 6. 组件 ID 清单（当前源码）

当前页面中已核验的主要 ID：

```text
chatPanel, themeInput, themeLevel, themeCount,
recommendThemeBtn, themeRecommendations, learningWord,
priorKnowledge, learningGoal, learningStrategy,
reflectionFields, selfConfidence, strategyEffect, messages,
promptInput, sendBtn, clearChat, status, dashboardPanel,
dashboardCount, dashboardBar, dashboardWord, dashboardStrategy,
skillManagerPanel, skillManagerList, skillDocumentViewer,
skillDocumentTitle, closeSkillDocument, skillDocumentContent,
skillManagerStatus, settingsPanel, connectionMode,
localEndpointField, endpoint, model, studioAccessTokenField,
studioAccessToken, testConnection, saveConfig, connectionInfo,
benchmarkPanel, benchmarkModelA, benchmarkModelB,
refreshBenchmarkModels, runBenchmark, benchmarkStatus,
benchmarkResults, promptPanel, systemPrompt, savePrompt,
clearPrompt, learningRecordsPanel, learningRecords,
recordsPanel, records, clearRecords
```

该清单用于架构盘点，不承诺每个 ID 在后续重构中保持不变。任何 DOM 重命名需同步更新事件绑定和测试。
