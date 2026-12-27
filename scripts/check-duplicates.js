import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content');

function walkJson(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJson(full, out);
    else if (entry.isFile() && entry.name.endsWith('.json')) out.push(full);
  }
  return out.sort();
}

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function main() {
  const files = [
    ...walkJson(path.join(CONTENT_DIR, 'tryout')),
    ...walkJson(path.join(CONTENT_DIR, 'latihan'))
  ];

  const seenIds = new Map();
  const seenPrompts = new Map();
  const idDuplicates = [];
  const textDuplicates = [];
  let total = 0;

  for (const file of files) {
    const rel = path.relative(ROOT, file);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const q of data.questions || []) {
      if (q.reusedFrom) continue; // salinan yang sengaja dan dinyatakan
      total += 1;

      if (seenIds.has(q.id)) {
        idDuplicates.push({ id: q.id, first: seenIds.get(q.id), second: rel });
      } else {
        seenIds.set(q.id, rel);
      }

      // Gabungkan teks soal + signature figural (jika ada) agar soal visual berbeda tidak false positive
      const baseText = normalizeText(q.question);
      const sig = q.figural
        ? `${baseText}::${JSON.stringify(q.figural.frames)}::${JSON.stringify(q.figural.opts)}`
        : `${baseText}::${normalizeText((q.options || []).join('|'))}`;

      if (seenPrompts.has(sig)) {
        textDuplicates.push({ id: q.id, first: seenPrompts.get(sig), second: rel });
      } else {
        seenPrompts.set(sig, `${q.id} (${rel})`);
      }
    }
  }

  console.log('=== PEMERIKSAAN DUPLIKASI SKD CPNS 2026 ===');
  console.log(`Total Soal Diperiksa : ${total}`);
  console.log(`ID Unik              : ${seenIds.size}`);
  console.log(`Duplikasi ID         : ${idDuplicates.length}`);
  console.log(`Duplikasi Teks+Opsi  : ${textDuplicates.length}`);

  if (idDuplicates.length > 0) {
    console.error('\nDuplikasi ID ditemukan:');
    for (const d of idDuplicates.slice(0, 15)) {
      console.error(`- ${d.id}: ${d.first} <-> ${d.second}`);
    }
  }
  if (textDuplicates.length > 0) {
    console.error('\nDuplikasi teks soal ditemukan:');
    for (const d of textDuplicates.slice(0, 15)) {
      console.error(`- ${d.id} (${d.second}) mirip dengan ${d.first}`);
    }
  }

  if (idDuplicates.length > 0 || textDuplicates.length > 0) {
    process.exit(1);
  }
  console.log('Status               : BEBAS DUPLIKASI');
}

main();
