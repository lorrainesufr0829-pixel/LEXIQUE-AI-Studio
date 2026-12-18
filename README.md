# LEXIQUE AI Studio

**LEXIQUE AI** 是用于法语词汇学习智能体教学设计、元认知策略验证和本地模型测试的原型工作区。面向法语 B1–C1 学习者，重点探索主题词汇、词义辨析、语境练习与学习监控。

> 最终面向学习者的 AI 智能体将嵌入正式 LEXIQUE 网站，以悬浮图标和侧边栏方式提供服务。本仓库保留原型研究和管理员/开发测试工具，不再作为独立的公开学习入口。

## 一、研究与教学设计
本项目围绕计划（Planning）、监控（Monitoring）、评价（Evaluation）和调节（Regulation）组织 AI 支持的词汇自主学习流程。学习者主动设定目标、选择策略、完成练习并进行自我评价；智能体提供支架、证据反馈和调整建议。

## 二、与正式 LEXIQUE 的关系
- 正式用户通过 LEXIQUE 的 Supabase Auth 邮箱和密码登录。
- 使用 AI 智能体时，再进行 AI 专属口令验证；这不是第二套用户账户。
- 正式网站和 AI 服务共用 Supabase 项目 `uccznppecrkdbgykrucx`。
- AI 仅在当前登录用户的 JWT 与 RLS 权限范围内读取该用户的词汇、学习进度和复习数据。
- AI 专用访问控制、Private Storage、Skills 和 Function Secrets 与正式学习数据分开管理。

## 三、Edge Function 源代码归属
`lexique-ai-trial` 的唯一部署源代码位于正式网站仓库：

`lorrainesufr0829-pixel/FRENCH-LEXIQUES/supabase/functions/lexique-ai-trial/index.ts`

不要在本仓库建立或部署同名 Edge Function。两个仓库使用同一个 Supabase 项目，部署同名函数会覆盖线上版本。

## 四、本地模型测试
1. 安装并启动 Ollama。
2. 按需下载 `qwen2.5:3b` 或 `qwen3:4b`。
3. 使用本地静态服务器打开管理员工作台。
4. 在模型连接设置中检测 Ollama 服务。

本地原型测试记录不自动写入正式 LEXIQUE 学习数据；正式学习记录由 LEXIQUE 网站统一管理。
