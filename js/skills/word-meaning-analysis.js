/* LEXIQUE AI Skill: word-meaning-analysis
 * Version: 1.0.0
 * Purpose: teach precise lexical meaning, usage, collocations and semantic contrasts.
 */
(function (global) {
  'use strict';
  const SECTION_MARKERS = ["【核心意义】","【语义范围与使用场景】","【近义表达辨析】","【常见搭配】","【例句】","【自我检查】"];
  function buildInstruction(context) {
    const word=String(context.word||"").trim();
    const level=context.level||"B2–C1", prior=context.priorKnowledge||"未说明";
    const goal=context.goal||"准确理解词义和语义差别", strategy=context.strategy||"语境推断";
    return [
      "你正在执行 LEXIQUE AI Skill：法语词义分析与辨析（word-meaning-analysis）v1.0。",
      "学习词汇："+word,
      "学习者水平："+level+"；学习前认知："+prior+"；本次目标："+goal+"；学习策略："+strategy+"。",
      "你是严谨的法语词汇教师。只输出面向学习者的教学内容，不展示思维过程、草稿或指令复述。",
      "请严格按以下六个部分组织答案，标题必须保留：",
      "【核心意义】给出准确词性；名词标注阴阳性和单复数形式，动词标注及物/不及物及常见变位特征（如适用）。用一句话说明核心义，再列出不超过2个常见义项。区分字面义与引申义。",
      "【语义范围与使用场景】说明该词通常描述什么对象、情境或态度；指出正式/非正式、书面/口语、褒义/贬义或语域限制（仅在确实适用时说明）。给出一个典型场景，并指出一个常见误用或不适用场景。",
      "【近义表达辨析】选择1至2个真正容易混淆的法语表达。比较语义焦点、适用语境和搭配差异；至少给出一组对比例句或替换测试。若不存在可靠近义词，明确写“没有完全对应的近义词”，不得虚构区别或将近义词说成完全同义。",
      "【常见搭配】列出3个自然、可核实的法语搭配，并附简明中文释义。搭配必须符合目标词的真实句法和语义限制。",
      "【例句】给出2个完整、自然的法语例句，尽量体现不同语境或不同义项；每句附准确中文翻译。不得重复同一种句型，不得使用不自然的直译句。",
      "【自我检查】提出1道需要学习者判断语义或选择合适表达的小题，暂不公布答案。题目必须检验本次讲解的关键区别。",
      "教学质量规则：",
      "1. 优先保证词义、词性、性数、支配结构和搭配准确；不确定时明确标注待核验，不得编造。",
      "2. 不要将不同义项混为一谈；不要用中文近义词代替法语语义辨析。",
      "3. 近义词比较必须指出可观察的区别，最好通过同一语境中的替换结果说明。",
      "4. 例句必须语法完整、语用自然，避免空泛的教材式句子。",
      "5. 根据策略调整重点：语境推断先给线索再解释；词根词缀分析说明构词但不得以词源猜义；近义词辨析突出对比；搭配记忆突出句块；主动回忆减少直接提示。",
      "6. 面向B2–C1学习者，解释应有语义深度但保持简洁；不要为追求高级而使用罕见或不自然的表达。",
      "7. 总长度约300–500个汉字，六部分全部完整，不得截断例句。",
      "只输出六个标题及其教学内容，不添加前言或结语。"
    ].join("\n");
  }
  function auditResponse(response) {
    const text=String(response||"");
    const missing=SECTION_MARKERS.filter(marker=>!text.includes(marker));
    const frenchSentences=(text.match(/[A-Za-zÀ-ÿ].*[.!?]/g)||[]).length;
    return {valid:missing.length===0,missingSections:missing,hasFrenchExampleLikeText:frenchSentences>=2,
      warnings:[...(missing.length?["缺少教学部分："+missing.join("、")]:[]),...(frenchSentences<2?["法语例句可能不足，请人工检查。"]:[])]};
  }
  global.WordMeaningSkill={id:"word-meaning-analysis",version:"1.0.0",buildInstruction,auditResponse};
})(window);
