# LEXIQUE AI Studio — 总体技术架构

> 架构基线：v1.0  
> 状态：审计后设计基线，待分阶段实施  
> 本文区分「当前已观察到的实现」与「目标架构」。目标设计不代表已经部署。

## 1. 项目定位

LEXIQUE AI Studio 是独立部署、独立访问的法语词汇学习智能体研究原型。它服务于「元认知策略下的法语词汇学习智能体设计与应用研究」，不承担 LEXIQUE 正式产品的日常学习进度管理。

核心教学闭环：

1. Planning：诊断学习者已有知识，明确目标，选择策略并形成计划。
2. Learning / Action：执行词汇讲解与语境练习。
3. Monitoring：记录学习者表现、困难和策略使用情况。
4. Evaluation：依据练习证据与学习者自评评估目标达成情况。
5. Regulation：根据评价结果形成下一轮学习或复习计划，并追踪执行。

元认知阶段必须由真实事件和持久化记录支撑，不以表单是否填写作为完成依据。

## 2. 系统边界

### 独立部分

- Studio 前端、代码仓库、GitHub Pages 部署独立。
- Studio 拥有自己的学习会话、学习事件、反馈和研究数据表。
- Studio 的学习记录与 LEXIQUE 正式产品的学习记录完全隔离。
- Studio 不直接更新正式产品的掌握度、复习日期、SM-2 参数或学习统计。

### 共享部分

- 身份认证：复用 LEXIQUE 所属 Supabase 项目的 Supabase Auth 用户身份。
- 词汇资源：通过受控、只读接口获取 LEXIQUE 的词汇/词书内容。
- AI 服务：通过受控 Edge Function 调用云端 Qwen；本地 Ollama 作为可选模型提供方。
- Skills 文档可由服务端受控读取；浏览器端不持有服务角色密钥。

## 3. 逻辑架构

```text
Learner / Researcher
        |
        v
LEXIQUE AI Studio (独立 GitHub Pages)
  |-- UI / Navigation
  |-- Learning Orchestrator
  |-- Metacognitive State Machine
  |-- Skill Registry & Validators
  |-- Model Provider Adapter
  |-- Study Data Repository
        |
        +------ Supabase Auth (共享身份)
        |
        +------ Studio Data API / RLS
        |          |-- sessions
        |          |-- events
        |          |-- assessments
        |          |-- plans
        |          |-- prompt & skill versions
        |
        +------ Controlled Lexique Read API
        |          `-- formal vocabulary resources (read-only)
        |
        +------ AI Edge Function
        |          |-- user JWT validation
        |          |-- 7-day Studio access session
        |          |-- rate limit / audit
        |          `-- Qwen provider
        |
        `------ Local Ollama (optional, local endpoint)
```

## 4. 身份与 AI 访问认证

身份认证和 AI 功能授权是两个不同层次，不可互相替代。

### 目标流程

1. 用户先通过 Supabase Auth 使用邮箱/密码登录。
2. Studio 从 Supabase Auth session 获取用户 access token。
3. 用户输入独立的 Studio AI 访问口令。
4. 前端通过 HTTPS 将用户 JWT 和口令提交给 Edge Function。
5. Edge Function 验证 JWT、校验口令、检查限流，并签发短期可验证的 Studio session token（目标有效期 7 天）。
6. 后续 AI 请求携带用户 JWT、Supabase anon/publishable API key（按项目当前客户端配置）和 Studio session token。
7. 服务端每次请求重新验证身份、Studio session、权限和限流；不能只相信浏览器 localStorage 中的状态。
8. 退出登录、口令轮换或 token_version 变化后，旧会话应失效。

### 请求头约定（目标）

- `Authorization: Bearer <supabase-user-access-token>`
- `apikey: <supabase-anon-or-publishable-key>`
- `x-studio-session-token: <short-lived-studio-token>`
- `Content-Type: application/json`

具体头名称和载荷须与 Edge Function 实现统一后，写入 API 契约并做集成测试。不要在前端放置 service_role key、Qwen API key 或其他服务端秘密。

### 当前审计发现

- 线上 `lexique-ai-trial` 为 ACTIVE，部署版本 10，`verify_jwt=false`，由函数内部承担自定义认证。
- 当前 Studio `index.html` 的 `localFetch()` 添加 `x-studio-access-token` 和 `x-studio-action`，但未发现 Supabase Auth session 获取、Authorization Bearer、apikey 或 `x-studio-session-token` 的实现。
- 当前连接检测通过模型 `tags` 路径；线上函数对相关操作存在管理员权限限制，不适合作为普通用户连接检测。
- 因此，认证闭环需要前后端一起修复，不能只修改某一个请求头。

## 5. 模型调用架构

统一抽象模型提供方：

- Local Ollama：默认可选本地模型，例如 qwen2.5:3b，qwen3:4b 可作为备用；端点、模型名由用户配置。
- Cloud Qwen：只通过 Supabase Edge Function 代理；密钥仅保存在 Supabase Secrets。
- Learning Orchestrator 不直接拼接各模型厂商的网络细节，而调用统一的 provider adapter。
- 对模型输出执行 JSON/schema、词汇字段、题目答案和安全性校验；失败时重试次数有限，并提供可理解的错误提示。
- 记录 provider、model、prompt_version、skill_version、耗时、token 用量（若可得）和校验结果，不记录隐藏推理过程。

## 6. Skills 与提示词

Skill 分为三层：

1. Skill specification：`skills/**/SKILL.md`，描述教学目标、输入输出、流程与质量标准。
2. Skill implementation：`js/skills/*.js`，执行指令构造、结构校验、解析和确定性评分。
3. Skill registry：注册 Skill 元数据、版本、启停状态和适用流程。

System Prompt 与 Skill 均应有明确版本号。学习会话保存当时使用的版本，保证研究结果可追溯。不得把模型内部 thinking 当作教学反馈展示；用户可见内容应是结论、教学解释、证据和下一步建议。

## 7. 数据与隐私原则

- 所有 Studio 学习数据以 Supabase Auth 的 `user_id` 归属。
- 每个学习过程有独立 `session_id`；同一个词的多次学习必须保留多条会话记录。
- 事件追加写入，避免通过「按词删除旧记录」覆盖历史。
- RLS 默认拒绝；用户仅能读取/写入自己的 Studio 数据。
- 服务端管理的口令哈希、访问尝试、限流表仅由受信任服务端角色访问。
- 从正式 LEXIQUE 读取词汇时采用只读、最小字段、最小权限接口。
- 数据删除、导出和研究数据匿名化应有明确策略。

## 8. 部署与环境

- Studio 前端：独立 GitHub 仓库与 Pages。
- Edge Function：继续使用 LEXIQUE Supabase 项目，但以明确的 API 契约服务 Studio。
- 数据库：在共享 Supabase 项目中建立 Studio 专属表，命名统一使用 `studio_` 前缀或独立 schema；最终选择需在迁移前核验项目限制并确认。
- 环境配置区分开发/测试/生产；前端仅包含公开项目 URL 和 anon/publishable key。
- 不把本地 Ollama 地址或云端密钥写入仓库。

## 9. 当前风险与优先级

| 优先级 | 风险 | 处理方向 |
|---|---|---|
| P0 | 前端和 Edge Function 认证协议不匹配 | 先定义契约，再联动修复和集成测试 |
| P1 | 学习记录仅存 localStorage、同词覆盖 | 建立独立会话/事件数据层 |
| P1 | 元认知状态由表单推断 | 事件驱动状态机 |
| P1 | thinking 内容可展开 | 移除内部推理展示 |
| P2 | Prompt/Skill 版本不可追溯 | 版本化并写入会话快照 |
| P2 | 自动化回归不足 | 建立单元、集成和端到端测试 |

## 10. 非目标

- 不把 Studio 的学习进度同步回 LEXIQUE 正式学习系统。
- 不在本阶段重写 LEXIQUE 正式产品。
- 不以拆分文件数量作为架构质量指标。
- 不向学习者展示模型隐藏思考链。
- 不把当前设计文档中的目标表结构误认为已部署数据库。
