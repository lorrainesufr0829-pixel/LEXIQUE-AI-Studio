# LEXIQUE AI Studio — 模块与文件责任映射

> 本文依据当前仓库源码整理。文件拆分方案属于目标设计，尚未实施。

## 1. 当前仓库文件树

```text
LEXIQUE-AI-Studio/
|-- .nojekyll
|-- README.md
|-- index.html
|-- css/
|   `-- studio.css
|-- js/
|   `-- skills/
|       |-- registry.js
|       |-- theme-vocabulary.js
|       |-- word-meaning-analysis.js
|       `-- vocabulary-practice.js
`-- skills/
    |-- README.md
    |-- theme-vocabulary-recommendation/SKILL.md
    |-- word-meaning-analysis/SKILL.md
    `-- vocabulary-practice-feedback/SKILL.md
```

共 13 个文件（含 `.nojekyll`）。

## 2. 当前文件责任

| 文件 | 当前责任 | 主要依赖 / 使用者 |
|---|---|---|
| `index.html` | 页面 DOM、面板切换、状态管理、对话、模型请求、localStorage、学习流程、仪表盘和测试 | 所有页面组件；调用 Skill JS |
| `css/studio.css` | 页面整体布局、组件样式、消息、卡片、面板、响应式样式 | `index.html` |
| `js/skills/theme-vocabulary.js` | 主题词汇指令构建、返回结果校验和补全 | `index.html` |
| `js/skills/word-meaning-analysis.js` | 词义分析指令与回答结构审查 | `index.html` |
| `js/skills/vocabulary-practice.js` | 练习指令、题目解析校验、答案评估与反馈构建 | `index.html` |
| `js/skills/registry.js` | Skill 注册、元数据与管理界面所需信息 | `index.html`、各 Skill |
| `skills/**/SKILL.md` | 教学规范、输入输出约束、流程和质量标准 | Skill 管理器/服务端文档读取 |
| `README.md` | 项目介绍、配置与使用说明 | 开发者/研究者 |
| `skills/README.md` | Skill 目录说明 | 开发者/研究者 |

## 3. 当前浏览器持久化键

源码中识别到的 localStorage key：

| Key | 当前用途 | 目标处理 |
|---|---|---|
| `endpoint` | 模型端点配置 | 可保留在本地设备配置 |
| `model` | 模型名称 | 可保留在本地设备配置 |
| `model-role-migrated` | 模型配置迁移标记 | 迁移完成后评估移除 |
| `connection-mode` | 本地/云端模式 | 可保留在本地设备配置 |
| `studio-access-token` | 当前 Studio 访问凭据缓存 | 改为安全、短期会话管理；不得作为唯一授权依据 |
| `system-prompt` | 当前 Prompt 文本 | 改为版本化持久化，localStorage 仅可作草稿缓存 |
| `records` | 模型测试记录 | 评估是否需跨设备保存 |
| `vocab-progress` | 学习记录/进度 | 迁移至 Studio 数据库，按 session 追加保存 |

不得把 localStorage 中的 user_id 或 token 存在性当作服务端身份验证。

## 4. 当前主要调用关系

```text
index.html
 |-- ThemeVocabularySkill
 |     `-- buildInstruction / validateAndEnrich
 |
 |-- WordMeaningSkill
 |     `-- buildInstruction / auditResponse
 |
 |-- VocabularyPracticeSkill
 |     |-- buildInstruction
 |     |-- parseAndValidate
 |     |-- evaluateAnswer
 |     `-- buildFeedback
 |
 |-- Skill Registry
 |     `-- 注册与管理 Skill
 |
 |-- localFetch()
 |     |-- Local Ollama API
 |     `-- Cloud Supabase Edge Function
 |
 `-- localStorage
       |-- 模型配置
       |-- Prompt
       |-- 测试记录
       `-- 学习记录
```

## 5. index.html 的职责拆分目标

不进行一次性大规模拆分。建议按以下边界渐进抽离：

| 目标模块 | 建议路径 | 职责 |
|---|---|---|
| App bootstrap | `js/app/bootstrap.js` | 初始化、依赖装配、页面启动 |
| Auth client | `js/services/auth-service.js` | Supabase Auth session、登录/登出、刷新 |
| Studio access | `js/services/studio-access-service.js` | AI 口令验证、7 天会话和过期处理 |
| API client | `js/services/ai-api-client.js` | 统一请求头、错误分类、超时和重试 |
| Model providers | `js/services/model-provider.js` | Ollama/Qwen 统一适配 |
| Learning session | `js/learning/session-controller.js` | 会话生命周期和恢复 |
| Metacognition | `js/learning/metacognition.js` | Planning/Monitoring/Evaluation/Regulation 状态机 |
| Learning repository | `js/data/learning-repository.js` | 会话、事件、评价、计划读写 |
| Dashboard | `js/ui/dashboard.js` | 从事件数据计算真实进度 |
| Prompt repository | `js/data/prompt-repository.js` | Prompt 版本、发布与回滚 |
| Skill registry | `js/skills/registry.js` | 保留并完善当前注册机制 |
| UI modules | `js/ui/*.js` | 各面板渲染与事件绑定 |

最终采用 ES Modules 还是其他加载方式，应结合 GitHub Pages 静态部署、浏览器兼容性和测试工具决定。

## 6. CSS 责任目标

目前单个 `studio.css` 承担全部样式。初期不急于拆分。待 DOM 组件稳定后，可按 tokens、layout、components、panels 分层，并确保每个组件有明确样式归属，避免重复覆盖。

## 7. 关键治理原则

- 页面层只负责展示与交互，不直接承担数据库和认证细节。
- Learning Orchestrator 不直接操作 localStorage 或 Supabase SDK。
- 所有学习记录通过 Repository 接口读写。
- 所有 AI 请求经过统一 API client。
- Skill 的教学规范与程序校验保持一致，并记录版本。
- 模型隐藏思考内容不得进入用户可见消息组件。
- 每个模块需有可独立验证的输入输出和测试。
