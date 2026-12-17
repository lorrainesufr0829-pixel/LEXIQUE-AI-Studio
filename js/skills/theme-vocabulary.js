/* LEXIQUE AI Skill: theme-vocabulary-recommendation
 * Version: 1.0.0
 * Purpose: produce level-appropriate, diverse French vocabulary sets.
 * Environment protection is backed by a curated lexicon so the small model
 * selects and contextualizes vetted entries instead of inventing metadata.
 */
(function (global) {
  'use strict';

  const environmentEntries = [
    { word: "l'artificialisation des sols", pos: "阴性名词短语（单数）", meaning: "土壤人工化；自然土地被建设用地取代", branch: "土地与生态系统", level: "B2–C1" },
    { word: "la raréfaction des ressources naturelles", pos: "阴性名词短语（单数）", meaning: "自然资源日益稀缺", branch: "资源与消耗", level: "B2–C1" },
    { word: "la surexploitation des ressources", pos: "阴性名词短语（单数）", meaning: "资源过度开发", branch: "资源与消耗", level: "B2–C1" },
    { word: "l'épuisement des ressources", pos: "阳性名词短语（单数）", meaning: "资源耗竭", branch: "资源与消耗", level: "B2–C1" },
    { word: "la dégradation des écosystèmes", pos: "阴性名词短语（单数）", meaning: "生态系统退化", branch: "土地与生态系统", level: "B2–C1" },
    { word: "la fragmentation des habitats", pos: "阴性名词短语（单数）", meaning: "栖息地破碎化", branch: "土地与生态系统", level: "C1" },
    { word: "l'effondrement de la biodiversité", pos: "阳性名词短语（单数）", meaning: "生物多样性崩溃", branch: "生物多样性", level: "C1" },
    { word: "l'érosion de la biodiversité", pos: "阴性名词短语（单数）", meaning: "生物多样性持续流失", branch: "生物多样性", level: "B2–C1" },
    { word: "la préservation des habitats naturels", pos: "阴性名词短语（单数）", meaning: "自然栖息地保护", branch: "生物多样性", level: "B2–C1" },
    { word: "la résilience écologique", pos: "阴性名词短语（单数）", meaning: "生态韧性；生态系统抵御干扰并恢复的能力", branch: "生物多样性", level: "C1" },
    { word: "l'empreinte carbone", pos: "阴性名词短语（单数）", meaning: "碳足迹", branch: "气候与能源", level: "B2" },
    { word: "les émissions de gaz à effet de serre", pos: "阴性名词短语（复数）", meaning: "温室气体排放", branch: "气候与能源", level: "B2" },
    { word: "la transition énergétique", pos: "阴性名词短语（单数）", meaning: "能源转型", branch: "气候与能源", level: "B2–C1" },
    { word: "la sobriété énergétique", pos: "阴性名词短语（单数）", meaning: "能源节制；通过减少需求降低能源消耗", branch: "气候与能源", level: "C1" },
    { word: "la décarbonation de l'économie", pos: "阴性名词短语（单数）", meaning: "经济脱碳", branch: "气候与能源", level: "C1" },
    { word: "le principe de précaution", pos: "阳性名词短语（单数）", meaning: "预防原则；面对潜在严重风险时采取预防措施", branch: "治理与政策", level: "B2–C1" },
    { word: "la responsabilité environnementale", pos: "阴性名词短语（单数）", meaning: "环境责任", branch: "治理与政策", level: "B2–C1" },
    { word: "la réglementation environnementale", pos: "阴性名词短语（单数）", meaning: "环境监管法规", branch: "治理与政策", level: "B2–C1" },
    { word: "l'économie circulaire", pos: "阴性名词短语（单数）", meaning: "循环经济", branch: "治理与政策", level: "B2" },
    { word: "la justice environnementale", pos: "阴性名词短语（单数）", meaning: "环境正义；环境利益与负担的公平分配", branch: "治理与政策", level: "C1" }
  ];

  const normalize = value => String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr").replace(/^[lelad']+\s+/, "")
    .replace(/[^a-z0-9]+/g, " ").trim();

  const isEnvironmentTheme = theme =>
    /环境|生态|气候|自然资源|environment|écolog|climat|protection de la nature/i.test(theme);

  function buildInstruction(theme, level, count) {
    const environmentMode = isEnvironmentTheme(theme);
    const bank = environmentEntries.map((entry, index) =>
      (index + 1) + ". " + entry.word + "｜" + entry.branch + "｜" + entry.level
    ).join("\n");

    let instruction = [
      "你正在执行 LEXIQUE AI 的 Skill：主题词汇推荐（theme-vocabulary-recommendation）v1.0。",
      "任务：为法语学习者生成高质量、可直接用于学习的主题词汇集合。",
      "主题：" + theme + "；CEFR目标：" + level + "；数量：恰好 " + count + " 项。",
      "硬性规则：只输出现代标准法语；不得混入英语；不得用同一词根的简单变体凑数；每项必须直接切合主题。",
      "难度规则：B2–C1 至少80%应为B2/C1表达；不得用初级常见词汇填充数量。",
      "多样性规则：覆盖主题的不同语义分支；同一分支最多3项；避免多个词条只是在同一基础词前增加形容词。",
      "释义规则：meaning必须说明具体概念；reason必须解释该表达在主题论述中的用途，不得重复空泛句式。",
      "只输出JSON：{\\"theme\\":\\"...\\",\\"words\\":[{\\"word\\":\\"...\\",\\"reason\\":\\"...\\"}]}。不要输出pos和meaning，这两项由课程词汇库提供。"
    ];
    if (environmentMode) {
      instruction.push(
        "本次使用环境保护主题的受控候选词库。只能从下列候选中选择，不得自行创造候选词、改写词形或添加词库外词条：",
        bank,
        "分支覆盖要求：count大于等于8时，至少覆盖4个不同分支；每个分支最多3项。",
        "按目标等级筛选；优先选择B2–C1，不要选择 pollution、déchets、conservation、écosystème 等基础词。",
        "返回的word必须与候选词库中的法语词条逐字一致（含冠词、重音和复数形式）。"
      );
    } else {
      instruction.push(
        "如果没有可靠把握某词的CEFR等级或语法信息，不要编造；优先选择常见权威词典可核实的固定表达。",
        "不要把词汇都标成名词；应根据主题选择适当词类。"
      );
    }
    return instruction.join("\n");
  }

  function validateAndEnrich(parsed, theme, level, count) {
    if (!parsed || !Array.isArray(parsed.words)) throw new Error("Skill校验失败：缺少words数组。");
    const environmentMode = isEnvironmentTheme(theme);
    let words = parsed.words.map(item => ({
      word: String(item && item.word || "").trim(),
      reason: String(item && item.reason || "").trim()
    })).filter(item => item.word && item.reason);

    const seen = new Set();
    words = words.filter(item => {
      const key = normalize(item.word);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (environmentMode) {
      const bank = new Map(environmentEntries.map(entry => [normalize(entry.word), entry]));
      const rejected = words.filter(item => !bank.has(normalize(item.word)));
      if (rejected.length) {
        throw new Error("Skill校验失败：出现词库外词条（" + rejected.map(x => x.word).join("、") + "）。请重试。");
      }
      words = words.map(item => {
        const canonical = bank.get(normalize(item.word));
        return { ...item, word: canonical.word, pos: canonical.pos, meaning: canonical.meaning, branch: canonical.branch, cefr: canonical.level };
      });
      const counts = {};
      words.forEach(item => counts[item.branch] = (counts[item.branch] || 0) + 1);
      const branchCount = Object.keys(counts).length;
      if (words.some(item => counts[item.branch] > 3)) {
        throw new Error("Skill校验失败：同一语义分支超过3项，词汇覆盖不够均衡。");
      }
      if (count >= 8 && branchCount < 4) {
        throw new Error("Skill校验失败：只覆盖了" + branchCount + "个语义分支，至少需要4个。");
      }
    } else {
      words = words.map(item => ({
        ...item,
        pos: String((parsed.words.find(x => normalize(x.word) === normalize(item.word)) || {}).pos || "词性待核验"),
        meaning: String((parsed.words.find(x => normalize(x.word) === normalize(item.word)) || {}).meaning || "")
      }));
    }

    if (words.length !== count) {
      throw new Error("Skill校验失败：有效词条为" + words.length + "项，要求" + count + "项；不会用重复或词库外词汇凑数。");
    }
    if (environmentMode && (level === "B2–C1" || level === "C1–C2")) {
      const advanced = words.filter(item => item.cefr === "B2" || item.cefr === "B2–C1" || item.cefr === "C1").length;
      if (advanced / words.length < 0.8) throw new Error("Skill校验失败：高级词汇比例不足80%。");
    }
    return words;
  }

  global.ThemeVocabularySkill = {
    id: "theme-vocabulary-recommendation",
    version: "1.0.0",
    buildInstruction,
    validateAndEnrich
  };
})(window);
