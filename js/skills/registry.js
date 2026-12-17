/* LEXIQUE AI Skill registry and local per-Skill settings. */
(function (global) {
  'use strict';
  const STORAGE_PREFIX = 'lexique-studio-skill-enabled-';
  const skills = [
    {
      id: 'theme-vocabulary-recommendation',
      name: '主题词汇推荐',
      version: '1.0.0',
      description: '根据主题、CEFR 等级和数量生成并校验主题词汇。',
      module: 'js/skills/theme-vocabulary.js',
      document: 'skills/theme-vocabulary-recommendation/SKILL.md',
      testPrompt: '请为主题 La protection de l\'environnement 推荐 10 个 B2–C1 法语词汇。每项提供词汇、词性和准确中文释义，并确保覆盖不同语义分支。'
    },
    {
      id: 'word-meaning-analysis',
      name: '法语词义分析与辨析',
      version: '1.0.0',
      description: '分析核心意义、语义范围、近义表达、搭配和例句。',
      module: 'js/skills/word-meaning-analysis.js',
      document: 'skills/word-meaning-analysis/SKILL.md',
      testPrompt: '请分析法语词汇 incontournable，重点比较它与一个真实近义表达的语义差别，并严格按 Skill 的六部分结构回答。'
    }
  ];
  function isEnabled(id) {
    const value = localStorage.getItem(STORAGE_PREFIX + id);
    return value === null ? true : value === 'true';
  }
  function setEnabled(id, enabled) {
    if (!skills.some(skill => skill.id === id)) throw new Error('未知 Skill：' + id);
    localStorage.setItem(STORAGE_PREFIX + id, enabled ? 'true' : 'false');
    return isEnabled(id);
  }
  global.SkillRegistry = {
    list: () => skills.map(skill => ({ ...skill, enabled: isEnabled(skill.id) })),
    get: id => {
      const skill = skills.find(item => item.id === id);
      return skill ? { ...skill, enabled: isEnabled(id) } : null;
    },
    isEnabled,
    setEnabled
  };
})(window);
