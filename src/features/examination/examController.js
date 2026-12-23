import { saveActiveExamState, clearActiveExamState, recordQuestionTime } from '../../hooks/useExamState.js';
import { calculateScore } from '../scoring/scoreCalculator.js';
import { saveHistoryEntry } from '../../services/historyService.js';
import { buildSessionAnalysis } from '../analytics/analyticsService.js';

export function answerQuestion(state, questionId, optionIndex) {
  state.answers[questionId] = optionIndex;
  saveActiveExamState(state);
  return state;
}

export function toggleFlagQuestion(state, questionId) {
  if (state.flagged[questionId]) delete state.flagged[questionId];
  else state.flagged[questionId] = true;
  saveActiveExamState(state);
  return state;
}

export function finalizeExam({ state, questions, answerList }) {
  const activeQ = questions[state.currentIndex];
  if (activeQ) recordQuestionTime(state, activeQ.id);

  const completedAt = new Date().toISOString();
  const totalDurationSec = state.startedAt
    ? Math.max(1, Math.round((new Date(completedAt).getTime() - new Date(state.startedAt).getTime()) / 1000))
    : Object.values(state.questionTimes || {}).reduce((a, b) => a + b, 0);

  const result = calculateScore({
    questions,
    answerList,
    userAnswers: state.answers,
    category: state.category,
    isTryout: state.mode === 'tryout'
  });

  const analysis = buildSessionAnalysis(result, state.questionTimes || {}, totalDurationSec);

  const sessionRecord = saveHistoryEntry({
    participantId: state.participantId,
    sessionId: state.sessionId,
    packageId: state.packageId,
    title: state.title,
    mode: state.mode,
    practiceMode: state.practiceMode,
    subtest: state.subtest || (questions.length && state.mode === 'latihan' ? questions[0].subtest : null),
    materi: state.materi || (questions.length && state.mode === 'latihan' ? questions[0].materi : null),
    file: state.file,
    answerFile: state.answerFile,
    category: state.category,
    startedAt: state.startedAt,
    completedAt,
    totalDurationSec,
    questionTimes: state.questionTimes || {},
    answers: state.answers || {},
    scores: result.scores,
    total: result.scores.total,
    maxTotal: result.maxTotal,
    totalQuestions: result.totalQuestions,
    totalCorrect: result.totalCorrect,
    totalWrong: result.totalWrong,
    totalBlank: result.totalBlank,
    accuracyPercent: result.accuracyPercent,
    passed: result.passingGrade ? result.passingGrade.passed : null,
    topicStats: result.topicStats,
    breakdown: result.breakdown,
    passingGrade: result.passingGrade,
    analysis
  });

  clearActiveExamState();
  return { result, analysis, sessionRecord };
}
