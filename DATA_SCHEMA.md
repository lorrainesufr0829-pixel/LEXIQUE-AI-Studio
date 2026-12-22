# LEXIQUE AI Studio — 数据模型与权限设计

> 重要：本文件是目标数据设计，不是数据库迁移脚本。以下 Studio 表尚未创建或部署。

## 1. 当前数据库审计摘要

Supabase 项目：LEXIQUE（与正式产品共用项目）。

已核验：

- `public` schema 当前有 15 张业务表。
- 当前有三个 AI 控制表：
  - `lexique_ai_access_control`
  - `lexique_ai_access_attempts`
  - `lexique_ai_rate_limits`
- 三个 AI 控制表均启用 RLS。
- `anon` 与 `authenticated` 对上述表没有直接 SELECT/INSERT/UPDATE/DELETE 表权限；`service_role` 具有管理权限。
- 存在私有 Storage Bucket `lexique-ai-skills`。
- 当前没有发现专门用于 Studio 学习会话、学习事件、元认知评价的独立表。
- Studio 当前主要将学习记录、模型配置、Prompt 和测试记录保存在 localStorage。

上述状态只描述审计时数据库，不代表未来表结构已经部署。

## 2. 数据隔离原则

1. Supabase Auth 的 `auth.users.id` 是身份来源。
2. Studio 学习数据均以 `user_id` 关联 Auth 用户。
3. 每次学习有独立 `session_id`，同一词汇多次学习不得覆盖。
4. 事件记录采用追加式设计；更正通过新事件或明确的修订字段实现。
5. Studio 不写入正式 LEXIQUE 的学习进度、掌握度、复习队列或统计。
6. 正式词汇资源通过受控只读接口读取，Studio 可保存资源引用和必要快照。
7. 所有用户表默认启用 RLS；策略按 `auth.uid() = user_id` 限制访问。

## 3. 建议实体关系

```text
auth.users
   |
   | 1:N
   v
studio_learning_sessions
   | 1:N
   +----------------------> studio_learning_events
   |
   | 1:N
   +----------------------> studio_assessments
   |
   | 1:N
   +----------------------> studio_learning_plans
   |
   ` 1:N
      studio_session_artifacts

studio_prompt_versions
studio_skill_versions
   |                 |
   +---- session snapshot references ----+
```

## 4. 建议数据表

### 4.1 studio_learning_sessions

一行代表一次完整或未完成的学习会话。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | uuid PK | session_id |
| user_id | uuid FK auth.users | 所属用户 |
| target_word | text | 本次目标词 |
| lemma | text nullable | 规范词形 |
| source_type | text | theme_recommendation / lexique_resource / manual |
| source_ref | jsonb nullable | 来源词书或资源引用 |
| learner_level | text nullable | 学习者自报/设置等级 |
| initial_knowledge | text nullable | 学习前诊断 |
| learning_goal | text nullable | 本次目标 |
| selected_strategy | text nullable | 选择策略 |
| status | text | planned / active / paused / completed / abandoned |
| started_at | timestamptz | 开始时间 |
| completed_at | timestamptz nullable | 完成时间 |
| prompt_version_id | uuid nullable | 使用的 Prompt 版本 |
| skill_version_snapshot | jsonb | 本次 Skill 版本快照 |
| model_provider | text nullable | ollama / qwen |
| model_name | text nullable | 模型名 |
| created_at / updated_at | timestamptz | 审计时间 |

约束建议：索引 `(user_id, started_at desc)`、`(user_id, status)`。不要对 `(user_id, target_word)` 建立唯一约束。

### 4.2 studio_learning_events

一次学习过程中发生的每个关键动作一行，作为元认知过程的主要证据。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | uuid PK | 事件 ID |
| session_id | uuid FK | 所属会话 |
| user_id | uuid FK | 冗余归属字段，便于 RLS |
| event_type | text | plan_created / explanation_completed / exercise_created / answer_submitted / answer_graded / monitoring_note / self_assessed / next_plan_created |
| stage | text | planning / action / monitoring / evaluation / regulation |
| payload | jsonb | 事件特定数据 |
| sequence_no | integer | 会话内顺序 |
| occurred_at | timestamptz | 发生时间 |
| created_at | timestamptz | 入库时间 |

建议对 `(session_id, sequence_no)` 建唯一约束。事件原则上追加写入，不删除旧事件来替代新事件。

### 4.3 studio_assessments

结构化保存学习者自评和系统评价。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | uuid PK | 评价 ID |
| session_id | uuid FK | 所属会话 |
| user_id | uuid FK | 所属用户 |
| assessment_type | text | baseline / formative / final / self |
| confidence_score | smallint nullable | 掌握信心量表，需固定量表定义 |
| strategy_effect | text nullable | 策略效果自评 |
| answer_correct | boolean nullable | 练习是否正确 |
| evidence | jsonb | 评价依据 |
| reflection | text nullable | 学习者反思 |
| assessed_at | timestamptz | 评价时间 |

### 4.4 studio_learning_plans

保存智能体生成的计划及其执行状态。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | uuid PK | 计划 ID |
| session_id | uuid FK | 关联会话 |
| user_id | uuid FK | 所属用户 |
| plan_stage | text | initial / regulation / follow_up |
| objectives | jsonb | 可检验目标 |
| strategy | jsonb | 策略与理由 |
| tasks | jsonb | 任务清单 |
| success_criteria | jsonb | 成功标准 |
| rationale | text | 面向学习者的教学理由，不是隐藏思考 |
| status | text | proposed / accepted / in_progress / completed / superseded |
| created_at / updated_at | timestamptz | 时间 |

### 4.5 studio_prompt_versions

| 字段 | 类型 | 说明 |
|---|---|---|
| id | uuid PK | 版本 ID |
| version | text unique | 版本号 |
| content | text | Prompt 内容 |
| status | text | draft / active / archived |
| created_by | uuid nullable | 管理者 |
| created_at | timestamptz | 创建时间 |

### 4.6 studio_skill_versions

| 字段 | 类型 | 说明 |
|---|---|---|
| id | uuid PK | 版本 ID |
| skill_key | text | Skill 唯一标识 |
| version | text | 版本号 |
| spec_path | text | 对应 SKILL.md 路径或受控存储引用 |
| implementation_version | text | JS 实现版本 |
| status | text | active / archived |
| created_at | timestamptz | 创建时间 |

### 4.7 studio_session_artifacts（可选）

用于保存结构化模型输出、练习题、词义分析结果等较大的会话产物。敏感内容应设置保留策略，不默认保存完整原始模型请求/响应。

## 5. RLS 与权限矩阵

| 资源 | anon | authenticated 用户 | Edge Function service role |
|---|---|---|---|
| Studio sessions | 无访问 | 仅自己的行 | 按服务端业务需要 |
| Studio events | 无访问 | 仅自己的行 | 按服务端业务需要 |
| Studio assessments | 无访问 | 仅自己的行 | 按服务端业务需要 |
| Studio plans | 无访问 | 仅自己的行 | 按服务端业务需要 |
| Prompt/Skill versions | 无直接写权限 | 只读已发布版本（如开放） | 管理 |
| AI access control | 无访问 | 无直接访问 | 管理 |
| AI access attempts | 无访问 | 无直接访问 | 管理 |
| AI rate limits | 无访问 | 无直接访问 | 管理 |
| Formal vocabulary resources | 无访问或公开只读按现有策略 | 通过受控只读接口 | 最小权限读取 |

建议用户表策略：

- SELECT：`auth.uid() = user_id`
- INSERT：`auth.uid() = user_id`
- UPDATE：`auth.uid() = user_id`，并限制允许更新的字段
- DELETE：默认不开放；如需删除由明确的用户数据管理流程执行

对所有表启用 RLS 并验证 grants；RLS 本身不能替代 SQL 权限配置。

## 6. 词汇资源引用

Studio 不复制或改写正式产品的学习进度。词汇资源引用应优先保存：

- 来源类型；
- 正式资源 ID（如存在）；
- 词汇 lemma；
- 展示所需的最小字段快照；
- 获取时间和资源版本（如有）。

若正式资源 ID 不稳定，应保存来源快照以保证历史会话可解释。资源快照不能成为写回正式词库的通道。

## 7. 数据完整性与研究可追溯性

- 会话创建、事件追加和状态更新应使用事务或可重试的幂等接口。
- 每个事件有会话内序号或稳定幂等键，避免网络重试重复计数。
- 保留 Prompt、Skill、模型和评分规则版本。
- 区分模型生成内容、程序验证结果和学习者自评。
- 记录时间戳、耗时和错误类型，但避免收集不必要的个人信息。
- 明确研究数据保留、导出、匿名化和删除规则。

## 8. 实施前检查

建表前需再次核验实际 Supabase schema、现有命名、迁移管理方式、Auth 外键和 Storage policy；由迁移脚本创建表、索引、约束、RLS 和 grants，并在测试用户 A/B 下验证互相不可见。本文不授权直接执行数据库变更。
