import { STORAGE_KEYS } from '../config/constants.js';
import { readStorage, writeStorage, removeStorage } from '../utils/storage.js';
import { getParticipantId } from '../services/historyService.js';

export function loadActiveExamState() {
  return readStorage(STORAGE_KEYS.ACTIVE_EXAM, null);
}

export function saveActiveExamState(state) {
  if (!state) return false;
  return writeStorage(STORAGE_KEYS.ACTIVE_EXAM, {
    ...state,
    updatedAt: new Date().toISOString()
  });
}

export function clearActiveExamState() {
  removeStorage(STORAGE_KEYS.ACTIVE_EXAM);
}

export function createInitialExamState({
  mode,
  practiceMode = 'learn',
  packageMeta,
  category = 'umum',
  durationSeconds = 0
}) {
  const now = Date.now();
  return {
    participantId: getParticipantId(),
    sessionId: `SES-${now}-${Math.random().toString(36).slice(2, 7)}`,
    mode,
    practiceMode,
    packageId: packageMeta.packageId,
    title: packageMeta.title || packageMeta.packageId,
    subtest: packageMeta.subtest || null,
    materi: packageMeta.materi || null,
    file: packageMeta.file,
    answerFile: packageMeta.answerFile,
    category,
    durationSeconds,
    remainingSeconds: durationSeconds,
    currentIndex: 0,
    answers: {},
    flagged: {},
    questionTimes: {},
    questionEnteredAt: now,
    startedAt: new Date(now).toISOString()
  };
}

export function recordQuestionTime(state, questionId) {
  if (!state || !questionId) return;
  const now = Date.now();
  const entered = Number(state.questionEnteredAt || now);
  const deltaSec = Math.max(0, Math.min(600, Math.round((now - entered) / 1000)));
  if (!state.questionTimes) state.questionTimes = {};
  state.questionTimes[questionId] = (state.questionTimes[questionId] || 0) + deltaSec;
  state.questionEnteredAt = now;
}
