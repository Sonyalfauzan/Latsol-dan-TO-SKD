import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CUSTOM_LIMITS,
  TIMER_PRESETS,
  formatMinuteSecond,
  computeRemainingFromDeadline,
  estimateTotalSeconds,
  estimateSecondsPerQuestion,
  evaluatePaceProfile,
  validateCustomConfig,
  sampleCustomQuestions
} from '../../src/services/customPracticeService.js';

const mockPool = [
  { id: 'TWK-1', subtest: 'TWK', materi: 'Nasionalisme', difficulty: 'Mudah' },
  { id: 'TWK-2', subtest: 'TWK', materi: 'Integritas', difficulty: 'Menengah' },
  { id: 'TIU-1', subtest: 'TIU', materi: 'Deret Angka', difficulty: 'Sulit' },
  { id: 'TIU-2', subtest: 'TIU', materi: 'Deret Tabel', difficulty: 'Menengah' },
  { id: 'TIU-3', subtest: 'TIU', materi: 'Figural Serial', difficulty: 'HOTS' },
  { id: 'TKP-1', subtest: 'TKP', materi: 'Pelayanan Publik', difficulty: 'Mudah' },
  { id: 'TKP-2', subtest: 'TKP', materi: 'Profesionalisme', difficulty: 'Sulit' }
];

test('default jumlah soal adalah 5 dan preset Easy/Medium/Hard sesuai 60/50/40 detik', () => {
  assert.equal(CUSTOM_LIMITS.defaultQuestions, 5);
  assert.equal(CUSTOM_LIMITS.minPerQuestionSeconds, 10);
  assert.equal(CUSTOM_LIMITS.maxPerQuestionSeconds, 300);
  assert.equal(TIMER_PRESETS.easy.seconds, 60);
  assert.equal(TIMER_PRESETS.medium.seconds, 50);
  assert.equal(TIMER_PRESETS.hard.seconds, 40);
});

test('formatMinuteSecond dan estimasi total waktu cocok contoh 5x60, 10x50, 20x40', () => {
  assert.equal(formatMinuteSecond(estimateTotalSeconds({ timerMode: 'per_question', questionCount: 5, perQuestionSeconds: 60 })), '5 menit');
  assert.equal(formatMinuteSecond(estimateTotalSeconds({ timerMode: 'per_question', questionCount: 10, perQuestionSeconds: 50 })), '8 menit 20 detik');
  assert.equal(formatMinuteSecond(estimateTotalSeconds({ timerMode: 'per_question', questionCount: 20, perQuestionSeconds: 40 })), '13 menit 20 detik');
});

test('estimateSecondsPerQuestion menghitung rata-rata 50 soal / 60 menit = 72 detik', () => {
  assert.equal(estimateSecondsPerQuestion({ timerMode: 'total', questionCount: 50, totalMinutes: 60 }), 72);
  assert.equal(estimateSecondsPerQuestion({ timerMode: 'per_question', questionCount: 10, perQuestionSeconds: 45 }), 45);
});

test('computeRemainingFromDeadline menghitung sisa waktu akurat berbasis timestamp', () => {
  const now = 1_000_000;
  assert.equal(computeRemainingFromDeadline(now + 42_000, now), 42);
  assert.equal(computeRemainingFromDeadline(now - 5_000, now), 0);
});

test('evaluatePaceProfile mendeteksi sering kehabisan waktu, banyak kosong, dan cepat & akurat', () => {
  const locked = evaluatePaceProfile({ totalQ: 10, lockedCount: 4, blankCount: 2, correctCount: 4, avgSec: 55, targetSec: 50 });
  assert.equal(locked.status, 'Sering Kehabisan Waktu');

  const fast = evaluatePaceProfile({ totalQ: 10, lockedCount: 0, blankCount: 0, correctCount: 9, avgSec: 38, targetSec: 50 });
  assert.equal(fast.status, 'Cepat dan Akurat');

  const blank = evaluatePaceProfile({ totalQ: 10, lockedCount: 0, blankCount: 4, correctCount: 5, avgSec: 40, targetSec: 50 });
  assert.equal(blank.status, 'Banyak Soal Tidak Dijawab');
});

test('validateCustomConfig menolak jumlah soal di luar 1..50, durasi manual di luar 10..300 dtk, dan materi kosong', () => {
  assert.equal(validateCustomConfig({ questionCount: 0, timerMode: 'total', totalMinutes: 10, topicMode: 'all' }, 10).valid, false);
  assert.equal(validateCustomConfig({ questionCount: 60, timerMode: 'total', totalMinutes: 10, topicMode: 'all' }, 100).valid, false);
  assert.equal(validateCustomConfig({ questionCount: 5, timerMode: 'per_question', perQuestionSeconds: 5, topicMode: 'all' }, 10).valid, false);
  assert.equal(validateCustomConfig({ questionCount: 5, timerMode: 'per_question', perQuestionSeconds: 301, topicMode: 'all' }, 10).valid, false);
  assert.equal(validateCustomConfig({ questionCount: 5, timerMode: 'total', totalMinutes: 10, topicMode: 'custom', selectedMateri: [] }, 10).valid, false);
});

test('sampleCustomQuestions tidak menduplikasi soal dan mendukung unseen_first serta wrong_first', () => {
  const resBalanced = sampleCustomQuestions(
    [...mockPool, mockPool[0]],
    { questionCount: 6, topicMode: 'all', selectionMethod: 'random', difficulties: ['all'] },
    []
  );
  const ids = resBalanced.questions.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(resBalanced.availableCount, 7);

  const hist = [{ answers: { 'TWK-1': 0, 'TIU-1': 2 }, wrongIds: ['TIU-1'] }];
  const resWrong = sampleCustomQuestions(
    mockPool,
    { questionCount: 2, topicMode: 'all', selectionMethod: 'wrong_first', difficulties: ['all'] },
    hist
  );
  assert.equal(resWrong.questions[0].id, 'TIU-1');

  const resUnseen = sampleCustomQuestions(
    mockPool,
    { questionCount: 5, topicMode: 'all', selectionMethod: 'unseen_first', difficulties: ['all'] },
    hist
  );
  assert.ok(!resUnseen.questions.some((q) => q.id === 'TWK-1' || q.id === 'TIU-1'));
});
