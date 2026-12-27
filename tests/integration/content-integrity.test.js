import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

test('content/index.json sesuai target 51 tryout, 1.575 latihan, 21.360 soal, dan 1.800 SVG', () => {
  const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/index.json'), 'utf8'));
  assert.equal(index.totals.tryoutPackets, 51);
  assert.equal(index.totals.tryoutQuestions, 5610);
  assert.equal(index.totals.latihanMaterials, 28);
  assert.equal(index.totals.latihanPackets, 1575);
  assert.equal(index.totals.latihanQuestions, 15750);
  assert.equal(index.totals.grandTotalQuestions, 21360);
  assert.equal(index.totals.figuralSvgAssets, 1800);
});

test('semua berkas yang dirujuk content/index.json benar-benar tersedia di disk', () => {
  const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/index.json'), 'utf8'));
  for (const item of index.tryout.items) {
    assert.equal(fs.existsSync(path.join(ROOT, item.file)), true, `Hilang: ${item.file}`);
    assert.equal(fs.existsSync(path.join(ROOT, item.answerFile)), true, `Hilang: ${item.answerFile}`);
  }
  for (const sub of ['TWK', 'TIU', 'TKP']) {
    for (const mat of Object.values(index.latihan.breakdown[sub])) {
      for (const item of mat.items) {
        assert.equal(fs.existsSync(path.join(ROOT, item.file)), true, `Hilang: ${item.file}`);
        assert.equal(fs.existsSync(path.join(ROOT, item.answerFile)), true, `Hilang: ${item.answerFile}`);
      }
    }
  }
});
