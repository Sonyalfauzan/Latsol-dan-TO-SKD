import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateScore, evaluatePassingGrade } from '../../src/features/scoring/scoreCalculator.js';

test('evaluatePassingGrade mengevaluasi kategori umum dengan tepat', () => {
  const pass = evaluatePassingGrade({ TWK: 65, TIU: 80, TKP: 166, total: 311 }, 'umum');
  assert.equal(pass.passed, true);

  const failTiu = evaluatePassingGrade({ TWK: 100, TIU: 75, TKP: 200, total: 375 }, 'umum');
  assert.equal(failTiu.passed, false);
  assert.equal(failTiu.subtestStatus.TIU, false);
});

test('evaluatePassingGrade mengevaluasi kategori cumlaude_diaspora dan disabilitas_papua', () => {
  const clPass = evaluatePassingGrade({ TWK: 50, TIU: 85, TKP: 176, total: 311 }, 'cumlaude_diaspora');
  assert.equal(clPass.passed, true);

  const clFail = evaluatePassingGrade({ TWK: 100, TIU: 80, TKP: 200, total: 380 }, 'cumlaude_diaspora');
  assert.equal(clFail.passed, false);

  const disPass = evaluatePassingGrade({ TWK: 40, TIU: 60, TKP: 186, total: 286 }, 'disabilitas_papua');
  assert.equal(disPass.passed, true);
});

test('calculateScore menghitung skor TWK, TIU, TKP dan soal kosong dengan benar', () => {
  const questions = [
    { id: 'Q1', subtest: 'TWK', materi: 'Nasionalisme', options: ['A', 'B', 'C', 'D', 'E'] },
    { id: 'Q2', subtest: 'TIU', materi: 'Berhitung', options: ['A', 'B', 'C', 'D', 'E'] },
    { id: 'Q3', subtest: 'TKP', materi: 'Pelayanan Publik', options: ['A', 'B', 'C', 'D', 'E'] },
    { id: 'Q4', subtest: 'TWK', materi: 'Integritas', options: ['A', 'B', 'C', 'D', 'E'] }
  ];
  const answerList = [
    { id: 'Q1', answerIndex: 2 },
    { id: 'Q2', answerIndex: 0 },
    { id: 'Q3', scores: [1, 2, 3, 4, 5], bestIndex: 4 },
    { id: 'Q4', answerIndex: 1 }
  ];
  const userAnswers = { Q1: 2, Q2: 1, Q3: 3 }; // Q1 benar (+5), Q2 salah (0), Q3 bobot 4 (+4), Q4 kosong (0)

  const res = calculateScore({ questions, answerList, userAnswers, isTryout: false });
  assert.equal(res.scores.TWK, 5);
  assert.equal(res.scores.TIU, 0);
  assert.equal(res.scores.TKP, 4);
  assert.equal(res.scores.total, 9);
  assert.equal(res.totalCorrect, 1);
  assert.equal(res.totalWrong, 2);
  assert.equal(res.totalBlank, 1);
});
