import { getHistory } from './historyService.js';

/**
 * Mengambil seluruh percobaan selesai untuk satu paket berdasarkan packageId
 * (diurutkan kronologis terbaru -> terlama).
 */
export function getAttemptsForPackage(packageId, history = getHistory()) {
  if (!packageId) return [];
  return history
    .filter((item) => item && item.packageId === packageId)
    .sort((a, b) => new Date(b.completedAt || b.at || 0).getTime() - new Date(a.completedAt || a.at || 0).getTime());
}

/**
 * Menghitung status pengerjaan sebuah paket:
 * - 'in_progress' : sedang berlangsung (ada sesi aktif yang belum selesai)
 * - 'retaken'     : sudah diselesaikan > 1 kali
 * - 'completed'   : sudah diselesaikan 1 kali
 * - 'not_started' : belum pernah dikerjakan
 */
export function getPackageStatus(packageId, { activeSession = null, history = getHistory() } = {}) {
  const attempts = getAttemptsForPackage(packageId, history);
  const isActive = Boolean(activeSession && activeSession.packageId === packageId);
  const count = attempts.length;

  let code = 'not_started';
  let label = 'Belum Dikerjakan';
  let badgeClass = 'status-not-started';
  let icon = '○';

  if (isActive) {
    code = 'in_progress';
    label = 'Sedang Dikerjakan';
    badgeClass = 'status-in-progress';
    icon = '●';
  } else if (count > 1) {
    code = 'retaken';
    label = 'Dikerjakan Ulang';
    badgeClass = 'status-retaken';
    icon = '↻';
  } else if (count === 1) {
    code = 'completed';
    label = 'Sudah Dikerjakan';
    badgeClass = 'status-completed';
    icon = '✓';
  }

  const latest = attempts[0] || null;
  const scores = attempts.map((a) => Number(a.scores?.total ?? a.total ?? 0));
  const bestScore = scores.length ? Math.max(...scores) : null;
  const lastScore = scores.length ? scores[0] : null;
  const avgScore = scores.length ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : null;

  return {
    packageId,
    code,
    label,
    badgeClass,
    icon,
    attemptCount: count,
    isActive,
    latest,
    bestScore,
    lastScore,
    avgScore,
    lastDate: latest ? latest.completedAt || latest.at || null : null,
    attempts
  };
}

/**
 * Menghitung ringkasan jumlah paket unik per kategori status.
 * Percobaan ulang pada paket yang sama tidak dihitung sebagai paket berbeda.
 */
export function summarizePackageStatuses(packageIds, { activeSession = null, history = getHistory() } = {}) {
  const counts = {
    totalPackages: packageIds.length,
    notStarted: 0,
    inProgress: 0,
    completedOnce: 0,
    completedAny: 0,
    retaken: 0,
    totalAttempts: 0
  };
  const map = {};

  for (const pkgId of packageIds) {
    const st = getPackageStatus(pkgId, { activeSession, history });
    map[pkgId] = st;
    counts.totalAttempts += st.attemptCount;
    if (st.isActive) counts.inProgress += 1;
    if (st.attemptCount === 0 && !st.isActive) counts.notStarted += 1;
    if (st.attemptCount >= 1) counts.completedAny += 1;
    if (st.attemptCount === 1 && !st.isActive) counts.completedOnce += 1;
    if (st.attemptCount > 1) counts.retaken += 1;
  }

  return { counts, byPackage: map };
}

/**
 * Membandingkan percobaan terbaru dengan percobaan sebelumnya pada paket yang sama.
 */
export function comparePackageAttempts(currentAttempt, previousAttempt, questions = []) {
  if (!currentAttempt || !previousAttempt) return null;

  const currScore = Number(currentAttempt.scores?.total ?? currentAttempt.total ?? 0);
  const prevScore = Number(previousAttempt.scores?.total ?? previousAttempt.total ?? 0);
  const scoreDelta = currScore - prevScore;

  const currCorrect = Number(currentAttempt.correct ?? 0);
  const prevCorrect = Number(previousAttempt.correct ?? 0);
  const correctDelta = currCorrect - prevCorrect;

  const currDur = Number(currentAttempt.durationSeconds ?? currentAttempt.durSec ?? 0);
  const prevDur = Number(previousAttempt.durationSeconds ?? previousAttempt.durSec ?? 0);
  const durationDelta = currDur - prevDur;

  const totalQ = questions.length || Number(currentAttempt.totalQuestions ?? currentAttempt.totalQ ?? 1);
  const currAcc = Math.round((currCorrect / totalQ) * 100);
  const prevAcc = Math.round((prevCorrect / totalQ) * 100);

  const improved = [];
  const stillWrong = [];
  const regressed = [];

  if (questions.length && currentAttempt.answers && previousAttempt.answers) {
    questions.forEach((q, idx) => {
      const num = idx + 1;
      const isTkp = q.subtest === 'TKP' || q.sub === 'TKP';
      const bestIdx = q.answerIndex ?? q.ai ?? q.bestIndex ?? q.bi;
      const prevCh = previousAttempt.answers[q.id];
      const currCh = currentAttempt.answers[q.id];
      const prevOk = isTkp ? Number(q.weights?.[prevCh] ?? q.sc?.[prevCh] ?? 0) === 5 : prevCh === bestIdx;
      const currOk = isTkp ? Number(q.weights?.[currCh] ?? q.sc?.[currCh] ?? 0) === 5 : currCh === bestIdx;

      if (!prevOk && currOk) improved.push({ number: num, id: q.id, materi: q.materi || q.m || '' });
      else if (!prevOk && !currOk) stillWrong.push({ number: num, id: q.id, materi: q.materi || q.m || '' });
      else if (prevOk && !currOk) regressed.push({ number: num, id: q.id, materi: q.materi || q.m || '' });
    });
  }

  let trend = 'stabil';
  let conclusion = `Skor relatif stabil (${currScore} vs ${prevScore}).`;
  if (scoreDelta > 0) {
    trend = 'naik';
    conclusion = `Nilai meningkat +${scoreDelta} poin (${prevScore} → ${currScore})${durationDelta < 0 ? ' dan waktu pengerjaan lebih efisien' : ''}.`;
  } else if (scoreDelta < 0) {
    trend = 'turun';
    conclusion = `Nilai turun ${scoreDelta} poin (${prevScore} → ${currScore}). Fokus evaluasi ulang pada soal yang menurun atau masih salah.`;
  }

  return {
    currScore,
    prevScore,
    scoreDelta,
    currCorrect,
    prevCorrect,
    correctDelta,
    currAcc,
    prevAcc,
    accDelta: currAcc - prevAcc,
    currDur,
    prevDur,
    durationDelta,
    improved,
    stillWrong,
    regressed,
    trend,
    conclusion
  };
}

/**
 * Mencari paket dengan peningkatan nilai terbesar dari riwayat percobaan ulang.
 */
export function findMostImprovedPackage(history = getHistory()) {
  const byPkg = new Map();
  for (const h of history) {
    if (!h?.packageId) continue;
    if (!byPkg.has(h.packageId)) byPkg.set(h.packageId, []);
    byPkg.get(h.packageId).push(h);
  }

  let best = null;
  for (const [pkgId, list] of byPkg.entries()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort(
      (a, b) => new Date(a.completedAt || a.at || 0).getTime() - new Date(b.completedAt || b.at || 0).getTime()
    );
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const delta = Number(last.scores?.total ?? last.total ?? 0) - Number(first.scores?.total ?? first.total ?? 0);
    if (!best || delta > best.delta) {
      best = {
        packageId: pkgId,
        title: last.title || pkgId,
        mode: last.mode,
        firstScore: Number(first.scores?.total ?? first.total ?? 0),
        lastScore: Number(last.scores?.total ?? last.total ?? 0),
        delta,
        attempts: list.length
      };
    }
  }
  return best;
}
