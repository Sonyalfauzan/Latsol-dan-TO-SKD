import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content');

const EXPECTED_TRYOUT_PACKETS = 50;
const EXPECTED_TRYOUT_SIZE = 110;
const EXPECTED_LATIHAN_PER_MATERI = 50;
const EXPECTED_LATIHAN_SIZE = 10;

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function walkJson(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJson(full, out);
    else if (entry.isFile() && entry.name.endsWith('.json')) out.push(full);
  }
  return out.sort();
}

function validatePacket(questionFile, answerFile, errors) {
  const relQ = path.relative(ROOT, questionFile);
  if (!fs.existsSync(answerFile)) {
    errors.push(`Berkas kunci jawaban tidak ditemukan untuk ${relQ}`);
    return { count: 0, figural: 0 };
  }

  const qData = readJson(questionFile);
  const aData = readJson(answerFile);

  if (!Array.isArray(qData.questions) || !Array.isArray(aData.answers)) {
    errors.push(`Struktur array questions/answers tidak valid di ${relQ}`);
    return { count: 0, figural: 0 };
  }

  if (qData.questions.length !== aData.answers.length) {
    errors.push(`Jumlah soal (${qData.questions.length}) != jumlah jawaban (${aData.answers.length}) di ${relQ}`);
  }

  const ansById = new Map(aData.answers.map((item) => [item.id, item]));
  let figuralCount = 0;

  for (const q of qData.questions) {
    // Pastikan kunci jawaban tidak bocor di file soal
    if ('answerIndex' in q || 'answerLetter' in q || 'scores' in q || 'explanation' in q) {
      errors.push(`Kebocoran kunci jawaban/pembahasan pada file soal ${relQ} (${q.id})`);
    }
    if (!q.id || typeof q.id !== 'string') {
      errors.push(`ID soal tidak valid di ${relQ}`);
    }
    if (!['TWK', 'TIU', 'TKP'].includes(q.subtest)) {
      errors.push(`Subtes tidak valid (${q.subtest}) pada ${q.id}`);
    }
    if (!q.question || typeof q.question !== 'string' || q.question.trim().length < 10) {
      errors.push(`Teks soal terlalu pendek/kosong pada ${q.id}`);
    }
    if (!Array.isArray(q.options) || q.options.length !== 5) {
      errors.push(`Jumlah pilihan harus 5 pada ${q.id}`);
    }

    if (q.figural) {
      figuralCount += 1;
      if (!q.figural.asset) {
        errors.push(`Aset SVG tidak dicantumkan untuk soal figural ${q.id}`);
      } else {
        const assetPath = path.join(ROOT, q.figural.asset);
        if (!fs.existsSync(assetPath)) {
          errors.push(`Aset SVG tidak ditemukan (${q.figural.asset}) pada ${q.id}`);
        }
      }
    }

    const ans = ansById.get(q.id);
    if (!ans) {
      errors.push(`Kunci jawaban tidak ditemukan untuk ID ${q.id} di ${path.relative(ROOT, answerFile)}`);
      continue;
    }

    if (!ans.explanation || String(ans.explanation).trim().length < 15) {
      errors.push(`Pembahasan kosong/terlalu pendek pada ${q.id}`);
    }

    if (q.subtest === 'TKP') {
      const sorted = Array.isArray(ans.scores) ? [...ans.scores].sort((a, b) => a - b) : [];
      if (sorted.join(',') !== '1,2,3,4,5') {
        errors.push(`Bobot TKP harus permutasi [1,2,3,4,5] pada ${q.id}`);
      }
    } else {
      if (!Number.isInteger(ans.answerIndex) || ans.answerIndex < 0 || ans.answerIndex > 4) {
        errors.push(`answerIndex tidak valid (${ans.answerIndex}) pada ${q.id}`);
      }
    }
  }

  return { count: qData.questions.length, figural: figuralCount };
}

function main() {
  const errors = [];
  const tryoutFiles = walkJson(path.join(CONTENT_DIR, 'tryout'));
  const latihanFiles = walkJson(path.join(CONTENT_DIR, 'latihan'));

  let totalQuestions = 0;
  let totalFigural = 0;

  if (tryoutFiles.length !== EXPECTED_TRYOUT_PACKETS) {
    errors.push(`Jumlah paket tryout ${tryoutFiles.length}, seharusnya ${EXPECTED_TRYOUT_PACKETS}`);
  }

  for (const file of tryoutFiles) {
    const rel = path.relative(path.join(CONTENT_DIR, 'tryout'), file);
    const ansFile = path.join(CONTENT_DIR, 'answers', 'tryout', rel);
    const data = readJson(file);
    if (data.questions.length !== EXPECTED_TRYOUT_SIZE) {
      errors.push(`Tryout ${rel} berisi ${data.questions.length} soal, seharusnya ${EXPECTED_TRYOUT_SIZE}`);
    }
    const counts = { TWK: 0, TIU: 0, TKP: 0 };
    for (const q of data.questions) counts[q.subtest] = (counts[q.subtest] || 0) + 1;
    if (counts.TWK !== 30 || counts.TIU !== 35 || counts.TKP !== 45) {
      errors.push(`Komposisi tryout ${rel} tidak sesuai: ${JSON.stringify(counts)}`);
    }
    const res = validatePacket(file, ansFile, errors);
    totalQuestions += res.count;
    totalFigural += res.figural;
  }

  const byMateri = new Map();
  for (const file of latihanFiles) {
    const rel = path.relative(path.join(CONTENT_DIR, 'latihan'), file);
    const ansFile = path.join(CONTENT_DIR, 'answers', 'latihan', rel);
    const materiKey = path.dirname(rel);
    byMateri.set(materiKey, (byMateri.get(materiKey) || 0) + 1);
    const data = readJson(file);
    if (data.questions.length !== EXPECTED_LATIHAN_SIZE) {
      errors.push(`Latihan ${rel} berisi ${data.questions.length} soal, seharusnya ${EXPECTED_LATIHAN_SIZE}`);
    }
    const res = validatePacket(file, ansFile, errors);
    totalQuestions += res.count;
    totalFigural += res.figural;
  }

  if (byMateri.size !== 28) {
    errors.push(`Jumlah materi latihan ${byMateri.size}, seharusnya 28`);
  }
  for (const [materiKey, count] of byMateri.entries()) {
    if (count !== EXPECTED_LATIHAN_PER_MATERI) {
      errors.push(`Materi ${materiKey} memiliki ${count} paket, seharusnya ${EXPECTED_LATIHAN_PER_MATERI}`);
    }
  }

  console.log('=== VALIDASI BANK SOAL SKD CPNS 2026 ===');
  console.log(`Paket Tryout  : ${tryoutFiles.length}`);
  console.log(`Paket Latihan : ${latihanFiles.length} (${byMateri.size} materi)`);
  console.log(`Total Soal    : ${totalQuestions}`);
  console.log(`Soal Figural  : ${totalFigural} (dengan aset SVG)`);
  console.log(`Temuan Error  : ${errors.length}`);

  if (errors.length > 0) {
    console.error('\nDaftar error (maks. 25 pertama):');
    for (const err of errors.slice(0, 25)) console.error(`- ${err}`);
    process.exit(1);
  }
  console.log('Status        : LULUS VALIDASI');
}

main();
