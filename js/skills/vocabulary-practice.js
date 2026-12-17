/* LEXIQUE AI Skill: vocabulary-practice-feedback
 * Version: 1.0.0
 * Purpose: generate validated contextual exercises and provide evidence-based feedback.
 */
(function (global) {
  'use strict';

  function normalizeAnswer(value) {
    return String(value || '').normalize('NFC').toLocaleLowerCase()
      .replace(/[\s\u00a0]+/g, ' ')
      .replace(/^[\s.,;:!?¿¡«»"“”'’()\[\]{}]+|[\s.,;:!?¿¡«»"“”'’()\[\]{}]+$/g, '')
      .trim();
  }

  function buildInstruction(context) {
    const word = String(context.word || '').trim();
    return [
      '你正在执行 LEXIQUE AI Skill：法语词汇练习生成与反馈（vocabulary-practice-feedback）v1.0。',
      '目标词汇：' + word,
      '学习者水平：' + (context.level || 'B2–C1') + '；学习前熟悉程度：' + (context.priorKnowledge || '未说明') + '；学习目标：' + (context.goal || '准确理解并使用目标词') + '；学习策略：' + (context.strategy || '语境推断') + '。',
      '请生成且只生成一道单空填空题，使用自然、完整、符合现代法语习惯的句子。题目应检验目标词的真实语义或典型搭配，而不是只考拼写。',
      '题面必须恰好包含一个连续的六下划线空格 ______；目标词及其任何明显变形不得出现在题面中。目标词必须能够原样填入空格，保证句子语法正确、语义自然。',
      '只输出合法 JSON 对象，字段严格为 question、explanation、skill。question 是法语题面；explanation 用中文说明语境线索和答案依据，但不要把答案写入题面；skill 用简短中文说明本题考查的能力。',
      '不要输出答案字段、选项、第二道题、Markdown 或额外解释。优先完成一道最典型、最明确的练习，不要轻易拒绝生成。',
      '质量要求：先判断目标词词性和必要语法形式，再选择常见词义与典型搭配；优先使用简单句法和充分的语境线索。目标词必须原样填入空格。只有目标词为空或明显无法识别时，才返回 {"error":"目标词信息不足"}。'
    ].join('\n');
  }

  function parseAndValidate(raw, targetWord) {
    const target = String(targetWord || '').trim();
    if (!target) throw new Error('缺少练习目标词。');
    let text = String(raw || '').trim()
      .replace(/^\s*```(?:json)?\s*/i, '')
      .replace(/\s*```\s*$/i, '');
    const first = text.indexOf('{');
    const last = text.lastIndexOf('}');
    if (first < 0 || last <= first) throw new Error('模型没有返回有效的练习 JSON。');
    let parsed;
    try { parsed = JSON.parse(text.slice(first, last + 1)); }
    catch (_) { throw new Error('模型返回的练习 JSON 不完整，请重试。'); }
    if (parsed.error) throw new Error(String(parsed.error));
    const question = String(parsed.question || '').trim();
    const explanation = String(parsed.explanation || '').trim();
    const skill = String(parsed.skill || '').trim();
    if (!question) throw new Error('练习题面为空。');
    if ((question.match(/______/g) || []).length !== 1 || question.replace(/______/g, '').includes('______')) {
      throw new Error('练习题必须且只能包含一个 ______ 空格。');
    }
    const normalizedQuestion = ' ' + normalizeAnswer(question) + ' ';
    const normalizedTarget = ' ' + normalizeAnswer(target) + ' ';
    if (normalizedQuestion.includes(normalizedTarget)) {
      throw new Error('题面提前出现了目标词，已拒绝这道练习。');
    }
    if (!/[.!?…]$/.test(question)) throw new Error('题面不是完整句子，请重试。');
    if (!explanation || !skill) throw new Error('练习缺少语境说明或考查能力。');
    return { question, explanation, skill, expectedAnswer: target, acceptedAnswers: [] };
  }

  function evaluateAnswer(answer, exercise) {
    const expected = String(exercise && exercise.expectedAnswer || '').trim();
    const accepted = [expected].concat(Array.isArray(exercise && exercise.acceptedAnswers) ? exercise.acceptedAnswers : []);
    const normalized = normalizeAnswer(answer);
    const correct = accepted.some(item => normalizeAnswer(item) === normalized);
    return { correct, expected, answer: String(answer || '').trim() };
  }

  function buildFeedback(result, exercise) {
    const prefix = result.correct ? '【批改结果】✓ 正确。' : '【批改结果】✗ 暂未答对。';
    const answerBlock = result.correct
      ? '【答案核对】你的答案「' + result.answer + '」与本题目标词「' + result.expected + '」一致。'
      : '【你的答案】' + result.answer + '\n【本题标准答案】' + result.expected;
    return prefix + '\n\n' + answerBlock +
      '\n\n【语境说明】' + exercise.explanation +
      '\n\n【学习监控】本题考查：' + exercise.skill +
      '。请判断自己遇到的困难属于词义理解、搭配选择还是语境判断，并据此决定是否需要再次练习。';
  }

  global.VocabularyPracticeSkill = {
    id: 'vocabulary-practice-feedback',
    version: '1.0.0',
    buildInstruction,
    parseAndValidate,
    evaluateAnswer,
    buildFeedback
  };
})(window);
