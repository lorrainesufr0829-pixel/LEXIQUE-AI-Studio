# LEXIQUE AI Skills

本目录保存每个 Skill 的独立教学规范文档。每个 Skill 必须有独立目录和 `SKILL.md`。

## Skill 清单

| Skill ID | 名称 | 运行模块 | 说明文档 |
|---|---|---|---|
| `theme-vocabulary-recommendation` | 主题词汇推荐 | `js/skills/theme-vocabulary.js` | [SKILL.md](./theme-vocabulary-recommendation/SKILL.md) |
| `word-meaning-analysis` | 法语词义分析与辨析 | `js/skills/word-meaning-analysis.js` | [SKILL.md](./word-meaning-analysis/SKILL.md) |

## 统一约定

- 每个 Skill 独立维护 ID、版本、职责、输入、输出、流程、质量标准和测试用例。
- `SKILL.md` 是人工审查和维护用的规范文档；运行时 JavaScript 模块负责把规范转化为模型指令及程序校验。
- Skill 的启用状态由 Studio 的「Skill 管理」面板独立控制，并保存在当前浏览器。
- 停用某个 Skill 不会删除文件，也不会影响其他 Skill。
- 新增 Skill 时，必须同时新增运行模块、`SKILL.md` 和注册信息，并补充独立测试。
- 文档与运行模块不一致时，以修订后的文档和代码同步更新为准；不得只改文档却不改运行逻辑。
