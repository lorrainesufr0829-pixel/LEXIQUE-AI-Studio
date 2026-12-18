# 外部试用访问控制（实施分支）

本改动为 LEXIQUE AI Studio 增加独立的外部访问控制后端，不触碰正式 LEXIQUE 网站。

## Supabase 数据库

在 **LEXIQUE AI Studio 专用** Supabase 项目 SQL Editor 执行：
`supabase/migrations/20261218_external_trial_access.sql`

表仅允许 service_role 访问，不向 anon/authenticated 开放。登录失败只保存客户端地址的 SHA-256 摘要，不保存原始 IP；每个摘要在 15 分钟内最多允许 10 次错误密码尝试，成功登录不会占用失败次数，旧记录在后续验证请求中清理。

## Edge Function Secrets

为 `lexique-ai-trial` 配置：
- `QIANWEN_API_KEY`：现有千问 API Key
- `LEXIQUE_AI_ACCESS_TOKEN`：管理员专用口令（保留现有值，不发给外部用户）
- `LEXIQUE_AI_SESSION_SECRET`：新生成的高强度随机字符串（至少 32 字节）
- `SUPABASE_URL` 与 `SUPABASE_SERVICE_ROLE_KEY`：Studio Supabase 项目 URL 和 service-role key

Service-role key 和千问 API Key 只能保存在 Supabase Function Secrets，不能放进 HTML、JavaScript、GitHub Pages 或发给外部试用者。

## 权限模型

- 管理员请求使用 `x-studio-admin-token`；为兼容现有 Studio，暂时也接受原有 `x-studio-access-token`。
- 外部用户通过 `verify-password` 输入共享通行密码，获得 7 天 HMAC 签名会话。
- `set-password` 仅管理员可调用；每次更换密码递增 token_version，旧会话即时失效。
- `tags`、管理员状态和密码轮换均要求管理员身份；外部会话只能调用 `chat`。
- 外部试用页提供主题词汇推荐、词义分析、练习生成、答案反馈和学习对话，不加载 Skill registry 或 Skill 文档。
- 外部用户的教学系统提示词由 Edge Function 在服务端注入；外部请求中的 system 消息会被剔除，不能通过浏览器改写管理员/教学端系统提示词。
- 密码使用 PBKDF2-SHA256（310,000 次迭代）加随机盐保存。

## 重要部署说明

当前静态站点的管理员工作台仍通过公开的 GitHub Pages 提供，Skill 文件也仍可能被直接访问。**仅隐藏导航或限制 API 动作不能保护已发布的 JS/SKILL.md 文件**。因此在将外部试用页面正式发布给他人之前，必须将 Skill 源码从公开 Pages 可访问路径移走，并将管理员工作台部署到受保护的内部入口。

本分支暂不擅自删除现有 Skill 文件或替换现有前端，避免破坏正在使用的管理员工作台。部署前还必须确认迁移执行在 LEXIQUE AI Studio 专用 Supabase 项目，而非正式 LEXIQUE 网站项目。
