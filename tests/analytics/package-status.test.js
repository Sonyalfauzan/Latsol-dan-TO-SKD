import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPackageStatus,
  summarizePackageStatuses,
  comparePackageAttempts,
  findMostImprovedPackage
} from '../../src/services/packageStatusService.js';

const sampleHistory = [
  {
    sessionId: 'SES-003',
    packageId: 'LAT-TIU-DER-P01',
    title: 'Deret Angka — Paket 1',
    mode: 'latihan',
    completedAt: '2026-12-15T10:00:00.000Z',
    durationSeconds: 180,
    scores: { total: 45 },
    totalQuestions: 10,
    correct: 9,
    answers: { q1: 1, q2: 2, q3: 0 }
  },
  {
    sessionId: 'SES-002',
    packageId: 'LAT-TIU-DER-P01',
    title: 'Deret Angka — Paket 1',
    mode: 'latihan',
    completedAt: '2026-12-12T10:00:00.000Z',
    durationSeconds: 240,
    scores: { total: 35 },
    totalQuestions: 10,
    correct: 7,
    answers: { q1: 0, q2: 2, q3: 1 }
  },
  {
    sessionId: 'SES-001',
    packageId: 'TO-01',
    title: 'Tryout SKD 01',
    mode: 'tryout',
    completedAt: '2026-12-10T10:00:00.000Z',
    durationSeconds: 5000,
    scores: { total: 380 },
    totalQuestions: 110,
    correct: 75,
    answers: {}
  }
];

test('getPackageStatus membedakan belum dikerjakan, sedang berlangsung, selesai 1x, dan dikerjakan ulang', () => {
  const sNone = getPackageStatus('TO-02', { history: sampleHistory });
  assert.equal(sNone.code, 'not_started');
  assert.equal(sNone.label, 'Belum Dikerjakan');
  assert.equal(sNone.icon, '○');

  const sActive = getPackageStatus('TO-02', {
    activeSession: { packageId: 'TO-02' },
    history: sampleHistory
  });
  assert.equal(sActive.code, 'in_progress');
  assert.equal(sActive.label, 'Sedang Dikerjakan');
  assert.equal(sActive.icon, '●');

  const sDone = getPackageStatus('TO-01', { history: sampleHistory });
  assert.equal(sDone.code, 'completed');
  assert.equal(sDone.label, 'Sudah Dikerjakan');
  assert.equal(sDone.icon, '✓');
  assert.equal(sDone.attemptCount, 1);
  assert.equal(sDone.lastScore, 380);

  const sRetake = getPackageStatus('LAT-TIU-DER-P01', { history: sampleHistory });
  assert.equal(sRetake.code, 'retaken');
  assert.equal(sRetake.label, 'Dikerjakan Ulang');
  assert.equal(sRetake.icon, '↻');
  assert.equal(sRetake.attemptCount, 2);
  assert.equal(sRetake.bestScore, 45);
  assert.equal(sRetake.lastScore, 45);
  assert.equal(sRetake.avgScore, 40);
});

test('summarizePackageStatuses memisahkan jumlah paket unik dari total percobaan', () => {
  const { counts } = summarizePackageStatuses(['TO-01', 'TO-02', 'LAT-TIU-DER-P01'], {
    activeSession: { packageId: 'TO-02' },
    history: sampleHistory
  });
  assert.equal(counts.totalPackages, 3);
  assert.equal(counts.notStarted, 0);
  assert.equal(counts.inProgress, 1);
  assert.equal(counts.completedAny, 2);
  assert.equal(counts.retaken, 1);
  assert.equal(counts.totalAttempts, 3);
});

test('comparePackageAttempts mendeteksi soal diperbaiki, masih salah, dan selisih waktu', () => {
  const qs = [
    { id: 'q1', subtest: 'TIU', materi: 'Deret Angka', answerIndex: 1 },
    { id: 'q2', subtest: 'TIU', materi: 'Deret Angka', answerIndex: 2 },
    { id: 'q3', subtest: 'TIU', materi: 'Deret Angka', answerIndex: 2 }
  ];
  const cmp = comparePackageAttempts(sampleHistory[0], sampleHistory[1], qs);
  assert.equal(cmp.scoreDelta, 10);
  assert.equal(cmp.correctDelta, 2);
  assert.equal(cmp.durationDelta, -60);
  assert.equal(cmp.trend, 'naik');
  assert.equal(cmp.improved.length, 1);
  assert.equal(cmp.improved[0].id, 'q1');
  assert.equal(cmp.stillWrong.length, 1);
  assert.equal(cmp.stillWrong[0].id, 'q3');
  assert.equal(cmp.regressed.length, 0);
});

test('findMostImprovedPackage menemukan paket dengan kenaikan nilai terbesar', () => {
  const best = findMostImprovedPackage(sampleHistory);
  assert.equal(best.packageId, 'LAT-TIU-DER-P01');
  assert.equal(best.delta, 10);
  assert.equal(best.attempts, 2);
});
