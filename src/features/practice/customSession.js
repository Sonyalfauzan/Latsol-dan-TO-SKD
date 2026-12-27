import { loadQuestionPacket, loadAnswerPacket } from '../../services/contentService.js';
import { buildQuestionHistoryIndex } from '../../services/customPracticeService.js';

export const SUBS = ['TWK', 'TIU', 'TKP'];
const shuffle = (a, rng = Math.random) => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/** Bagi jumlah soal merata: antar-subtes dulu, lalu antar-materi. keys = "SUB/slug". */
export function allocateQuota(keys, count, rng = Math.random) {
  const groups = shuffle(SUBS.map((s) => shuffle(keys.filter((k) => k.startsWith(`${s}/`)), rng)).filter((g) => g.length), rng);
  const quota = new Map();
  const cursor = groups.map(() => 0);
  for (let n = 0; groups.length && n < count; n++) {
    const g = n % groups.length;
    const key = groups[g][cursor[g]++ % groups[g].length];
    quota.set(key, (quota.get(key) || 0) + 1);
  }
  return quota;
}

/** Hanya memuat paket yang dibutuhkan. Mengembalikan referensi "SUB/slug/paket.indeks". */
export async function drawRefs(index, { keys, count, difficulties }, history = []) {
  const { seen } = buildQuestionHistoryIndex(history);
  const parts = await Promise.all([...allocateQuota(keys, count)].map(async ([key, k]) => {
    const [sub, slug] = key.split('/');
    const items = index.latihan.breakdown[sub][slug].items;
    const pool = items.map((p, i) => ({ p, no: i + 1 }))
      .filter(({ p }) => !difficulties.length || difficulties.includes(p.difficulty));
    const picked = shuffle(pool).slice(0, Math.min(k, Math.max(3, Math.ceil(k / 5))));
    const packets = await Promise.all(picked.map(async ({ p, no }) =>
      (await loadQuestionPacket(p.file)).questions.map((q, i) => ({ ref: `${key}/${no}.${i}`, old: seen.has(q.id) }))));
    // selang-seling antar paket, soal yang belum pernah dijawab didahulukan
    packets.forEach((l) => shuffle(l));
    const mixed = [];
    for (let i = 0; packets.some((l) => i < l.length); i++) packets.forEach((l) => l[i] && mixed.push(l[i]));
    return mixed.sort((a, b) => a.old - b.old).slice(0, k).map((x) => x.ref);
  }));
  return SUBS.flatMap((s) => shuffle(parts.flat().filter((r) => r.startsWith(`${s}/`))));
}

export const encodeRefs = (refs) => `custom:${refs.join(',')}`;
export const isCustomFile = (file) => String(file || '').startsWith('custom:');

/** Referensi divalidasi terhadap indeks (data bisa berasal dari backup/cloud). */
export async function loadCustomSet(index, file, withAnswers = true) {
  const refs = String(file).slice(7).split(',').slice(0, 50);
  const rows = await Promise.all(refs.map(async (ref) => {
    const m = /^(TWK|TIU|TKP)\/([a-z0-9-]+)\/(\d{1,3})\.(\d{1,2})$/.exec(ref);
    const meta = m && index.latihan.breakdown[m[1]]?.[m[2]]?.items[Number(m[3]) - 1];
    if (!meta) throw new Error('Data sesi custom tidak valid.');
    const question = (await cached(meta.file, loadQuestionPacket)).questions[Number(m[4])];
    if (!question) throw new Error('Soal sesi ini sudah tidak tersedia.');
    const answer = withAnswers
      ? (await cached(meta.answerFile, loadAnswerPacket)).answers.find((a) => a.id === question.id)
      : null;
    return { question, answer };
  }));
  return { questions: rows.map((r) => r.question), answers: rows.map((r) => r.answer).filter(Boolean) };
}

const cache = new Map();
function cached(path, loader) {
  if (!cache.has(path)) cache.set(path, loader(path).catch((e) => { cache.delete(path); throw e; }));
  return cache.get(path);
}
