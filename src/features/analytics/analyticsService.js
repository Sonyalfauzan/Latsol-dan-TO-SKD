import { REGULATION } from '../../config/regulation.js';

export const ALL_MATERIALS = {
  TWK: [
    'Nasionalisme',
    'Integritas',
    'Bela Negara',
    'Empat Konsensus Kebangsaan',
    'Bahasa Indonesia'
  ],
  TIU: [
    'Silogisme',
    'Penalaran Induktif',
    'Penalaran Analitis',
    'Analitis Kombinasi dan Kehematan Tabel',
    'Berhitung',
    'Estimasi Hasil Operasi Hitung',
    'Deret Angka',
    'Deret Tabel',
    'Perbandingan Kuantitatif',
    'Perbandingan Operasi',
    'Soal Cerita',
    'Kecukupan Data — Aritmatika Sosial',
    'Kecukupan Data — Jarak, Kecepatan, dan Waktu',
    'Kecukupan Data — Perbandingan',
    'Figural Serial',
    'Figural Analogi',
    'Penalaran Matriks'
  ],
  TKP: [
    'Pelayanan Publik',
    'Jejaring Kerja',
    'Sosial Budaya',
    'Adaptasi terhadap Perkembangan TIK',
    'Profesionalisme',
    'Antiradikalisme'
  ]
};

export function normalizeMateriName(subtest, rawName) {
  const s = String(rawName || '').trim().replace(/^Kemampuan (Numerik|Verbal) — /, '');
  if (!s) return subtest || 'Umum';
  const low = s.toLowerCase();
  if (/^memper(kuat|lemah) argumen$/.test(low)) return 'Penalaran Analitis';
  if (/\btik\b/.test(low)) return 'Adaptasi terhadap Perkembangan TIK';
  if (low.includes('konsensus') || low.includes('pilar')) return 'Empat Konsensus Kebangsaan';
  return s;
}

export function categorizeMastery(pct, sampleCount = 0) {
  if (!sampleCount) return { label: 'Belum Dikerjakan', key: 'none', confidence: 'Belum ada data' };
  const confidence = sampleCount >= 10 ? 'Data memadai' : `Data terbatas (${sampleCount} soal)`;
  if (pct >= 85) return { label: 'Sangat Baik', key: 'excellent', confidence };
  if (pct >= 70) return { label: 'Baik', key: 'good', confidence };
  if (pct >= 55) return { label: 'Cukup', key: 'fair', confidence };
  if (pct >= 40) return { label: 'Perlu Ditingkatkan', key: 'weak', confidence };
  return { label: 'Lemah', key: 'critical', confidence };
}

export function classifyErrorSuspect(detail, avgTimeSec = 0, qTimeSec = 0) {
  if (detail.chosenIndex === null) {
    return { category: 'Tidak Dijawab', reason: 'Soal dilewati atau waktu habis sebelum menjawab.' };
  }
  const sub = detail.question?.subtest;
  const materi = String(detail.question?.materi || '').toLowerCase();
  if (avgTimeSec > 0 && qTimeSec > 0 && qTimeSec <= Math.max(8, avgTimeSec * 0.45)) {
    return {
      category: 'Kurang Teliti / Terlalu Cepat (dugaan)',
      reason: `Waktu pengerjaan (${qTimeSec} dtk) jauh di bawah rata-rata (${avgTimeSec} dtk). Perlu diverifikasi apakah ada kata kunci yang terlewat.`
    };
  }
  if (sub === 'TIU') {
    if (materi.includes('berhitung') || materi.includes('deret') || materi.includes('cerita') || materi.includes('perbandingan')) {
      return {
        category: 'Kesalahan Perhitungan (dugaan)',
        reason: 'Termasuk materi numerik; perlu diverifikasi langkah hitung, satuan, atau pola operasi.'
      };
    }
    return {
      category: 'Kesalahan Penalaran (dugaan)',
      reason: 'Termasuk materi logika/figural; perlu diverifikasi pola premis atau aturan visual.'
    };
  }
  if (sub === 'TKP') {
    return {
      category: 'Kesalahan Memilih Strategi (dugaan)',
      reason: `Jawaban menghasilkan bobot ${detail.earned}/5; perlu membandingkan prioritas sikap ASN pada opsi tertinggi.`
    };
  }
  if (materi.includes('bahasa indonesia')) {
    return {
      category: 'Kesalahan Membaca Soal (dugaan)',
      reason: 'Materi bacaan/PUEBI sensitif terhadap detail kalimat dan diksi.'
    };
  }
  return {
    category: 'Kesalahan Memahami Konsep (dugaan)',
    reason: 'Perlu diverifikasi pemahaman dasar regulasi, nilai kebangsaan, atau definisi materi.'
  };
}

export function evaluateTimeAnalysis(details = [], questionTimes = {}, totalDurationSec = 0) {
  const timed = details.map((d, idx) => ({
    index: idx + 1,
    id: d.question.id,
    materi: d.question.materi || d.question.subtest,
    subtest: d.question.subtest,
    sec: Number(questionTimes?.[d.question.id] || 0),
    isCorrect: d.isCorrect,
    isBlank: d.chosenIndex === null
  }));

  const measured = timed.filter((t) => t.sec > 0);
  const effectiveTotal = totalDurationSec > 0 ? totalDurationSec : measured.reduce((a, b) => a + b.sec, 0);
  const avgSec = details.length ? Math.round(effectiveTotal / details.length) : 0;

  const sortedByTime = [...measured].sort((a, b) => a.sec - b.sec);
  const fastest = sortedByTime[0] || null;
  const slowest = sortedByTime[sortedByTime.length - 1] || null;

  const subtestAvg = {};
  for (const sub of ['TWK', 'TIU', 'TKP']) {
    const arr = measured.filter((t) => t.subtest === sub);
    subtestAvg[sub] = arr.length ? Math.round(arr.reduce((s, x) => s + x.sec, 0) / arr.length) : 0;
  }

  const matTotals = {};
  for (const t of measured) {
    if (!matTotals[t.materi]) matTotals[t.materi] = { materi: t.materi, totalSec: 0, count: 0 };
    matTotals[t.materi].totalSec += t.sec;
    matTotals[t.materi].count += 1;
  }
  const slowestMateri = Object.values(matTotals)
    .map((m) => ({ ...m, avgSec: Math.round(m.totalSec / m.count) }))
    .sort((a, b) => b.totalSec - a.totalSec)[0] || null;

  const fastWrong = measured.filter((t) => !t.isCorrect && !t.isBlank && t.sec <= Math.max(8, avgSec * 0.5));
  const slowWrong = measured.filter((t) => !t.isCorrect && !t.isBlank && avgSec > 0 && t.sec >= avgSec * 1.6);

  return {
    totalDurationSec: effectiveTotal,
    avgSec,
    hasPerQuestionTiming: measured.length > 0,
    fastest,
    slowest,
    subtestAvg,
    slowestMateri,
    fastWrong,
    slowWrong
  };
}

export function buildRecommendations(result) {
  const recommendations = [];
  const topicRows = [...(result.topicStats || [])].map((t) => ({
    ...t,
    pct: t.maxScore ? Math.round((t.score / t.maxScore) * 100) : 0
  }));
  topicRows.sort((a, b) => a.pct - b.pct);

  for (const row of topicRows.slice(0, 5)) {
    if (row.pct >= 80) continue;
    let priority = 'Prioritas Tinggi';
    if (row.pct >= 60) priority = 'Perlu Penguatan';
    recommendations.push({
      subtest: row.subtest,
      materi: row.materi,
      scorePct: row.pct,
      priority,
      advice: `Fokuskan latihan pada materi ${row.materi} (${row.subtest}) untuk menaikkan capaian dari ${row.pct}% ke minimal 80%.`
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      subtest: 'UMUM',
      materi: 'Konsistensi & Kecepatan',
      scorePct: result.accuracyPercent,
      priority: 'Pertahankan',
      advice: 'Capaian sudah solid di semua materi. Pertahankan ritme pengerjaan dengan simulasi tryout berikutnya.'
    });
  }
  return recommendations;
}

export function generateStudyPlan5Days(topicRows = []) {
  const weak = [...topicRows].sort((a, b) => a.pct - b.pct);
  const pick = (i, fallback) => (weak[i] ? `${weak[i].subtest} — ${weak[i].materi} (capaian ${weak[i].pct}%)` : fallback);
  return [
    { day: 'Hari 1', focus: pick(0, 'Evaluasi materi terlemah'), action: 'Kerjakan 2 paket latihan bertahap (Mode Belajar) dan catat konsep dasar yang keliru.' },
    { day: 'Hari 2', focus: pick(1, 'Penguatan subtes prioritas kedua'), action: 'Ulangi soal yang sebelumnya salah dan kerjakan 1–2 paket Mode Evaluasi.' },
    { day: 'Hari 3', focus: pick(2, 'Optimalisasi TKP / ketepatan waktu'), action: 'Pelajari perbandingan alasan setiap opsi jawaban pada materi dengan bobot belum optimal.' },
    { day: 'Hari 4', focus: 'Latihan campuran materi prioritas', action: 'Gabungkan 3 materi terlemah dalam latihan tanpa melihat kunci untuk menguji daya ingat.' },
    { day: 'Hari 5', focus: 'Simulasi Tryout CAT baru', action: 'Kerjakan 1 paket tryout penuh dengan timer resmi untuk mengevaluasi peningkatan skor.' }
  ];
}

export function buildSessionAnalysis(result, questionTimes = {}, totalDurationSec = 0) {
  const topicRows = (result.topicStats || [])
    .map((t) => ({
      ...t,
      pct: t.maxScore ? Math.round((t.score / t.maxScore) * 100) : 0
    }))
    .sort((a, b) => b.pct - a.pct);

  const strongest = topicRows.filter((t) => t.pct >= 70).slice(0, 3);
  const weakest = [...topicRows].sort((a, b) => a.pct - b.pct).filter((t) => t.pct < 80).slice(0, 3);

  const tkpDist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0, 0: 0 };
  let tkpCount = 0;
  for (const d of result.details || []) {
    if (d.question?.subtest === 'TKP') {
      tkpCount += 1;
      const pts = d.chosenIndex === null ? 0 : d.earned;
      if (pts in tkpDist) tkpDist[pts] += 1;
    }
  }

  const timeAnalysis = evaluateTimeAnalysis(result.details || [], questionTimes, totalDurationSec);

  const errorBuckets = {};
  for (const d of result.details || []) {
    if (d.isCorrect) continue;
    const suspect = classifyErrorSuspect(d, timeAnalysis.avgSec, Number(questionTimes?.[d.question.id] || 0));
    errorBuckets[suspect.category] = (errorBuckets[suspect.category] || 0) + 1;
  }

  const gapLines = [];
  const pg = result.passingGrade;
  if (pg && pg.thresholds) {
    const th = pg.thresholds;
    for (const sub of ['TWK', 'TIU', 'TKP']) {
      if (th[sub] !== null && th[sub] !== undefined) {
        const diff = (result.scores?.[sub] || 0) - th[sub];
        gapLines.push({
          label: sub,
          score: result.scores?.[sub] || 0,
          target: th[sub],
          diff,
          ok: diff >= 0,
          needed: diff < 0 ? Math.abs(diff) : 0
        });
      }
    }
    if (th.TOTAL !== null && th.TOTAL !== undefined) {
      const diff = (result.scores?.total || 0) - th.TOTAL;
      gapLines.push({
        label: 'Kumulatif',
        score: result.scores?.total || 0,
        target: th.TOTAL,
        diff,
        ok: diff >= 0,
        needed: diff < 0 ? Math.abs(diff) : 0
      });
    }
  }

  const subtestBars = ['TWK', 'TIU', 'TKP']
    .map((sub) => {
      const b = result.breakdown?.[sub];
      if (!b || !b.total) return null;
      const pct = b.maxScore ? Math.round((b.score / b.maxScore) * 100) : 0;
      const cat = categorizeMastery(pct, b.total);
      return { subtest: sub, score: b.score, maxScore: b.maxScore, pct, level: cat.label, correct: b.correct, wrong: b.wrong, blank: b.blank };
    })
    .filter(Boolean);

  return {
    subtestBars,
    topicRows,
    strongest,
    weakest,
    tkpCount,
    tkpDist,
    gapLines,
    timeAnalysis,
    errorBuckets,
    studyPlan: generateStudyPlan5Days(topicRows),
    summaryText:
      result.accuracyPercent >= 80
        ? 'Penguasaan materi sudah kuat dan konsisten. Pertahankan akurasi sembari melatih kecepatan waktu.'
        : result.accuracyPercent >= 60
        ? 'Fondasi sudah cukup baik, namun beberapa materi masih perlu pendalaman agar skor stabil di atas ambang batas.'
        : 'Perlu penguatan konsep dasar secara terarah pada materi prioritas sebelum kembali mencoba simulasi penuh.'
  };
}

export function computeTryoutTrend(history = [], range = 'all') {
  const tryouts = history
    .filter((s) => s.mode === 'tryout')
    .slice()
    .sort((a, b) => new Date(a.completedAt || 0).getTime() - new Date(b.completedAt || 0).getTime());

  const limit = range === '7' ? 7 : range === '15' ? 15 : range === '30' ? 30 : tryouts.length;
  const sliced = tryouts.slice(-limit);
  return sliced.map((s, idx) => ({
    index: idx + 1,
    sessionId: s.sessionId,
    label: s.packageId || `TO ${idx + 1}`,
    title: s.title || s.packageId,
    date: s.completedAt,
    TWK: s.scores?.TWK || 0,
    TIU: s.scores?.TIU || 0,
    TKP: s.scores?.TKP || 0,
    total: s.total || 0,
    passed: Boolean(s.passed)
  }));
}

export function computeDashboardMetrics(history = []) {
  const tryouts = history.filter((s) => s.mode === 'tryout');
  const practices = history.filter((s) => s.mode === 'latihan');

  const totalQuestions = history.reduce((sum, s) => sum + Number(s.totalQuestions || (s.totalCorrect || 0) + (s.totalWrong || 0) + (s.totalBlank || 0)), 0);
  const totalCorrect = history.reduce((sum, s) => sum + Number(s.totalCorrect || 0), 0);
  const totalWrong = history.reduce((sum, s) => sum + Number(s.totalWrong || 0), 0);
  const totalBlank = history.reduce((sum, s) => sum + Number(s.totalBlank || 0), 0);

  const avgTryout = tryouts.length ? Math.round(tryouts.reduce((sum, s) => sum + Number(s.total || 0), 0) / tryouts.length) : 0;
  const bestTryout = tryouts.length ? Math.max(...tryouts.map((s) => Number(s.total || 0))) : 0;
  const latestTryout = tryouts.length ? Number(tryouts[0].total || 0) : 0;

  // Agregasi penguasaan per materi (urutan kronologis untuk menghitung tren naik/turun)
  const chronological = [...history].sort((a, b) => new Date(a.completedAt || 0).getTime() - new Date(b.completedAt || 0).getTime());
  const matAgg = {};
  for (const [sub, names] of Object.entries(ALL_MATERIALS)) {
    for (const name of names) {
      matAgg[`${sub}::${name}`] = { subtest: sub, materi: name, score: 0, maxScore: 0, count: 0, series: [] };
    }
  }

  for (const s of chronological) {
    for (const t of s.topicStats || []) {
      const normName = normalizeMateriName(t.subtest, t.materi);
      const key = `${t.subtest}::${normName}`;
      if (!matAgg[key]) matAgg[key] = { subtest: t.subtest, materi: normName, score: 0, maxScore: 0, count: 0, series: [] };
      const m = matAgg[key];
      m.score += Number(t.score || 0);
      m.maxScore += Number(t.maxScore || 0);
      m.count += Number(t.total || 0);
      if (t.maxScore > 0) m.series.push(Math.round((t.score / t.maxScore) * 100));
    }
  }

  const masteryBySubtest = { TWK: [], TIU: [], TKP: [] };
  const allMastery = [];
  for (const m of Object.values(matAgg)) {
    const pct = m.maxScore > 0 ? Math.round((m.score / m.maxScore) * 100) : 0;
    const cat = categorizeMastery(pct, m.count);
    let trend = 'none';
    if (m.series.length >= 2) {
      const delta = m.series[m.series.length - 1] - m.series[0];
      trend = delta >= 5 ? 'up' : delta <= -5 ? 'down' : 'stable';
    } else if (m.series.length === 1) {
      trend = 'new';
    }
    const row = { ...m, pct, category: cat.label, categoryKey: cat.key, confidence: cat.confidence, trend };
    allMastery.push(row);
    if (masteryBySubtest[m.subtest]) masteryBySubtest[m.subtest].push(row);
  }

  // Cakupan hanya dihitung dari materi latihan resmi; label khusus tryout tidak menambah penyebut.
  const official = allMastery.filter((m) => ALL_MATERIALS[m.subtest]?.includes(m.materi));
  const coveredCount = official.filter((m) => m.count > 0).length;
  const totalMaterialsCount = official.length;
  const completionPct = totalMaterialsCount ? Math.round((coveredCount / totalMaterialsCount) * 100) : 0;

  const worked = allMastery.filter((m) => m.count > 0);
  const highest = [...worked].sort((a, b) => b.pct - a.pct).slice(0, 3);
  const lowest = [...worked].sort((a, b) => a.pct - b.pct).slice(0, 3);
  const improving = worked.filter((m) => m.trend === 'up');
  const declining = worked.filter((m) => m.trend === 'down');
  const untouched = allMastery.filter((m) => m.count === 0);
  const priority = [...worked].filter((m) => m.pct < 70).sort((a, b) => a.pct - b.pct).slice(0, 4);

  const recommendations = [];
  if (history.length === 0) {
    recommendations.push({
      type: 'info',
      text: 'Belum ada data pengerjaan. Mulai dari satu paket latihan atau tryout pertama untuk membangun profil kemampuan dan rekomendasi personal.'
    });
  } else {
    for (const m of priority.slice(0, 2)) {
      recommendations.push({
        type: 'priority',
        text: `Prioritaskan latihan ${m.subtest} — ${m.materi} karena capaian masih ${m.pct}% (${m.count} soal tercatat).`
      });
    }
    for (const m of declining.slice(0, 1)) {
      recommendations.push({
        type: 'warn',
        text: `Materi ${m.materi} (${m.subtest}) menunjukkan tren penurunan; luangkan waktu untuk mengevaluasi ulang kesalahan pada sesi sebelumnya.`
      });
    }
    if (untouched.length > 0) {
      recommendations.push({
        type: 'info',
        text: `Masih ada ${untouched.length} materi yang belum pernah dikerjakan (contoh: ${untouched[0].materi}).`
      });
    }
    for (const m of highest.slice(0, 1)) {
      if (m.pct >= 80) {
        recommendations.push({
          type: 'good',
          text: `Pertahankan performa ${m.subtest} — ${m.materi} yang sudah konsisten di ${m.pct}%.`
        });
      }
    }
  }

  return {
    kpis: {
      practiceSessions: practices.length,
      tryoutSessions: tryouts.length,
      totalQuestions,
      totalCorrect,
      totalWrong,
      totalBlank,
      avgTryout,
      bestTryout,
      latestTryout,
      completionPct,
      coveredCount,
      totalMaterialsCount
    },
    masteryBySubtest,
    allMastery,
    heatmap: { highest, lowest, improving, declining, untouched, priority },
    recommendations,
    recent: history.slice(0, 12)
  };
}

export function evaluateReadiness(history = [], metrics = null) {
  const tryouts = history.filter((s) => s.mode === 'tryout');
  if (tryouts.length === 0) {
    return {
      level: 'Belum Ada Data',
      key: 'none',
      confidence: 'Belum dapat dihitung',
      basis: 'Selesaikan minimal 1 tryout penuh untuk mendapatkan indikator kesiapan akademis.',
      score: 0
    };
  }

  const last5 = tryouts.slice(0, 5);
  const avgLast5 = Math.round(last5.reduce((s, x) => s + Number(x.total || 0), 0) / last5.length);
  const passRate = Math.round((last5.filter((x) => x.passed).length / last5.length) * 100);
  const coverage = metrics?.kpis?.completionPct ?? 0;

  let trendBonus = 0;
  if (tryouts.length >= 2) {
    const newest = tryouts[0].total || 0;
    const prev = tryouts[1].total || 0;
    trendBonus = newest >= prev ? 5 : -5;
  }

  const readinessScore = Math.max(0, Math.min(100, Math.round((avgLast5 / 550) * 55 + passRate * 0.3 + coverage * 0.15 + trendBonus)));
  const confidence = tryouts.length >= 5 ? 'Tinggi (≥ 5 tryout)' : tryouts.length >= 2 ? 'Sedang (2–4 tryout)' : 'Rendah (baru 1 tryout)';

  let level = 'Belum Siap';
  let key = 'low';
  if (readinessScore >= 75 && passRate >= 80) {
    level = 'Siap secara Akademis';
    key = 'ready';
  } else if (readinessScore >= 60) {
    level = 'Mendekati Target';
    key = 'near';
  } else if (readinessScore >= 45) {
    level = 'Perlu Peningkatan';
    key = 'mid';
  }

  return {
    level,
    key,
    score: readinessScore,
    confidence,
    avgLast5,
    passRate,
    coverage,
    basis: `Dihitung dari rata-rata ${last5.length} tryout terakhir (${avgLast5}/550), tingkat lolos PG (${passRate}%), cakupan materi (${coverage}%), dan tren terbaru. Ini indikator kesiapan belajar, bukan kepastian kelulusan seleksi.`
  };
}

export function compareWithPreviousTryouts(currentRecord, history = []) {
  const tryouts = history
    .filter((s) => s.mode === 'tryout')
    .sort((a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime());

  const others = tryouts.filter((s) => s.sessionId !== currentRecord?.sessionId);
  if (others.length === 0) return null;

  const prev = others[0];
  const allScores = tryouts.map((s) => Number(s.total || 0));
  const best = Math.max(...allScores);
  const avg = Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length);

  return {
    previousTitle: prev.title || prev.packageId,
    previousTotal: Number(prev.total || 0),
    deltaTotal: Number(currentRecord.total || 0) - Number(prev.total || 0),
    deltaTWK: Number(currentRecord.scores?.TWK || 0) - Number(prev.scores?.TWK || 0),
    deltaTIU: Number(currentRecord.scores?.TIU || 0) - Number(prev.scores?.TIU || 0),
    deltaTKP: Number(currentRecord.scores?.TKP || 0) - Number(prev.scores?.TKP || 0),
    bestTotal: best,
    avgTotal: avg
  };
}

export function computeLongitudinalInsights(history = []) {
  const tryouts = history
    .filter((s) => s.mode === 'tryout')
    .sort((a, b) => new Date(a.completedAt || 0).getTime() - new Date(b.completedAt || 0).getTime());

  const last5 = tryouts.slice(-5);
  const avgLast5 = last5.length ? Math.round(last5.reduce((s, x) => s + Number(x.total || 0), 0) / last5.length) : 0;
  const highest = tryouts.length ? Math.max(...tryouts.map((x) => Number(x.total || 0))) : 0;
  const lowest = tryouts.length ? Math.min(...tryouts.map((x) => Number(x.total || 0))) : 0;
  const consistentPass = tryouts.length >= 3 ? tryouts.slice(-3).every((x) => x.passed) : false;

  let trendLabel = 'Belum cukup data (minimal 2 tryout)';
  if (tryouts.length >= 2) {
    const diff = (tryouts[tryouts.length - 1].total || 0) - (tryouts[0].total || 0);
    trendLabel = diff > 10 ? `Meningkat (+${diff} poin sejak tryout pertama)` : diff < -10 ? `Menurun (${diff} poin sejak tryout pertama)` : `Stabil (selisih ${diff >= 0 ? '+' : ''}${diff} poin)`;
  }

  let speedTrend = 'Belum cukup data waktu';
  const timed = history.filter((s) => Number(s.totalDurationSec || 0) > 0 && Number(s.totalQuestions || 0) > 0)
    .sort((a, b) => new Date(a.completedAt || 0).getTime() - new Date(b.completedAt || 0).getTime());
  if (timed.length >= 2) {
    const firstPace = Math.round(timed[0].totalDurationSec / timed[0].totalQuestions);
    const lastPace = Math.round(timed[timed.length - 1].totalDurationSec / timed[timed.length - 1].totalQuestions);
    const d = lastPace - firstPace;
    speedTrend = d < 0 ? `Lebih cepat (${firstPace} → ${lastPace} dtk/soal)` : d > 0 ? `Lebih lambat (${firstPace} → ${lastPace} dtk/soal)` : `Tetap (${lastPace} dtk/soal)`;
  }

  const errorCounts = {};
  for (const s of history) {
    for (const [k, v] of Object.entries(s.analysis?.errorBuckets || {})) {
      errorCounts[k] = (errorCounts[k] || 0) + Number(v || 0);
    }
  }
  const topRecurringError = Object.entries(errorCounts).sort((a, b) => b[1] - a[1])[0] || null;

  return {
    totalTryouts: tryouts.length,
    totalPractices: history.filter((s) => s.mode === 'latihan').length,
    trendLabel,
    speedTrend,
    consistentPass,
    avgLast5,
    highest,
    lowest,
    topRecurringError
  };
}

export function summarizeHistory(history = []) {
  const m = computeDashboardMetrics(history);
  return {
    totalAttempts: history.length,
    tryoutCount: m.kpis.tryoutSessions,
    practiceCount: m.kpis.practiceSessions,
    passedCount: history.filter((t) => t.mode === 'tryout' && t.passed).length,
    bestTryoutScore: m.kpis.bestTryout,
    avgTryoutTotal: m.kpis.avgTryout,
    avgTwk: m.kpis.tryoutSessions
      ? Math.round(history.filter((t) => t.mode === 'tryout').reduce((s, x) => s + (x.scores?.TWK || 0), 0) / m.kpis.tryoutSessions)
      : 0,
    avgTiu: m.kpis.tryoutSessions
      ? Math.round(history.filter((t) => t.mode === 'tryout').reduce((s, x) => s + (x.scores?.TIU || 0), 0) / m.kpis.tryoutSessions)
      : 0,
    avgTkp: m.kpis.tryoutSessions
      ? Math.round(history.filter((t) => t.mode === 'tryout').reduce((s, x) => s + (x.scores?.TKP || 0), 0) / m.kpis.tryoutSessions)
      : 0,
    recent: m.recent
  };
}

export function computeGamification(history = [], weeklyGoalSessions = 5) {
  // Tanggal lokal: sesi sebelum pukul 07.00–09.00 WIB/WITA/WIT tidak boleh tercatat "kemarin".
  const toDayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const uniqueDays = new Set(history.filter((s) => s.completedAt).map((s) => toDayKey(new Date(s.completedAt))));

  // Hitung streak harian berturut-turut dari hari ini atau kemarin
  let streakDays = 0;
  const cursor = new Date();
  if (!uniqueDays.has(toDayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (uniqueDays.has(toDayKey(cursor))) {
    streakDays += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Hitung progres sesi 7 hari terakhir
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weeklyCompleted = history.filter((s) => new Date(s.completedAt || 0).getTime() >= sevenDaysAgo).length;
  const weeklyPct = Math.min(100, Math.round((weeklyCompleted / Math.max(1, weeklyGoalSessions)) * 100));

  const tryouts = history.filter((s) => s.mode === 'tryout');
  const totalQuestions = history.reduce((sum, s) => sum + Number(s.totalQuestions || 0), 0);
  const passedCount = tryouts.filter((s) => s.passed).length;
  const coveredMaterials = new Set();
  for (const s of history) {
    for (const t of s.topicStats || []) {
      const name = normalizeMateriName(t.subtest, t.materi);
      if (t.total > 0 && ALL_MATERIALS[t.subtest]?.includes(name)) coveredMaterials.add(`${t.subtest}::${name}`);
    }
  }

  const badges = [
    { id: 'first-step', icon: '🎯', title: 'Langkah Pertama', desc: 'Selesaikan 1 sesi', unlocked: history.length >= 1 },
    { id: 'first-to', icon: '🧭', title: 'Tryout Perdana', desc: 'Selesaikan 1 tryout penuh', unlocked: tryouts.length >= 1 },
    { id: 'q-100', icon: '📘', title: 'Penjelajah 100 Soal', desc: 'Kerjakan 100+ soal', unlocked: totalQuestions >= 100 },
    { id: 'q-500', icon: '🔥', title: 'Pejuang 500 Soal', desc: 'Kerjakan 500+ soal', unlocked: totalQuestions >= 500 },
    { id: 'pass-pg', icon: '🏆', title: 'Lolos Passing Grade', desc: 'Lewati ambang batas tryout', unlocked: passedCount >= 1 },
    { id: 'streak-3', icon: '⚡', title: 'Streak 3 Hari', desc: 'Belajar 3 hari beruntun', unlocked: streakDays >= 3 },
    { id: 'consistent-3', icon: '📈', title: 'Konsisten 3×', desc: '3× lolos PG tryout', unlocked: passedCount >= 3 },
    { id: 'all-21', icon: '🌟', title: 'Penakluk Semua Materi', desc: `Sentuh semua ${Object.values(ALL_MATERIALS).flat().length} materi`, unlocked: coveredMaterials.size >= Object.values(ALL_MATERIALS).flat().length }
  ];

  return {
    streakDays,
    weeklyCompleted,
    weeklyGoalSessions,
    weeklyPct,
    unlockedCount: badges.filter((b) => b.unlocked).length,
    totalBadges: badges.length,
    badges
  };
}
