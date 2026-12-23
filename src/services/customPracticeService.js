export const CUSTOM_LIMITS = {
  minQuestions: 1,
  maxQuestions: 50,
  defaultQuestions: 5,
  minTotalMinutes: 1,
  maxTotalMinutes: 100,
  defaultTotalMinutes: 10,
  minPerQuestionSeconds: 10,
  maxPerQuestionSeconds: 300,
  defaultPerQuestionSeconds: 60
};

export const TIMER_PRESETS = {
  easy: { key: 'easy', label: 'Easy', seconds: 60, desc: 'Tempo santai untuk memahami pola & konsep.' },
  medium: { key: 'medium', label: 'Medium', seconds: 50, desc: 'Tempo sedang mendekati ritme CAT asli.' },
  hard: { key: 'hard', label: 'Hard', seconds: 40, desc: 'Tekanan waktu tinggi untuk melatih kecepatan.' }
};

export function formatMinuteSecond(totalSeconds) {
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m === 0) return `${rem} detik`;
  if (rem === 0) return `${m} menit`;
  return `${m} menit ${rem} detik`;
}

export function computeRemainingFromDeadline(deadlineMs, nowMs = Date.now()) {
  if (!Number.isFinite(deadlineMs)) return 0;
  return Math.max(0, Math.round((deadlineMs - nowMs) / 1000));
}

export function estimateTotalSeconds(config) {
  const count = Math.max(1, Number(config.questionCount) || CUSTOM_LIMITS.defaultQuestions);
  if (config.timerMode === 'per_question') {
    const pq = Math.max(CUSTOM_LIMITS.minPerQuestionSeconds, Math.min(CUSTOM_LIMITS.maxPerQuestionSeconds, Number(config.perQuestionSeconds) || 60));
    return count * pq;
  }
  return Math.max(60, (Number(config.totalMinutes) || 10) * 60);
}

export function estimateSecondsPerQuestion(config) {
  const count = Math.max(1, Number(config.questionCount) || CUSTOM_LIMITS.defaultQuestions);
  if (config.timerMode === 'per_question') {
    return Math.max(CUSTOM_LIMITS.minPerQuestionSeconds, Math.min(CUSTOM_LIMITS.maxPerQuestionSeconds, Number(config.perQuestionSeconds) || 60));
  }
  const totalSec = Math.max(60, (Number(config.totalMinutes) || 10) * 60);
  return Math.round(totalSec / count);
}

export function evaluatePaceProfile({ totalQ = 1, lockedCount = 0, blankCount = 0, correctCount = 0, avgSec = 0, targetSec = 60 }) {
  const acc = Math.round((correctCount / Math.max(1, totalQ)) * 100);
  const lockRatio = lockedCount / Math.max(1, totalQ);
  const blankRatio = blankCount / Math.max(1, totalQ);

  if (lockRatio >= 0.3) {
    return {
      status: 'Sering Kehabisan Waktu',
      level: 'warn',
      note: `${lockedCount} dari ${totalQ} soal terkunci karena waktu habis. Latih pemangkasan waktu baca soal atau gunakan preset Medium/Easy dulu.`
    };
  }
  if (blankRatio >= 0.3) {
    return {
      status: 'Banyak Soal Tidak Dijawab',
      level: 'warn',
      note: `${blankCount} soal kosong. Pastikan menandai pilihan terbaik sebelum berpindah atau waktu habis.`
    };
  }
  if (avgSec > targetSec * 1.15) {
    return {
      status: 'Cenderung Terlalu Lambat',
      level: 'mid',
      note: `Rata-rata ${avgSec} dtk/soal melampaui target ${targetSec} dtk/soal. Perkuat trik eliminasi cepat.`
    };
  }
  if (acc >= 80 && lockRatio === 0) {
    return {
      status: 'Cepat dan Akurat',
      level: 'good',
      note: `Akurasi ${acc}% tanpa satu pun soal terkunci pada rata-rata ${avgSec} dtk/soal.`
    };
  }
  return {
    status: 'Tempo Stabil',
    level: 'mid',
    note: `Rata-rata ${avgSec} dtk/soal dengan akurasi ${acc}% (${lockedCount} terkunci, ${blankCount} kosong).`
  };
}

export function validateCustomConfig(config, availableCount = Infinity) {
  const errors = [];
  const count = Number(config.questionCount);
  if (!Number.isInteger(count) || count < CUSTOM_LIMITS.minQuestions || count > CUSTOM_LIMITS.maxQuestions) {
    errors.push(`Jumlah soal harus antara ${CUSTOM_LIMITS.minQuestions} dan ${CUSTOM_LIMITS.maxQuestions}.`);
  }
  if (config.timerMode === 'per_question') {
    const pq = Number(config.perQuestionSeconds);
    if (!Number.isFinite(pq) || pq < CUSTOM_LIMITS.minPerQuestionSeconds || pq > CUSTOM_LIMITS.maxPerQuestionSeconds) {
      errors.push(`Waktu per soal harus antara ${CUSTOM_LIMITS.minPerQuestionSeconds}–${CUSTOM_LIMITS.maxPerQuestionSeconds} detik.`);
    }
  } else {
    const tm = Number(config.totalMinutes);
    if (!Number.isFinite(tm) || tm < CUSTOM_LIMITS.minTotalMinutes || tm > CUSTOM_LIMITS.maxTotalMinutes) {
      errors.push(`Durasi total harus antara ${CUSTOM_LIMITS.minTotalMinutes} dan ${CUSTOM_LIMITS.maxTotalMinutes} menit.`);
    }
  }
  if (config.topicMode === 'custom' && (!Array.isArray(config.selectedMateri) || config.selectedMateri.length === 0)) {
    errors.push('Pilih minimal satu materi atau gunakan opsi Semua Subtes.');
  }
  if (availableCount === 0) {
    errors.push('Tidak ada soal yang cocok dengan filter materi dan tingkat kesulitan saat ini.');
  }
  return {
    valid: errors.length === 0,
    shortage: availableCount < count,
    actualCount: Math.min(count, availableCount),
    errors
  };
}

function shuffleInPlace(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildQuestionHistoryIndex(history = []) {
  const seen = new Set();
  const wrong = new Set();
  for (const s of history) {
    if (!s || !s.answers) continue;
    for (const [qid, ch] of Object.entries(s.answers)) {
      if (ch === null || ch === undefined) continue;
      seen.add(qid);
    }
    if (Array.isArray(s.wrongIds)) {
      s.wrongIds.forEach((id) => wrong.add(id));
    }
  }
  return { seen, wrong };
}

export function sampleCustomQuestions(pool, config, history = [], rng = Math.random) {
  const targetCount = Math.max(1, Math.min(CUSTOM_LIMITS.maxQuestions, Number(config.questionCount) || CUSTOM_LIMITS.defaultQuestions));
  const diffs = Array.isArray(config.difficulties) && config.difficulties.length
    ? new Set(config.difficulties.map((d) => String(d).toLowerCase()))
    : null;
  const matSet = config.topicMode === 'custom' && Array.isArray(config.selectedMateri)
    ? new Set(config.selectedMateri)
    : null;

  const seenIds = new Set();
  const filtered = [];
  for (const q of pool) {
    if (!q || !q.id || seenIds.has(q.id)) continue;
    if (matSet && !matSet.has(q.materi || q.m)) continue;
    if (diffs && !diffs.has('all') && !diffs.has(String(q.difficulty || q.d || '').toLowerCase())) continue;
    seenIds.add(q.id);
    filtered.push(q);
  }

  const { seen, wrong } = buildQuestionHistoryIndex(history);
  const method = config.selectionMethod || 'random';
  let ordered = [];

  if (method === 'unseen_first') {
    const unseen = shuffleInPlace(filtered.filter((q) => !seen.has(q.id)), rng);
    const prev = shuffleInPlace(filtered.filter((q) => seen.has(q.id)), rng);
    ordered = [...unseen, ...prev];
  } else if (method === 'wrong_first') {
    const w = shuffleInPlace(filtered.filter((q) => wrong.has(q.id)), rng);
    const rest = shuffleInPlace(filtered.filter((q) => !wrong.has(q.id)), rng);
    ordered = [...w, ...rest];
  } else if (method === 'mixed') {
    const unseen = shuffleInPlace(filtered.filter((q) => !seen.has(q.id)), rng);
    const prev = shuffleInPlace(filtered.filter((q) => seen.has(q.id)), rng);
    const half = Math.ceil(targetCount / 2);
    ordered = [...unseen.slice(0, half), ...prev.slice(0, targetCount - Math.min(half, unseen.length)), ...unseen.slice(half), ...prev.slice(targetCount)];
  } else if (config.topicMode === 'all' && method === 'random') {
    const bySub = { TWK: [], TIU: [], TKP: [] };
    for (const q of filtered) {
      const s = q.subtest || q.sub || 'TIU';
      if (!bySub[s]) bySub[s] = [];
      bySub[s].push(q);
    }
    Object.values(bySub).forEach((arr) => shuffleInPlace(arr, rng));
    const keys = ['TWK', 'TIU', 'TKP'].filter((k) => bySub[k]?.length);
    let idx = 0;
    while (ordered.length < filtered.length && ordered.length < targetCount) {
      let picked = false;
      for (const k of keys) {
        if (bySub[k][idx] && ordered.length < targetCount) {
          ordered.push(bySub[k][idx]);
          picked = true;
        }
      }
      if (!picked) break;
      idx += 1;
    }
  } else {
    ordered = shuffleInPlace([...filtered], rng);
  }

  const uniquePicked = [];
  const used = new Set();
  for (const q of ordered) {
    if (used.has(q.id)) continue;
    used.add(q.id);
    uniquePicked.push(q);
    if (uniquePicked.length >= targetCount) break;
  }

  return {
    availableCount: filtered.length,
    shortage: filtered.length < targetCount,
    questions: uniquePicked
  };
}
