# LEXIQUE AI Skills

本目录保存每个 Skill 的独立教学规范。每个 Skill 必须有独立目录和 `SKILL.md`。

| Skill ID | 名称 | 运行模块 | 规范文档 |
|---|---|---|---|
| `theme-vocabulary-recommendation` | 主题词汇推荐 | `js/skills/theme-vocabulary.js` | [SKILL.md](./theme-vocabulary-recommendation/SKILL.md) |
| `word-meaning-analysis` | 法语词义分析与辨析 | `js/skills/word-meaning-analysis.js` | [SKILL.md](./word-meaning-analysis/SKILL.md) |
| `vocabulary-practice-feedback` | 法语词汇练习生成与反馈 | `js/skills/vocabulary-practice.js` | [SKILL.md](./vocabulary-practice-feedback/SKILL.md) |

## 统一约定
- 每个 Skill 独立维护 ID、版本、职责、输入、输出、流程、质量标准、测试用例和已知限制。
- `SKILL.md` 是人工审查规范；JavaScript 模块负责运行时指令和程序校验。
- 启用状态由 Studio「Skill 管理」面板独立控制，保存在当前浏览器。
- 停用 Skill 不会删除文件，也不会影响其他 Skill。
- 新增 Skill 时必须同时提供运行模块、`SKILL.md` 和注册信息，并补充独立测试。
- 文档与代码必须同步维护；结构检查不等同于语言质量验证。
