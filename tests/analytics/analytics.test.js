import test from 'node:test';
import assert from 'node:assert/strict';
import {
  categorizeMastery,
  computeDashboardMetrics,
  computeTryoutTrend,
  evaluateReadiness,
  evaluateTimeAnalysis,
  computeLongitudinalInsights,
  generateStudyPlan5Days,
  computeGamification
} from '../../src/features/analytics/analyticsService.js';

test('categorizeMastery mengembalikan kategori sesuai ambang dan catatan sampel', () => {
  assert.equal(categorizeMastery(0, 0).key, 'none');
  assert.equal(categorizeMastery(90, 15).label, 'Sangat Baik');
  assert.equal(categorizeMastery(75, 10).label, 'Baik');
  assert.equal(categorizeMastery(60, 5).label, 'Cukup');
  assert.match(categorizeMastery(60, 5).confidence, /terbatas/);
  assert.equal(categorizeMastery(45, 12).label, 'Perlu Ditingkatkan');
  assert.equal(categorizeMastery(30, 12).label, 'Lemah');
});

test('computeDashboardMetrics menghasilkan nol/empty state ketika belum ada sesi', () => {
  const m = computeDashboardMetrics([]);
  assert.equal(m.kpis.practiceSessions, 0);
  assert.equal(m.kpis.tryoutSessions, 0);
  assert.equal(m.kpis.totalQuestions, 0);
  assert.equal(m.kpis.completionPct, 0);
  assert.equal(m.allMastery.length, 21);
  assert.equal(m.heatmap.untouched.length, 21);
});

test('computeTryoutTrend memfilter 7 sesi terakhir dan mengurutkan kronologis', () => {
  const history = Array.from({ length: 10 }, (_, i) => ({
    sessionId: `S${i + 1}`,
    mode: 'tryout',
    packageId: `TO-${i + 1}`,
    completedAt: new Date(2026, 0, i + 1).toISOString(),
    scores: { TWK: 70, TIU: 90, TKP: 170 },
    total: 330 + i,
    passed: true
  })).reverse();

  const last7 = computeTryoutTrend(history, '7');
  assert.equal(last7.length, 7);
  assert.equal(last7[0].total, 333);
  assert.equal(last7[6].total, 339);
});

test('evaluateTimeAnalysis menemukan tercepat, terlama, dan cepat tapi salah', () => {
  const details = [
    { question: { id: 'Q1', subtest: 'TIU', materi: 'Berhitung' }, isCorrect: false, chosenIndex: 1 },
    { question: { id: 'Q2', subtest: 'TWK', materi: 'Integritas' }, isCorrect: true, chosenIndex: 0 },
    { question: { id: 'Q3', subtest: 'TIU', materi: 'Berhitung' }, isCorrect: false, chosenIndex: 2 }
  ];
  const res = evaluateTimeAnalysis(details, { Q1: 5, Q2: 30, Q3: 85 }, 120);
  assert.equal(res.avgSec, 40);
  assert.equal(res.fastest.id, 'Q1');
  assert.equal(res.slowest.id, 'Q3');
  assert.equal(res.fastWrong.length, 1);
  assert.equal(res.slowWrong.length, 1);
});

test('evaluateReadiness, computeLongitudinalInsights, dan generateStudyPlan5Days berjalan akurat', () => {
  const history = [
    {
      sessionId: 'S2',
      mode: 'tryout',
      completedAt: '2026-01-02T10:00:00Z',
      totalDurationSec: 5000,
      totalQuestions: 110,
      totalCorrect: 80,
      totalWrong: 30,
      totalBlank: 0,
      scores: { TWK: 90, TIU: 110, TKP: 180 },
      total: 380,
      passed: true,
      topicStats: [{ subtest: 'TIU', materi: 'Deret Angka', score: 10, maxScore: 25, total: 5 }]
    },
    {
      sessionId: 'S1',
      mode: 'tryout',
      completedAt: '2026-01-01T10:00:00Z',
      totalDurationSec: 5500,
      totalQuestions: 110,
      totalCorrect: 65,
      totalWrong: 45,
      totalBlank: 0,
      scores: { TWK: 75, TIU: 85, TKP: 170 },
      total: 330,
      passed: true,
      topicStats: [{ subtest: 'TIU', materi: 'Deret Angka', score: 5, maxScore: 25, total: 5 }]
    }
  ];

  const metrics = computeDashboardMetrics(history);
  const readiness = evaluateReadiness(history, metrics);
  assert.ok(readiness.score > 0);
  assert.match(readiness.confidence, /Sedang/);

  const insights = computeLongitudinalInsights(history);
  assert.equal(insights.highest, 380);
  assert.equal(insights.lowest, 330);
  assert.match(insights.trendLabel, /Meningkat/);

  const plan = generateStudyPlan5Days([{ subtest: 'TIU', materi: 'Deret Angka', pct: 30 }]);
  assert.equal(plan.length, 5);
  assert.match(plan[0].focus, /Deret Angka/);
});

test('computeGamification menghitung streak, target mingguan, dan badge dari data nyata', () => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const history = [
    { mode: 'tryout', completedAt: now.toISOString(), totalQuestions: 110, passed: true, topicStats: [{ subtest: 'TWK', materi: 'Integritas', total: 5 }] },
    { mode: 'latihan', completedAt: yesterday.toISOString(), totalQuestions: 10, passed: null, topicStats: [] },
    { mode: 'latihan', completedAt: twoDaysAgo.toISOString(), totalQuestions: 10, passed: null, topicStats: [] }
  ];
  const g = computeGamification(history, 5);
  assert.equal(g.streakDays, 3);
  assert.equal(g.weeklyCompleted, 3);
  assert.equal(g.weeklyPct, 60);
  assert.ok(g.unlockedCount >= 4);
});
