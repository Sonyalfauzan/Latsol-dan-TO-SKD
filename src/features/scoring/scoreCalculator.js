import { REGULATION } from '../../config/regulation.js';

export function evaluatePassingGrade(scores, categoryKey = 'umum') {
  const category = REGULATION.categories[categoryKey] || REGULATION.categories.umum;
  const th = category.thresholds;
  const subtestStatus = {
    TWK: th.TWK === null ? true : scores.TWK >= th.TWK,
    TIU: th.TIU === null ? true : scores.TIU >= th.TIU,
    TKP: th.TKP === null ? true : scores.TKP >= th.TKP,
    TOTAL: th.TOTAL === null ? true : scores.total >= th.TOTAL
  };
  const passed = subtestStatus.TWK && subtestStatus.TIU && subtestStatus.TKP && subtestStatus.TOTAL;
  return {
    categoryKey,
    categoryLabel: category.label,
    thresholds: th,
    subtestStatus,
    passed
  };
}

export function calculateScore({ questions, answerList, userAnswers, category = 'umum', isTryout = true }) {
  const answerMap = new Map((answerList || []).map((item) => [item.id, item]));
  const scores = { TWK: 0, TIU: 0, TKP: 0, total: 0 };
  const breakdown = {
    TWK: { total: 0, answered: 0, correct: 0, wrong: 0, blank: 0, score: 0, maxScore: 0 },
    TIU: { total: 0, answered: 0, correct: 0, wrong: 0, blank: 0, score: 0, maxScore: 0 },
    TKP: { total: 0, answered: 0, correct: 0, wrong: 0, blank: 0, score: 0, maxScore: 0 }
  };
  const topicStats = {};
  const details = [];

  for (const q of questions) {
    const sub = q.subtest;
    const ans = answerMap.get(q.id);
    const chosen = userAnswers?.[q.id];
    const hasAnswer = Number.isInteger(chosen) && chosen >= 0 && chosen <= 4;

    breakdown[sub].total += 1;
    breakdown[sub].maxScore += 5;

    const topicKey = q.materi || q.topic || sub;
    if (!topicStats[topicKey]) {
      topicStats[topicKey] = { subtest: sub, materi: topicKey, total: 0, score: 0, maxScore: 0, correct: 0 };
    }
    topicStats[topicKey].total += 1;
    topicStats[topicKey].maxScore += 5;

    let earned = 0;
    let isCorrect = false;

    if (!hasAnswer) {
      breakdown[sub].blank += 1;
    } else {
      breakdown[sub].answered += 1;
      if (sub === 'TKP') {
        earned = Array.isArray(ans?.scores) ? Number(ans.scores[chosen] || 0) : 0;
        isCorrect = earned === 5;
        if (isCorrect) breakdown[sub].correct += 1;
        else breakdown[sub].wrong += 1;
      } else {
        isCorrect = chosen === ans?.answerIndex;
        earned = isCorrect ? 5 : 0;
        if (isCorrect) breakdown[sub].correct += 1;
        else breakdown[sub].wrong += 1;
      }
    }

    scores[sub] += earned;
    breakdown[sub].score += earned;
    topicStats[topicKey].score += earned;
    if (isCorrect) topicStats[topicKey].correct += 1;

    details.push({
      question: q,
      answer: ans,
      chosenIndex: hasAnswer ? chosen : null,
      earned,
      isCorrect
    });
  }

  scores.total = scores.TWK + scores.TIU + scores.TKP;

  const totalQuestions = questions.length;
  const totalCorrect = breakdown.TWK.correct + breakdown.TIU.correct + breakdown.TKP.correct;
  const totalWrong = breakdown.TWK.wrong + breakdown.TIU.wrong + breakdown.TKP.wrong;
  const totalBlank = breakdown.TWK.blank + breakdown.TIU.blank + breakdown.TKP.blank;

  const passingGrade = isTryout ? evaluatePassingGrade(scores, category) : null;

  return {
    scores,
    maxTotal: totalQuestions * 5,
    totalQuestions,
    totalCorrect,
    totalWrong,
    totalBlank,
    accuracyPercent: totalQuestions ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
    breakdown,
    topicStats: Object.values(topicStats),
    passingGrade,
    details
  };
}
