import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

test('tryout-01 memenuhi komposisi 30 TWK / 35 TIU / 45 TKP tanpa kebocoran kunci', () => {
  const qData = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/tryout/tryout-01.json'), 'utf8'));
  const aData = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/answers/tryout/tryout-01.json'), 'utf8'));

  assert.equal(qData.questions.length, 110);
  assert.equal(aData.answers.length, 110);

  const counts = { TWK: 0, TIU: 0, TKP: 0 };
  for (const q of qData.questions) {
    counts[q.subtest] += 1;
    assert.equal('answerIndex' in q, false, `answerIndex bocor pada ${q.id}`);
    assert.equal('scores' in q, false, `scores bocor pada ${q.id}`);
    assert.equal(q.options.length, 5);
  }
  assert.deepEqual(counts, { TWK: 30, TIU: 35, TKP: 45 });
});

test('soal TKP menggunakan pembobotan unik 1 sampai 5', () => {
  const aData = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'content/answers/latihan/tkp/pelayanan-publik/paket-01.json'), 'utf8')
  );
  for (const ans of aData.answers) {
    const sorted = [...ans.scores].sort((a, b) => a - b);
    assert.deepEqual(sorted, [1, 2, 3, 4, 5]);
  }
});
