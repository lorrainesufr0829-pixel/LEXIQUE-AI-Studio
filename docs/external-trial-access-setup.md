# 外部试用访问控制（实施分支）

本改动为 LEXIQUE AI Studio 增加独立的外部访问控制后端，不触碰正式 LEXIQUE 网站。

## Supabase 数据库
在 **LEXIQUE AI Studio 专用** Supabase 项目 SQL Editor 执行：
`supabase/migrations/20261218_external_trial_access.sql`

表仅允许 service_role 访问，不向 anon/authenticated 开放。

## Edge Function Secrets
为 `lexique-ai-trial` 配置：
- `QIANWEN_API_KEY`：现有千问 API Key
- `LEXIQUE_AI_ACCESS_TOKEN`：管理员专用口令（保留现有值，不发给外部用户）
- `LEXIQUE_AI_SESSION_SECRET`：新生成的高强度随机字符串（至少 32 字节）
- `SUPABASE_URL` 与 `SUPABASE_SERVICE_ROLE_KEY`：Studio Supabase 项目 URL 和 service-role key

## 权限模型
- 管理员请求使用 `x-studio-admin-token`。
- 外部用户通过 `verify-password` 输入共享通行密码，获得 7 天 HMAC 签名会话。
- `set-password` 仅管理员可调用；每次更换密码递增 token_version，旧会话即时失效。
- Skills 不在本 Edge Function 的外部动作列表中，外部请求不能调用 Skill 管理接口。
- 密码使用 PBKDF2-SHA256（310,000 次迭代）加随机盐保存；验证尝试写入独立表并限流。

## 重要部署说明
当前静态站点的前端 Skill 文件仍可能被直接访问。**仅隐藏导航或限制 API 动作不能保护已发布的 JS/SKILL.md 文件**。因此在将外部试用页面发布给他人之前，必须将 Skill 源码从公开 Pages 可访问路径移走，并将管理员工作台部署到受保护的内部入口；本分支暂不擅自删除现有 Skill 文件或替换现有前端，避免破坏你正在使用的管理员工作台。
