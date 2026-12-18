# 外部试用访问控制（实施分支）

本改动为 LEXIQUE AI Studio 增加独立的外部访问控制后端，不触碰正式 LEXIQUE 网站。

## Supabase 数据库

在 **LEXIQUE AI Studio 专用** Supabase 项目 SQL Editor 执行：
`supabase/migrations/20261218_external_trial_access.sql`

表仅允许 service_role 访问，不向 anon/authenticated 开放。登录失败只保存客户端地址的 SHA-256 摘要，不保存原始 IP；每个摘要在 15 分钟内最多允许 10 次错误密码尝试，成功登录不会占用失败次数，旧记录在后续验证请求中清理。

## Skill 资源上传（必须在发布前完成）

迁移会创建私有 Storage bucket：`lexique-ai-skills`。在合并删除旧公开文件的改动之前，先从当前 `main` 分支下载以下 7 个文件，并上传到该 bucket，保留完全相同的对象路径：

- `js/skills/theme-vocabulary.js`
- `js/skills/word-meaning-analysis.js`
- `js/skills/vocabulary-practice.js`
- `js/skills/registry.js`
- `skills/theme-vocabulary-recommendation/SKILL.md`
- `skills/word-meaning-analysis/SKILL.md`
- `skills/vocabulary-practice-feedback/SKILL.md`

bucket 必须保持 **Private**。Edge Function 只在管理员身份验证成功后，使用 service-role key 读取这些对象；不要创建公开 URL，也不要把文件内容重新提交到公开仓库。

## Edge Function Secrets

为 `lexique-ai-trial` 配置：
- `QIANWEN_API_KEY`：现有千问 API Key
- `LEXIQUE_AI_ACCESS_TOKEN`：管理员专用口令（保留现有值，不发给外部用户）
- `LEXIQUE_AI_SESSION_SECRET`：新生成的高强度随机字符串（至少 32 字节）
- `SUPABASE_URL` 与 `SUPABASE_SERVICE_ROLE_KEY`：Studio Supabase 项目 URL 和 service-role key

Service-role key 和千问 API Key 只能保存在 Supabase Function Secrets，不能放进 HTML、JavaScript、GitHub Pages 或发给外部试用者。

在 Windows PowerShell 中生成 `LEXIQUE_AI_SESSION_SECRET` 可使用以下命令（不要把生成结果发到聊天或提交到 GitHub）：

```powershell
$bytes = New-Object byte[] 48
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
[Convert]::ToBase64String($bytes)
$rng.Dispose()
```

## 权限模型

- 管理员请求使用 `x-studio-admin-token`；为兼容现有 Studio，暂时也接受原有 `x-studio-access-token`。
- 外部用户通过 `verify-password` 输入共享通行密码，获得 7 天 HMAC 签名会话。
- `set-password` 仅管理员可调用；每次更换密码递增 token_version，旧会话即时失效。
- `tags`、管理员状态和密码轮换均要求管理员身份；外部会话只能调用 `chat`。
- 外部试用页提供主题词汇推荐、词义分析、练习生成、答案反馈和学习对话，不加载 Skill registry 或 Skill 文档。
- 外部用户的教学系统提示词由 Edge Function 在服务端注入；外部请求中的 system 消息会被剔除，不能通过浏览器改写管理员/教学端系统提示词。
- 密码使用 PBKDF2-SHA256（310,000 次迭代）加随机盐保存。

## 重要部署说明

本分支已将 3 个 Skill 模块、registry 和 3 份 SKILL.md 文档移入 Edge Function 的管理员专用资源接口（`skill-source`），并从本分支当前静态文件树中删除原公开路径。管理员工作台现在先验证管理员口令，再加载这些资源；外部试用页面不包含 Skill 管理入口，也不能调用该资源接口。

**历史版本提醒：** 原 Skill 文件曾存在于公开 GitHub 仓库的历史提交中。删除当前文件路径不会自动清除 Git 历史里的旧版本，因此不能把这次修改描述为彻底抹除了过去的公开记录。如果还要求阻止他人从旧提交恢复源码，需要另行清理 Git 历史或迁移到干净的私有仓库；这会改写仓库历史，不应在未确认的情况下擅自执行。

本分支尚未合并或部署。部署前必须确认迁移执行在 LEXIQUE AI Studio 专用 Supabase 项目，而非正式 LEXIQUE 网站项目；还必须先部署并验证新的 Edge Function，再发布更新后的管理员页面。

## 推荐部署顺序

1. 在 LEXIQUE AI Studio 专用 Supabase 项目执行迁移 SQL。
2. 将上面列出的 7 个文件上传到私有 bucket，并确认对象路径完全一致。
3. 检查/配置 Function Secrets，保留现有管理员口令和千问 API Key。
4. 从本分支部署更新后的 `lexique-ai-trial` Edge Function。
5. 先打开 `admin-access.html` 检查配置并设置共享通行密码；再测试管理员工作台能否加载 Skills。
6. 确认管理员工作台和外部试用页均正常后，再合并 PR，让 GitHub Pages 发布新页面。

**不要先合并 PR 再部署 Edge Function**：新版本管理员页面会先调用管理员验证和私有 Skill 资源接口；若后端尚未更新，工作台会停留在管理员验证页。
