/* LEXIQUE AI Skill registry and per-Skill local settings. */
(function (global) {
  'use strict';
  const PREFIX = 'lexique-studio-skill-enabled-';
  const skills = [
    {id:'theme-vocabulary-recommendation',name:'主题词汇推荐',version:'1.0.0',description:'根据主题、CEFR 等级和数量生成并校验主题词汇。',module:'js/skills/theme-vocabulary.js',document:'skills/theme-vocabulary-recommendation/SKILL.md'},
    {id:'word-meaning-analysis',name:'法语词义分析与辨析',version:'1.0.0',description:'分析核心意义、语义范围、近义表达、搭配和例句。',module:'js/skills/word-meaning-analysis.js',document:'skills/word-meaning-analysis/SKILL.md'},
    {id:'vocabulary-practice-feedback',name:'法语词汇练习生成与反馈',version:'1.0.0',description:'生成经过结构校验的语境练习，并依据标准答案提供反馈。',module:'js/skills/vocabulary-practice.js',document:'skills/vocabulary-practice-feedback/SKILL.md'}
  ];
  function isEnabled(id) {
    const value=localStorage.getItem(PREFIX+id);
    return value===null ? true : value==='true';
  }
  function setEnabled(id,enabled) {
    if(!skills.some(item=>item.id===id)) throw new Error('未知 Skill：'+id);
    localStorage.setItem(PREFIX+id,enabled?'true':'false');
    return isEnabled(id);
  }
  global.SkillRegistry={
    list:()=>skills.map(item=>({...item,enabled:isEnabled(item.id)})),
    get:id=>{const item=skills.find(skill=>skill.id===id);return item?{...item,enabled:isEnabled(id)}:null;},
    isEnabled,setEnabled
  };
})(window);
