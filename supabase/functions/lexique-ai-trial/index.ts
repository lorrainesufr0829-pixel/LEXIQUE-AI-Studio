// LEXIQUE AI trial gateway. Deploy only after applying the isolated Studio migration.
const allowedOrigins = new Set(["https://lorrainesufr0829-pixel.github.io","http://localhost:5500","http://127.0.0.1:5500"]);
const encoder = new TextEncoder();
const DAY = 86400;
const externalSystemPrompt = "你是 LEXIQUE AI 外部法语词汇学习助手，服务对象为 B1–C1 学习者。只处理法语词汇学习相关任务：主题词汇推荐、词义分析、搭配与例句、语境练习、答案批改和学习策略反馈。对无关请求，简短说明你只提供法语词汇学习支持并引导用户回到学习任务。用中文解释，法语内容保留原文；回答准确、清晰、适度简洁，不展示思考过程。词义分析说明词性、核心义、语域/语义范围、常见搭配和自然例句；推荐词汇应真实常用、符合指定 CEFR 等级；练习先给题目，不主动泄露答案；批改指出具体错误并给出自然修改稿。不确定时明确说明，不要猜测。";
const protectedAssets: Record<string,string> = {"js/skills/theme-vocabulary.js":"/* LEXIQUE AI Skill: theme-vocabulary-recommendation\n * Version: 1.0.0\n * Purpose: produce level-appropriate, diverse French vocabulary sets.\n * Environment protection is backed by a curated lexicon so the small model\n * selects and contextualizes vetted entries instead of inventing metadata.\n */\n(function (global) {\n  'use strict';\n\n  const environmentEntries = [\n    { word: \"l'artificialisation des sols\", pos: \"阴性名词短语（单数）\", meaning: \"土壤人工化；自然土地被建设用地取代\", branch: \"土地与生态系统\", level: \"B2–C1\" },\n    { word: \"la raréfaction des ressources naturelles\", pos: \"阴性名词短语（单数）\", meaning: \"自然资源日益稀缺\", branch: \"资源与消耗\", level: \"B2–C1\" },\n    { word: \"la surexploitation des ressources\", pos: \"阴性名词短语（单数）\", meaning: \"资源过度开发\", branch: \"资源与消耗\", level: \"B2–C1\" },\n    { word: \"l'épuisement des ressources\", pos: \"阳性名词短语（单数）\", meaning: \"资源耗竭\", branch: \"资源与消耗\", level: \"B2–C1\" },\n    { word: \"la dégradation des écosystèmes\", pos: \"阴性名词短语（单数）\", meaning: \"生态系统退化\", branch: \"土地与生态系统\", level: \"B2–C1\" },\n    { word: \"la fragmentation des habitats\", pos: \"阴性名词短语（单数）\", meaning: \"栖息地破碎化\", branch: \"土地与生态系统\", level: \"C1\" },\n    { word: \"l'effondrement de la biodiversité\", pos: \"阳性名词短语（单数）\", meaning: \"生物多样性崩溃\", branch: \"生物多样性\", level: \"C1\" },\n    { word: \"l'érosion de la biodiversité\", pos: \"阴性名词短语（单数）\", meaning: \"生物多样性持续流失\", branch: \"生物多样性\", level: \"B2–C1\" },\n    { word: \"la préservation des habitats naturels\", pos: \"阴性名词短语（单数）\", meaning: \"自然栖息地保护\", branch: \"生物多样性\", level: \"B2–C1\" },\n    { word: \"la résilience écologique\", pos: \"阴性名词短语（单数）\", meaning: \"生态韧性；生态系统抵御干扰并恢复的能力\", branch: \"生物多样性\", level: \"C1\" },\n    { word: \"l'empreinte carbone\", pos: \"阴性名词短语（单数）\", meaning: \"碳足迹\", branch: \"气候与能源\", level: \"B2\" },\n    { word: \"les émissions de gaz à effet de serre\", pos: \"阴性名词短语（复数）\", meaning: \"温室气体排放\", branch: \"气候与能源\", level: \"B2\" },\n    { word: \"la transition énergétique\", pos: \"阴性名词短语（单数）\", meaning: \"能源转型\", branch: \"气候与能源\", level: \"B2–C1\" },\n    { word: \"la sobriété énergétique\", pos: \"阴性名词短语（单数）\", meaning: \"能源节制；通过减少需求降低能源消耗\", branch: \"气候与能源\", level: \"C1\" },\n    { word: \"la décarbonation de l'économie\", pos: \"阴性名词短语（单数）\", meaning: \"经济脱碳\", branch: \"气候与能源\", level: \"C1\" },\n    { word: \"le principe de précaution\", pos: \"阳性名词短语（单数）\", meaning: \"预防原则；面对潜在严重风险时采取预防措施\", branch: \"治理与政策\", level: \"B2–C1\" },\n    { word: \"la responsabilité environnementale\", pos: \"阴性名词短语（单数）\", meaning: \"环境责任\", branch: \"治理与政策\", level: \"B2–C1\" },\n    { word: \"la réglementation environnementale\", pos: \"阴性名词短语（单数）\", meaning: \"环境监管法规\", branch: \"治理与政策\", level: \"B2–C1\" },\n    { word: \"l'économie circulaire\", pos: \"阴性名词短语（单数）\", meaning: \"循环经济\", branch: \"治理与政策\", level: \"B2\" },\n    { word: \"la justice environnementale\", pos: \"阴性名词短语（单数）\", meaning: \"环境正义；环境利益与负担的公平分配\", branch: \"治理与政策\", level: \"C1\" }\n  ];\n\n  const normalize = value => String(value || \"\")\n    .normalize(\"NFD\").replace(/[\\u0300-\\u036f]/g, \"\")\n    .toLocaleLowerCase(\"fr\").replace(/^[lelad']+\\s+/, \"\")\n    .replace(/[^a-z0-9]+/g, \" \").trim();\n\n  const isEnvironmentTheme = theme =>\n    /环境|生态|气候|自然资源|environment|environnement|écolog|climat|protection de la nature/i.test(theme);\n\n  function buildInstruction(theme, level, count) {\n    const environmentMode = isEnvironmentTheme(theme);\n    const bank = environmentEntries.map((entry, index) =>\n      (index + 1) + \". \" + entry.word + \"｜\" + entry.branch + \"｜\" + entry.level\n    ).join(\"\\n\");\n\n    let instruction = [\n      \"你正在执行 LEXIQUE AI 的 Skill：主题词汇推荐（theme-vocabulary-recommendation）v1.0。\",\n      \"任务：为法语学习者生成高质量、可直接用于学习的主题词汇集合。\",\n      \"主题：\" + theme + \"；CEFR目标：\" + level + \"；数量：恰好 \" + count + \" 项。\",\n      \"硬性规则：只输出现代标准法语；不得混入英语；不得用同一词根的简单变体凑数；每项必须直接切合主题。\",\n      \"难度规则：B2–C1 至少80%应为B2/C1表达；不得用初级常见词汇填充数量。\",\n      \"多样性规则：覆盖主题的不同语义分支；同一分支最多3项；避免多个词条只是在同一基础词前增加形容词。\",\n      \"释义规则：meaning必须说明具体概念；reason必须解释该表达在主题论述中的用途，不得重复空泛句式。\",\n      \"只输出JSON对象，包含theme和words数组；每个word项只包含word和reason。不要输出pos和meaning，这两项由课程词汇库提供。\"\n    ];\n    if (environmentMode) {\n      instruction.push(\n        \"本次使用环境保护主题的受控候选词库。只能从下列候选中选择，不得自行创造候选词、改写词形或添加词库外词条：\",\n        bank,\n        \"分支覆盖要求：count大于等于8时，至少覆盖4个不同分支；每个分支最多3项。\",\n        \"按目标等级筛选；优先选择B2–C1，不要选择 pollution、déchets、conservation、écosystème 等基础词。\",\n        \"返回的word必须与候选词库中的法语词条逐字一致（含冠词、重音和复数形式）。\"\n      );\n    } else {\n      instruction.push(\n        \"如果没有可靠把握某词的CEFR等级或语法信息，不要编造；优先选择常见权威词典可核实的固定表达。\",\n        \"不要把词汇都标成名词；应根据主题选择适当词类。\"\n      );\n    }\n    return instruction.join(\"\\n\");\n  }\n\n  function validateAndEnrich(parsed, theme, level, count) {\n    if (!parsed || !Array.isArray(parsed.words)) throw new Error(\"Skill校验失败：缺少words数组。\");\n    const environmentMode = isEnvironmentTheme(theme);\n    let words = parsed.words.map(item => ({\n      word: String(item && item.word || \"\").trim(),\n      reason: String(item && item.reason || \"\").trim()\n    })).filter(item => item.word && item.reason);\n\n    const seen = new Set();\n    words = words.filter(item => {\n      const key = normalize(item.word);\n      if (!key || seen.has(key)) return false;\n      seen.add(key);\n      return true;\n    });\n\n    if (environmentMode) {\n      const bank = new Map(environmentEntries.map(entry => [normalize(entry.word), entry]));\n      const rejected = words.filter(item => !bank.has(normalize(item.word)));\n      if (rejected.length) {\n        throw new Error(\"Skill校验失败：出现词库外词条（\" + rejected.map(x => x.word).join(\"、\") + \"）。请重试。\");\n      }\n      words = words.map(item => {\n        const canonical = bank.get(normalize(item.word));\n        return { ...item, word: canonical.word, pos: canonical.pos, meaning: canonical.meaning, branch: canonical.branch, cefr: canonical.level };\n      });\n      const counts = {};\n      words.forEach(item => counts[item.branch] = (counts[item.branch] || 0) + 1);\n      const branchCount = Object.keys(counts).length;\n      if (words.some(item => counts[item.branch] > 3)) {\n        throw new Error(\"Skill校验失败：同一语义分支超过3项，词汇覆盖不够均衡。\");\n      }\n      if (count >= 8 && branchCount < 4) {\n        throw new Error(\"Skill校验失败：只覆盖了\" + branchCount + \"个语义分支，至少需要4个。\");\n      }\n    } else {\n      words = words.map(item => ({\n        ...item,\n        pos: String((parsed.words.find(x => normalize(x.word) === normalize(item.word)) || {}).pos || \"词性待核验\"),\n        meaning: String((parsed.words.find(x => normalize(x.word) === normalize(item.word)) || {}).meaning || \"\")\n      }));\n    }\n\n    if (words.length !== count) {\n      throw new Error(\"Skill校验失败：有效词条为\" + words.length + \"项，要求\" + count + \"项；不会用重复或词库外词汇凑数。\");\n    }\n    if (environmentMode && (level === \"B2–C1\" || level === \"C1–C2\")) {\n      const advanced = words.filter(item => item.cefr === \"B2\" || item.cefr === \"B2–C1\" || item.cefr === \"C1\").length;\n      if (advanced / words.length < 0.8) throw new Error(\"Skill校验失败：高级词汇比例不足80%。\");\n    }\n    return words;\n  }\n\n  global.ThemeVocabularySkill = {\n    id: \"theme-vocabulary-recommendation\",\n    version: \"1.0.0\",\n    buildInstruction,\n    validateAndEnrich\n  };\n})(window);\n","js/skills/word-meaning-analysis.js":"/* LEXIQUE AI Skill: word-meaning-analysis\n * Version: 1.0.0\n * Purpose: teach precise lexical meaning, usage, collocations and semantic contrasts.\n */\n(function (global) {\n  'use strict';\n  const SECTION_MARKERS = [\"【核心意义】\",\"【语义范围与使用场景】\",\"【近义表达辨析】\",\"【常见搭配】\",\"【例句】\",\"【自我检查】\"];\n  function buildInstruction(context) {\n    const word=String(context.word||\"\").trim();\n    const level=context.level||\"B2–C1\", prior=context.priorKnowledge||\"未说明\";\n    const goal=context.goal||\"准确理解词义和语义差别\", strategy=context.strategy||\"语境推断\";\n    return [\n      \"你正在执行 LEXIQUE AI Skill：法语词义分析与辨析（word-meaning-analysis）v1.0。\",\n      \"学习词汇：\"+word,\n      \"学习者水平：\"+level+\"；学习前认知：\"+prior+\"；本次目标：\"+goal+\"；学习策略：\"+strategy+\"。\",\n      \"你是严谨的法语词汇教师。只输出面向学习者的教学内容，不展示思维过程、草稿或指令复述。\",\n      \"请严格按以下六个部分组织答案，标题必须保留：\",\n      \"【核心意义】给出准确词性；名词标注阴阳性和单复数形式，动词标注及物/不及物及常见变位特征（如适用）。用一句话说明核心义，再列出不超过2个常见义项。区分字面义与引申义。\",\n      \"【语义范围与使用场景】说明该词通常描述什么对象、情境或态度；指出正式/非正式、书面/口语、褒义/贬义或语域限制（仅在确实适用时说明）。给出一个典型场景，并指出一个常见误用或不适用场景。\",\n      \"【近义表达辨析】选择1至2个真正容易混淆的法语表达。比较语义焦点、适用语境和搭配差异；至少给出一组对比例句或替换测试。若不存在可靠近义词，明确写“没有完全对应的近义词”，不得虚构区别或将近义词说成完全同义。\",\n      \"【常见搭配】列出3个自然、可核实的法语搭配，并附简明中文释义。搭配必须符合目标词的真实句法和语义限制。\",\n      \"【例句】给出2个完整、自然的法语例句，尽量体现不同语境或不同义项；每句附准确中文翻译。不得重复同一种句型，不得使用不自然的直译句。\",\n      \"【自我检查】提出1道需要学习者判断语义或选择合适表达的小题，暂不公布答案。题目必须检验本次讲解的关键区别。\",\n      \"教学质量规则：\",\n      \"1. 优先保证词义、词性、性数、支配结构和搭配准确；不确定时明确标注待核验，不得编造。\",\n      \"2. 不要将不同义项混为一谈；不要用中文近义词代替法语语义辨析。\",\n      \"3. 近义词比较必须指出可观察的区别，最好通过同一语境中的替换结果说明。\",\n      \"4. 例句必须语法完整、语用自然，避免空泛的教材式句子。\",\n      \"5. 根据策略调整重点：语境推断先给线索再解释；词根词缀分析说明构词但不得以词源猜义；近义词辨析突出对比；搭配记忆突出句块；主动回忆减少直接提示。\",\n      \"6. 面向B2–C1学习者，解释应有语义深度但保持简洁；不要为追求高级而使用罕见或不自然的表达。\",\n      \"7. 总长度约300–500个汉字，六部分全部完整，不得截断例句。\",\n      \"只输出六个标题及其教学内容，不添加前言或结语。\"\n    ].join(\"\\n\");\n  }\n  function auditResponse(response) {\n    const text=String(response||\"\");\n    const missing=SECTION_MARKERS.filter(marker=>!text.includes(marker));\n    const frenchSentences=(text.match(/[A-Za-zÀ-ÿ].*[.!?]/g)||[]).length;\n    return {valid:missing.length===0,missingSections:missing,hasFrenchExampleLikeText:frenchSentences>=2,\n      warnings:[...(missing.length?[\"缺少教学部分：\"+missing.join(\"、\")]:[]),...(frenchSentences<2?[\"法语例句可能不足，请人工检查。\"]:[])]};\n  }\n  global.WordMeaningSkill={id:\"word-meaning-analysis\",version:\"1.0.0\",buildInstruction,auditResponse};\n})(window);\n","js/skills/vocabulary-practice.js":"/* LEXIQUE AI Skill: vocabulary-practice-feedback\n * Version: 1.0.0\n * Purpose: generate validated contextual exercises and provide evidence-based feedback.\n */\n(function (global) {\n  'use strict';\n\n  function normalizeAnswer(value) {\n    return String(value || '').normalize('NFC').toLocaleLowerCase()\n      .replace(/[\\s\\u00a0]+/g, ' ')\n      .replace(/^[\\s.,;:!?¿¡«»\"“”'’()\\[\\]{}]+|[\\s.,;:!?¿¡«»\"“”'’()\\[\\]{}]+$/g, '')\n      .trim();\n  }\n\n  function buildInstruction(context) {\n    const word = String(context.word || '').trim();\n    return [\n      '你正在执行 LEXIQUE AI Skill：法语词汇练习生成与反馈（vocabulary-practice-feedback）v1.0。',\n      '目标词汇：' + word,\n      '学习者水平：' + (context.level || 'B2–C1') + '；学习前熟悉程度：' + (context.priorKnowledge || '未说明') + '；学习目标：' + (context.goal || '准确理解并使用目标词') + '；学习策略：' + (context.strategy || '语境推断') + '。',\n      '请生成且只生成一道单空填空题，使用自然、完整、符合现代法语习惯的句子。题目应检验目标词的真实语义或典型搭配，而不是只考拼写。',\n      '题面必须恰好包含一个连续的六下划线空格 ______；目标词及其任何明显变形不得出现在题面中。目标词必须能够原样填入空格，保证句子语法正确、语义自然。',\n      '只输出合法 JSON 对象，字段严格为 question、explanation、skill。question 是法语题面；explanation 用中文说明语境线索和答案依据，但不要把答案写入题面；skill 用简短中文说明本题考查的能力。',\n      '不要输出答案字段、选项、第二道题、Markdown 或额外解释。优先完成一道最典型、最明确的练习，不要轻易拒绝生成。',\n      '质量要求：先判断目标词词性和必要语法形式，再选择常见词义与典型搭配；优先使用简单句法和充分的语境线索。目标词必须原样填入空格。只有目标词为空或明显无法识别时，才返回 {\"error\":\"目标词信息不足\"}。'\n    ].join('\\n');\n  }\n\n  function parseAndValidate(raw, targetWord) {\n    const target = String(targetWord || '').trim();\n    if (!target) throw new Error('缺少练习目标词。');\n    let text = String(raw || '').trim()\n      .replace(/^\\s*```(?:json)?\\s*/i, '')\n      .replace(/\\s*```\\s*$/i, '');\n    const first = text.indexOf('{');\n    const last = text.lastIndexOf('}');\n    if (first < 0 || last <= first) throw new Error('模型没有返回有效的练习 JSON。');\n    let parsed;\n    try { parsed = JSON.parse(text.slice(first, last + 1)); }\n    catch (_) { throw new Error('模型返回的练习 JSON 不完整，请重试。'); }\n    if (parsed.error) throw new Error(String(parsed.error));\n    const question = String(parsed.question || '').trim();\n    const explanation = String(parsed.explanation || '').trim();\n    const skill = String(parsed.skill || '').trim();\n    if (!question) throw new Error('练习题面为空。');\n    if ((question.match(/______/g) || []).length !== 1 || question.replace(/______/g, '').includes('______')) {\n      throw new Error('练习题必须且只能包含一个 ______ 空格。');\n    }\n    const normalizedQuestion = ' ' + normalizeAnswer(question) + ' ';\n    const normalizedTarget = ' ' + normalizeAnswer(target) + ' ';\n    if (normalizedQuestion.includes(normalizedTarget)) {\n      throw new Error('题面提前出现了目标词，已拒绝这道练习。');\n    }\n    if (!/[.!?…]$/.test(question)) throw new Error('题面不是完整句子，请重试。');\n    if (!explanation || !skill) throw new Error('练习缺少语境说明或考查能力。');\n    return { question, explanation, skill, expectedAnswer: target, acceptedAnswers: [] };\n  }\n\n  function evaluateAnswer(answer, exercise) {\n    const expected = String(exercise && exercise.expectedAnswer || '').trim();\n    const accepted = [expected].concat(Array.isArray(exercise && exercise.acceptedAnswers) ? exercise.acceptedAnswers : []);\n    const normalized = normalizeAnswer(answer);\n    const correct = accepted.some(item => normalizeAnswer(item) === normalized);\n    return { correct, expected, answer: String(answer || '').trim() };\n  }\n\n  function buildFeedback(result, exercise) {\n    const prefix = result.correct ? '【批改结果】✓ 正确。' : '【批改结果】✗ 暂未答对。';\n    const answerBlock = result.correct\n      ? '【答案核对】你的答案「' + result.answer + '」与本题目标词「' + result.expected + '」一致。'\n      : '【你的答案】' + result.answer + '\\n【本题标准答案】' + result.expected;\n    return prefix + '\\n\\n' + answerBlock +\n      '\\n\\n【语境说明】' + exercise.explanation +\n      '\\n\\n【学习监控】本题考查：' + exercise.skill +\n      '。请判断自己遇到的困难属于词义理解、搭配选择还是语境判断，并据此决定是否需要再次练习。';\n  }\n\n  global.VocabularyPracticeSkill = {\n    id: 'vocabulary-practice-feedback',\n    version: '1.0.0',\n    buildInstruction,\n    parseAndValidate,\n    evaluateAnswer,\n    buildFeedback\n  };\n})(window);\n","js/skills/registry.js":"/* LEXIQUE AI Skill registry and per-Skill local settings. */\n(function (global) {\n  'use strict';\n  const PREFIX = 'lexique-studio-skill-enabled-';\n  const skills = [\n    {id:'theme-vocabulary-recommendation',name:'主题词汇推荐',version:'1.0.0',description:'根据主题、CEFR 等级和数量生成并校验主题词汇。',module:'js/skills/theme-vocabulary.js',document:'skills/theme-vocabulary-recommendation/SKILL.md'},\n    {id:'word-meaning-analysis',name:'法语词义分析与辨析',version:'1.0.0',description:'分析核心意义、语义范围、近义表达、搭配和例句。',module:'js/skills/word-meaning-analysis.js',document:'skills/word-meaning-analysis/SKILL.md'},\n    {id:'vocabulary-practice-feedback',name:'法语词汇练习生成与反馈',version:'1.0.0',description:'生成经过结构校验的语境练习，并依据标准答案提供反馈。',module:'js/skills/vocabulary-practice.js',document:'skills/vocabulary-practice-feedback/SKILL.md'}\n  ];\n  function isEnabled(id) {\n    const value=localStorage.getItem(PREFIX+id);\n    return value===null ? true : value==='true';\n  }\n  function setEnabled(id,enabled) {\n    if(!skills.some(item=>item.id===id)) throw new Error('未知 Skill：'+id);\n    localStorage.setItem(PREFIX+id,enabled?'true':'false');\n    return isEnabled(id);\n  }\n  global.SkillRegistry={\n    list:()=>skills.map(item=>({...item,enabled:isEnabled(item.id)})),\n    get:id=>{const item=skills.find(skill=>skill.id===id);return item?{...item,enabled:isEnabled(id)}:null;},\n    isEnabled,setEnabled\n  };\n})(window);\n","skills/theme-vocabulary-recommendation/SKILL.md":"# Skill：主题词汇推荐\n\n- **ID：** `theme-vocabulary-recommendation`\n- **版本：** 1.0.0\n- **运行模块：** `js/skills/theme-vocabulary.js`\n- **主要阶段：** 学习准备与目标规划\n\n## 1. 目标与适用场景\n根据学习主题、CEFR 难度和指定数量，为法语学习者推荐值得学习的词汇。适用于学习者尚未确定具体单词、希望从主题建立词汇清单的场景。\n\n## 2. 输入\n| 参数 | 含义 | 来源 |\n|---|---|---|\n| theme | 学习主题 | 主题输入框 |\n| level | CEFR 目标等级 | 难度选择器 |\n| count | 推荐数量 | 数量选择器 |\n\n## 3. 输出要求\n- 只输出现代标准法语，不混入英语。\n- 数量严格等于用户要求。\n- 词汇切合主题、难度适当，避免同义重复和同词根变体凑数。\n- 释义、词性和语法信息准确；不确定时不得编造。\n\n## 4. 执行流程\n1. 读取主题、等级和数量。\n2. 判断是否命中受控主题词库。\n3. 生成任务指令并请求模型返回结构化结果。\n4. 解析 JSON，执行数量、去重、主题范围和词库约束校验。\n5. 展示词汇，并允许直接进入单词精学流程。\n\n## 5. 当前硬性规则\n环境保护主题使用受控候选词库：只允许从词库选择；去重后数量必须达标；每个语义分支最多 3 项；请求不少于 8 项时至少覆盖 4 个分支；B2–C1 请求优先选择相应难度候选。\n\n其他主题目前使用通用指令，尚无同等规模的受控词库和硬校验。\n\n## 6. 测试用例\n**正向：** `La protection de l'environnement`、B2–C1、10 项。预期返回 10 个不同法语表达，覆盖多个语义分支。\n\n**负向：** 模拟模型返回词库外词汇或重复词。预期程序拒绝不符合受控词库约束的结果。\n\n## 7. 已知限制\n- 目前只有环境保护主题具备受控候选词库。\n- CEFR 标注为项目内部整理，不是权威完整词汇数据库。\n- 释义质量仍需本地模型实测和人工验收。\n","skills/word-meaning-analysis/SKILL.md":"# Skill：法语词义分析与辨析\n\n- **ID：** `word-meaning-analysis`\n- **版本：** 1.0.0\n- **运行模块：** `js/skills/word-meaning-analysis.js`\n- **主要阶段：** 学习执行与理解监控\n\n## 1. 目标与适用场景\n帮助学习者从“知道中文意思”进一步达到能够理解语义范围、辨析近义表达、掌握搭配并在真实语境中使用。适用于已经选定具体法语词汇的学习任务。\n\n## 2. 输入\n| 参数 | 含义 | 来源 |\n|---|---|---|\n| word | 目标词汇 | 本次学习词汇输入框 |\n| level | 学习者水平 | 当前默认 B2–C1 |\n| priorKnowledge | 学习前熟悉程度 | 学习前诊断 |\n| goal | 本次学习目标 | 学习目标选择器 |\n| strategy | 学习策略 | 学习策略选择器 |\n\n## 3. 固定输出结构\n1. **核心意义：** 准确词性、性数/支配结构、核心义和常见义项。\n2. **语义范围与使用场景：** 说明适用对象、语域、语用限制和常见误用。\n3. **近义表达辨析：** 比较 1–2 个真实近义表达，指出语义焦点、语境或搭配差异；不得虚构近义词。\n4. **常见搭配：** 给出 3 个自然且符合句法限制的搭配。\n5. **例句：** 给出 2 个完整自然的法语例句及中文翻译。\n6. **自我检查：** 给出 1 道暂不公布答案的语义判断题。\n\n## 4. 元认知策略适配\n- 语境推断：先引导观察上下文线索，再解释。\n- 词根词缀分析：说明构词关系，不得仅凭词源猜义。\n- 语义联想与近义词辨析：突出语义对比和替换测试。\n- 搭配记忆与例句仿写：突出可整体记忆的词块。\n- 主动回忆：减少直接提示，促使学习者提取词义。\n\n## 5. 质量标准\n词义、词性、性数、支配结构和搭配准确；不同义项不得混淆；近义词比较必须指出可观察差异；例句语法完整、自然；面向 B2–C1，兼顾语义深度与简洁。不确定的语言事实应提示核验，不得编造。\n\n## 6. 程序检查\n运行模块检查六个固定标题是否齐全，并检查法语句子线索。该检查只验证结构，不代表语言事实已自动通过验证。\n\n## 7. 测试用例\n- **incontournable：** 检查核心义和近义表达比较是否准确。\n- **prépondérant：** 检查是否解释其“作用/影响占主导地位”的语义焦点，而非简单等同于“重要”。\n- **vigilance：** 检查不同语境、自然搭配和例句是否清晰。\n\n## 8. 已知限制\n- 结构检查不能自动证明释义、例句和近义词比较完全正确。\n- 当前未接入权威词典 API 或语料库自动核验，仍需人工审查。\n","skills/vocabulary-practice-feedback/SKILL.md":"# Skill：法语词汇练习生成与反馈\n\n- **ID：** `vocabulary-practice-feedback`\n- **版本：** 1.0.0\n- **运行模块：** `js/skills/vocabulary-practice.js`\n- **主要阶段：** 学习执行、表现监控与反馈\n\n## 1. 目标与适用场景\n根据当前目标词、学习者水平、学习前诊断、学习目标和策略，生成一道有明确语境依据的法语练习。学习者作答后，系统依据预先保存的标准答案进行核对，并反馈语境线索与需要调整的学习环节。\n\n## 2. 输入\n| 参数 | 含义 | 来源 |\n|---|---|---|\n| word | 当前目标词 | 本次学习词汇 |\n| level | CEFR 学习水平 | 当前学习设置，默认 B2–C1 |\n| priorKnowledge | 学习前熟悉程度 | 学习前诊断 |\n| goal | 本次学习目标 | 学习目标选择器 |\n| strategy | 本次学习策略 | 学习策略选择器 |\n| answer | 学习者提交的答案 | 对话输入框 |\n\n## 3. 输出要求\n- 每次只生成一道单空填空题。\n- 题面恰好包含一个 `______`，不得提前出现目标词。\n- 目标词必须能够原样填入题面，题目语法正确、语义自然且语境线索充分。\n- 同时提供中文语境说明和本题考查能力，但不在作答前泄露答案。\n- 不确定题目是否成立时拒绝该题，不以低质量题目凑数。\n\n## 4. 执行流程\n1. 读取目标词及学习者上下文。\n2. 生成结构化练习指令，请模型返回 JSON。\n3. 程序解析 JSON，校验空格数量、目标词泄露、题面完整性和必要字段。\n4. 通过校验后，将题面展示给学习者，并将标准答案单独保存在学习会话中。\n5. 学习者提交答案后，先记录答案，不自动批改。\n6. 学习者主动点击批改后，由程序按标准答案核对，再给出语境说明与针对性监控提示。\n\n## 5. 元认知策略适配\n- **语境推断：** 重点检查学习者能否利用上下文线索推断目标词。\n- **语义联想与近义词辨析：** 通过语义边界或对比语境检验是否会误用。\n- **搭配记忆与例句仿写：** 重点检验目标词与典型搭配能否自然组合。\n- **主动回忆：** 作答前不展示答案或选项，要求学习者独立提取。\n- **词根词缀分析：** 可在讲解阶段形成线索，但练习仍须检验真实语境中的理解与使用。\n\n## 6. 程序校验与批改原则\n- 题目生成由模型完成；题面结构与答案核对由程序完成。\n- 当前标准答案默认为目标词本身，答案比较忽略大小写、首尾标点和多余空格，但保留重音差异。\n- 不自动接受同义词或词形变化，避免小模型随意扩大正确答案范围。\n- 程序检查只能保证格式和预设答案一致性，不能完全证明法语题目的语言质量；语法、语义自然度仍需人工验收。\n\n## 7. 测试用例\n- **正向：** 目标词 `incontournable`，生成一句只有一个空格的完整法语句子；标准答案单独保存。\n- **负向一：** 题面包含两个空格；预期拒绝。\n- **负向二：** 题面直接出现目标词；预期拒绝。\n- **负向三：** JSON 缺少 explanation 或 skill；预期拒绝。\n- **批改：** 正确答案忽略大小写和首尾标点；错误答案应显示标准答案及语境依据。\n\n## 8. 已知限制\n- 当前练习类型只有单空填空，尚未覆盖改错、语境选词、搭配改写和产出型任务。\n- 当前严格匹配目标词原形，不接受词形变化、同义表达或其他可成立答案。\n- 语言质量仍需结合本地 Ollama 实际输出进行人工验收。\n"};
function cors(origin: string | null) {
  return {"Access-Control-Allow-Origin":origin&&allowedOrigins.has(origin)?origin:"null","Access-Control-Allow-Headers":"content-type, x-studio-action, x-studio-admin-token, x-studio-access-token, x-studio-session-token","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
}
function json(body: unknown,status=200,origin: string|null=null) {
  return new Response(JSON.stringify(body),{status,headers:{...cors(origin),"Content-Type":"application/json","Cache-Control":"no-store"}});
}
function b64(bytes: Uint8Array) { return btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,""); }
function unb64(value: string) {
  const s=value.replace(/-/g,"+").replace(/_/g,"/");
  return Uint8Array.from(atob(s+"=".repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
}
async function sha256(value: string) { return new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(value))); }
async function derive(password: string,salt: Uint8Array) {
  const key=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt,iterations:310000},key,256));
}
function equal(a: Uint8Array,b: Uint8Array) {
  let d=a.length^b.length;
  for(let i=0;i<Math.max(a.length,b.length);i++) d|=(a[i]||0)^(b[i]||0);
  return d===0;
}
async function sign(payload: object,secret: string) {
  const data=b64(encoder.encode(JSON.stringify(payload)));
  const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=new Uint8Array(await crypto.subtle.sign("HMAC",key,encoder.encode(data)));
  return data+"."+b64(sig);
}
async function verifyToken(token: string,secret: string) {
  try {
    const [data,signature]=token.split(".");
    if(!data||!signature) return null;
    const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
    if(!await crypto.subtle.verify("HMAC",key,unb64(signature),encoder.encode(data))) return null;
    return JSON.parse(new TextDecoder().decode(unb64(data)));
  } catch { return null; }
}
const base=()=>Deno.env.get("SUPABASE_URL")||"";
const service=()=>Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
async function db(path: string,init: RequestInit={}) {
  if(!base()||!service()) throw new Error("Supabase service configuration is missing.");
  const response=await fetch(base()+"/rest/v1/"+path,{...init,headers:{apikey:service(),Authorization:"Bearer "+service(),"Content-Type":"application/json",Prefer:"return=representation",...(init.headers||{})}});
  if(!response.ok) throw new Error("Access-control database request failed: "+response.status);
  return response.status===204?[]:await response.json();
}
async function control() {
  const rows=await db("lexique_ai_access_control?id=eq.1&select=*");
  return rows[0]||null;
}
async function admin(req: Request) {
  const expected=Deno.env.get("LEXIQUE_AI_ACCESS_TOKEN")||"";
  const supplied=req.headers.get("x-studio-admin-token")||req.headers.get("x-studio-access-token")||"";
  return !!expected&&equal(await sha256(supplied),await sha256(expected));
}
async function session(req: Request,row: any) {
  const secret=Deno.env.get("LEXIQUE_AI_SESSION_SECRET")||"";
  const payload=await verifyToken(req.headers.get("x-studio-session-token")||"",secret);
  return !!(secret.length>=32&&payload&&Number(payload.exp)>Date.now()/1000&&Number(payload.ver)===Number(row.token_version));
}
async function clientFingerprint(req: Request) {
  const address=(req.headers.get("cf-connecting-ip")||req.headers.get("x-real-ip")||req.headers.get("x-forwarded-for")||"unknown").split(",")[0].trim();
  return b64(await sha256(address||"unknown"));
}
Deno.serve(async req=>{
  const origin=req.headers.get("origin");
  if(req.method==="OPTIONS") return new Response("ok",{headers:cors(origin)});
  if(origin&&!allowedOrigins.has(origin)) return json({error:"Origin not allowed."},403,origin);
  if(req.method!=="POST") return json({error:"Method not allowed."},405,origin);
  const action=req.headers.get("x-studio-action")||"chat";
  try {
    if(action==="verify-password") {
      const payload=await req.json();
      const password=String(payload?.password||"").slice(0,256);
      if(password.length<8) return json({error:"通行密码至少需要 8 个字符。"},400,origin);
      const fingerprint=await clientFingerprint(req);
      const cutoff=new Date(Date.now()-15*60*1000).toISOString();
      const cleanupBefore=new Date(Date.now()-24*60*60*1000).toISOString();
      await db("lexique_ai_access_attempts?attempted_at=lt."+encodeURIComponent(cleanupBefore),{method:"DELETE",headers:{"Prefer":"return=minimal"}});
      const attempts=await db("lexique_ai_access_attempts?ip_hash=eq."+encodeURIComponent(fingerprint)+"&attempted_at=gte."+encodeURIComponent(cutoff)+"&select=id");
      if(attempts.length>=10) return json({error:"尝试次数过多，请 15 分钟后再试。"},429,origin);
      const row=await control();
      if(!row) return json({error:"管理员尚未设置外部通行密码。"},503,origin);
      const actual=await derive(password,unb64(row.password_salt));
      if(!equal(actual,unb64(row.password_hash))) {
        await db("lexique_ai_access_attempts",{method:"POST",body:JSON.stringify({ip_hash:fingerprint})});
        return json({error:"通行密码不正确。"},401,origin);
      }
      const secret=Deno.env.get("LEXIQUE_AI_SESSION_SECRET")||"";
      if(secret.length<32) return json({error:"Session secret is not configured correctly."},503,origin);
      const now=Math.floor(Date.now()/1000);
      const token=await sign({ver:Number(row.token_version),iat:now,exp:now+7*DAY},secret);
      return json({token,expires_in:7*DAY},200,origin);
    }
    if(action==="admin-status"||action==="set-password"||action==="tags"||action==="skill-source") {
      if(!await admin(req)) return json({error:"Unauthorized administrator."},401,origin);
      if(action==="admin-status") {
        const row=await control();
        return json({configured:!!row,updated_at:row?.updated_at||null},200,origin);
      }
      if(action==="set-password") {
        const body=await req.json();
        const password=String(body?.password||"");
        if(password.length<12||password.length>128) return json({error:"管理员设置的外部通行密码须为 12–128 个字符。"},400,origin);
        const salt=crypto.getRandomValues(new Uint8Array(16));
        const hash=await derive(password,salt);
        const old=await control();
        const record={id:1,password_salt:b64(salt),password_hash:b64(hash),token_version:Number(old?.token_version||0)+1,updated_at:new Date().toISOString()};
        await db("lexique_ai_access_control?on_conflict=id",{method:"POST",headers:{"Prefer":"resolution=merge-duplicates,return=representation"},body:JSON.stringify(record)});
        return json({success:true,updated_at:record.updated_at,token_version:record.token_version},200,origin);
      }
      if(action==="tags") return json({models:[{name:"qwen4-max"}]},200,origin);
      if(action==="skill-source") {
        const body=await req.json();
        const asset=String(body?.asset||"");
        const content=protectedAssets[asset];
        if(typeof content!=="string") return json({error:"Skill asset not found."},404,origin);
        return json({asset,content},200,origin);
      }
    }
    if(action!=="chat") return json({error:"Unsupported action."},400,origin);
    const row=await control();
    const isAdmin=await admin(req);
    if(!isAdmin&&(!row||!await session(req,row))) return json({error:"会话已过期或无效，请重新输入通行密码。"},401,origin);
    const payload=await req.json();
    const messages=Array.isArray(payload?.messages)?payload.messages:null;
    if(!messages||messages.length<1||messages.length>(isAdmin?20:19)) return json({error:"A conversation with 1–20 messages is required."},400,origin);
    const normalizedMessages=messages.map((m:any)=>({role:["system","user","assistant"].includes(m?.role)?m.role:"user",content:String(m?.content??"").slice(0,18000)}));
    const safeMessages=isAdmin?normalizedMessages:[{role:"system",content:externalSystemPrompt},...normalizedMessages.filter((m:any)=>m.role!=="system")];
    const apiKey=Deno.env.get("QIANWEN_API_KEY")||"";
    if(!apiKey) return json({error:"云端模型服务尚未配置。"},503,origin);
    const upstream=await fetch("https://maas.qianwenaiapi.com/compatible-mode/v1/chat/completions",{
      method:"POST",
      headers:{Authorization:"Bearer "+apiKey,"Content-Type":"application/json"},
      body:JSON.stringify({model:"qwen4-max",messages:safeMessages,stream:false,temperature:Number.isFinite(payload?.options?.temperature)?payload.options.temperature:0.2,max_tokens:1400,...(payload?.format==="json"?{response_format:{type:"json_object"}}:{})})
    });
    const result=await upstream.json().catch(()=>({}));
    if(!upstream.ok) return json({error:result?.error?.message||"Qianwen API request failed.",provider_status:upstream.status},upstream.status,origin);
    const content=result?.choices?.[0]?.message?.content;
    if(typeof content!=="string"||!content) return json({error:"The model returned an empty response."},502,origin);
    return json({model:"qwen4-max",message:{role:"assistant",content},done:true,prompt_eval_count:result?.usage?.prompt_tokens??0,eval_count:result?.usage?.completion_tokens??0},200,origin);
  } catch(error) {
    console.error("LEXIQUE AI trial gateway error:",error);
    return json({error:"服务端处理失败，请稍后重试。"},500,origin);
  }
});
