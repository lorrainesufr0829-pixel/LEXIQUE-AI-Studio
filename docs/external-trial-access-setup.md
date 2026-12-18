# 外部试用访问控制（实施分支）

本改动为 LEXIQUE AI Studio 增加独立的外部访问控制后端。**AI Studio 与正式 LEXIQUE 共用同一个 Supabase 项目**，但使用独立的 Edge Function、访问控制表、私有 Skill Storage bucket 和 Function Secrets；不修改正式词汇、用户进度、Auth 等业务表，也不把外部试用数据写入正式学习数据。

## Supabase 项目与数据库

所有 Supabase 操作均在正式 **LEXIQUE** 项目（project ref：`uccznppecrkdbgykrucx`）内进行。不要创建或切换到另一个 Supabase 项目。

在该项目 SQL Editor 执行：
`supabase/migrations/20261218_external_trial_access.sql`

本迁移只创建 AI Studio 专用的 `lexique_ai_access_control`、`lexique_ai_access_attempts` 两张访问控制表，以及私有 Storage bucket `lexique-ai-skills`；不会改动正式词汇、用户进度或 Auth 表。访问控制表仅允许 service_role 访问，不向 anon/authenticated 开放。登录失败只保存客户端地址的 SHA-256 摘要，不保存原始 IP；每个摘要在 15 分钟内最多允许 10 次错误密码尝试，成功登录不会占用失败次数，旧记录在后续验证请求中清理。

## Skill 资源上传（必须在发布前完成）

迁移会创建私有 Storage bucket：`lexique-ai-skills`。从当前 `main` 分支下载以下 7 个文件，并上传到该 bucket，保留完全相同的对象路径：

- `js/skills/theme-vocabulary.js`
- `js/skills/word-meaning-analysis.js`
- `js/skills/vocabulary-practice.js`
- `js/skills/registry.js`
- `skills/theme-vocabulary-recommendation/SKILL.md`
- `skills/word-meaning-analysis/SKILL.md`
- `skills/vocabulary-practice-feedback/SKILL.md`

bucket 必须保持 **Private**。Edge Function 只在管理员身份验证成功后，使用 service-role key 读取这些对象；不要创建公开 URL，也不要把文件内容重新提交到公开仓库。

## Edge Function Secrets

在共用的 **LEXIQUE** Supabase 项目中，为 `lexique-ai-trial` 配置：

- `QIANWEN_API_KEY`：现有千问 API Key
- `LEXIQUE_AI_ACCESS_TOKEN`：管理员专用口令（保留现有值，不发给外部用户）
- `LEXIQUE_AI_SESSION_SECRET`：新生成的高强度随机字符串（至少 32 字节）
- `SUPABASE_URL`：当前 LEXIQUE 项目的 Project URL
- `SUPABASE_SERVICE_ROLE_KEY`：当前 LEXIQUE 项目的 service_role key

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

本分支尚未合并或部署。部署前需先在共用的 LEXIQUE Supabase 项目完成迁移、私有文件上传和 Secrets 配置，再部署新的 Edge Function 并验证；最后才合并 PR 发布更新后的页面。

## 推荐部署顺序

1. 在 **LEXIQUE** Supabase 项目（`uccznppecrkdbgykrucx`）确认迁移已执行；迁移只涉及 AI Studio 专用访问控制对象。
2. 将上面列出的 7 个文件上传到该项目的私有 bucket，并确认对象路径完全一致。
3. 检查/配置 Function Secrets，保留现有管理员口令和千问 API Key，并设置 Session Secret、Project URL 和 service_role key。
4. 从本分支部署更新后的 `lexique-ai-trial` Edge Function。
5. 先打开 `admin-access.html` 检查配置并设置共享通行密码；再测试管理员工作台能否加载 Skills。
6. 确认管理员工作台和外部试用页均正常后，再合并 PR，让 GitHub Pages 发布新页面。

**不要先合并 PR 再部署 Edge Function**：新版本管理员页面会先调用管理员验证和私有 Skill 资源接口；若后端尚未更新，工作台会停留在管理员验证页。

## 3 个 Skill 的独立管理与验收

这里的“7 个文件”不是 7 个 Skill，而是 3 个独立 Skill 的运行模块、统一注册表和各自的说明文档。管理员工作台按 Skill 卡片分别管理，不需要把它们合并成一个大 Skill：

| Skill | 运行模块 | 独立说明文档 | 管理员快速测试 |
|---|---|---|---|
| 主题词汇推荐 | `js/skills/theme-vocabulary.js` | `skills/theme-vocabulary-recommendation/SKILL.md` | 环境保护主题，B2–C1，10 个词；检查数量、去重、语义分支覆盖和词库约束 |
| 法语词义分析与辨析 | `js/skills/word-meaning-analysis.js` | `skills/word-meaning-analysis/SKILL.md` | `incontournable`；检查六个固定部分、词性、语义辨析、搭配和完整法语例句 |
| 法语词汇练习生成与反馈 | `js/skills/vocabulary-practice.js` | `skills/vocabulary-practice-feedback/SKILL.md` | `incontournable`；检查单空题、目标词不泄露、JSON 字段完整，并分别提交正确/错误答案检查反馈 |

`js/skills/registry.js` 是注册表，负责登记三个 Skill 的 ID、名称、版本、说明、运行模块和文档路径；它不是第四个 Skill。

在管理员工作台的“Skill 管理”区域，每张卡片均提供独立启用/停用、查看对应 `SKILL.md` 和快速测试。启停状态目前保存在管理员当前浏览器的 localStorage 中，不会删除私有 Storage 文件，也不会自动同步到其他管理员设备。快速测试用于启动对应流程；模型生成结果仍需按下表人工验收。

### 验收标准

- **主题词汇推荐：** 返回数量必须与设置一致；不得重复；环境保护主题不得出现受控词库以外的词；语义分支覆盖符合该 Skill 的规则。
- **词义分析：** 六个标题必须齐全；法语例句必须完整；近义表达差异必须有真实语义依据。程序结构检查通过不等于语言事实已被证明正确。
- **练习与反馈：** 题面必须恰好一个 `______`；目标词不能提前泄露；题目必须完整自然。正确答案应判定正确，错误答案应显示标准答案、语境依据和学习监控提示。当前答案匹配严格，不自动接受词形变化或同义表达。
- **文档：** 每个 Skill 的“查看 SKILL.md”只能读取自身文档路径；三份文档分别维护，不用一份总文档替代。

### 私有 Storage 上传后的逐项检查

1. 在 Supabase Storage 的 `lexique-ai-skills` 私有 bucket 中确认上述 7 个对象均存在，路径和大小写完全一致。
2. 使用管理员身份登录 Studio，逐张打开三份 `SKILL.md`，确认内容分别对应各自 Skill。
3. 分别运行三张卡片的快速测试，确认调用的是对应 Skill，而不是其他模块。
4. 分别停用一个 Skill，确认它对应的功能被阻止；重新启用后恢复。其他两个 Skill 应继续可用。
5. 使用外部试用会话请求 Skill 文档或管理接口，必须被拒绝；外部页面不得出现 Skill 管理入口。

只有以上检查全部通过，才将 3 个 Skill 的私有资源加载与独立管理标记为验收完成。
