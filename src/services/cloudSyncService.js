import { STORAGE_KEYS } from '../config/constants.js';
import { readStorage, writeStorage } from '../utils/storage.js';
import { getActiveCloudConfig, isCloudConfigured } from '../config/cloudConfig.js';
import { createSupabaseClient, getStoredCloudSession } from './supabaseClient.js';
import { getHistory } from './historyService.js';

const SYNC_QUEUE_KEY = 'skd_cpns_2026_sync_queue_v1';
const SYNC_META_KEY = 'skd_cpns_2026_sync_meta_v1';

let syncState = {
  status: 'local-only', // local-only | offline | idle | syncing | synced | error
  lastSyncedAt: readStorage(SYNC_META_KEY, {})?.lastSyncedAt || null,
  lastError: null,
  pendingCount: 0
};

const listeners = new Set();

function notify() {
  syncState.pendingCount = getSyncQueue().length;
  for (const fn of listeners) {
    try { fn({ ...syncState }); } catch {}
  }
}

export function subscribeSyncStatus(listener) {
  listeners.add(listener);
  listener({ ...syncState, pendingCount: getSyncQueue().length });
  return () => listeners.delete(listener);
}

export function getSyncStatus() {
  return { ...syncState, pendingCount: getSyncQueue().length };
}

export function getSyncQueue() {
  const q = readStorage(SYNC_QUEUE_KEY, []);
  return Array.isArray(q) ? q : [];
}

export function enqueueSessionSync(sessionId) {
  if (!sessionId) return getSyncQueue();
  const queue = getSyncQueue();
  if (!queue.includes(sessionId)) {
    queue.push(sessionId);
    writeStorage(SYNC_QUEUE_KEY, queue.slice(-250));
  }
  notify();
  return queue;
}

export function clearSyncedFromQueue(syncedIds = []) {
  const drop = new Set(syncedIds);
  const next = getSyncQueue().filter((id) => !drop.has(id));
  writeStorage(SYNC_QUEUE_KEY, next);
  notify();
  return next;
}

// Detail laporan ikut disimpan di kolom jsonb score_summary (tanpa ubah skema)
const DETAIL_KEYS = ['scores', 'maxTotal', 'totalQuestions', 'totalCorrect', 'totalWrong', 'totalBlank', 'accuracyPercent', 'topicStats', 'breakdown', 'passingGrade', 'totalDurationSec', 'questionTimes', 'subtest', 'materi'];
const pickDetail = (src = {}) => Object.fromEntries(DETAIL_KEYS.filter((k) => src[k] !== undefined).map((k) => [k, src[k]]));

export function toRemoteSessionRow(entry, userId) {
  const sessionId = entry.sessionId || `SES-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    session_id: sessionId,
    user_id: userId,
    participant_id: entry.participantId || null,
    package_id: entry.packageId || null,
    mode: entry.mode || 'latihan',
    practice_mode: entry.practiceMode || null,
    category: entry.category || 'umum',
    title: entry.title || entry.packageId || '',
    file: entry.file || null,
    answer_file: entry.answerFile || null,
    answers: entry.answers || {},
    score_summary: {
      detail: pickDetail(entry),
      total: entry.total ?? entry.score ?? null,
      twk: entry.twk ?? null,
      tiu: entry.tiu ?? null,
      tkp: entry.tkp ?? null,
      passed: entry.passed ?? null,
      durationSeconds: entry.durationSeconds ?? null,
      timeUsedSeconds: entry.timeUsedSeconds ?? null
    },
    analysis: entry.analysis || null,
    started_at: entry.startedAt || null,
    completed_at: entry.completedAt || new Date().toISOString(),
    updated_at: entry.updatedAt || entry.completedAt || new Date().toISOString()
  };
}

export function fromRemoteSessionRow(row) {
  const summary = row.score_summary || {};
  return {
    ...pickDetail(summary.detail),
    sessionId: row.session_id,
    participantId: row.participant_id || row.user_id,
    packageId: row.package_id || undefined,
    mode: row.mode || 'latihan',
    practiceMode: row.practice_mode || undefined,
    category: row.category || 'umum',
    title: row.title || row.package_id || '',
    file: row.file || undefined,
    answerFile: row.answer_file || undefined,
    answers: row.answers || {},
    total: summary.total ?? undefined,
    twk: summary.twk ?? undefined,
    tiu: summary.tiu ?? undefined,
    tkp: summary.tkp ?? undefined,
    passed: summary.passed ?? undefined,
    durationSeconds: summary.durationSeconds ?? undefined,
    timeUsedSeconds: summary.timeUsedSeconds ?? undefined,
    analysis: row.analysis || undefined,
    startedAt: row.started_at || undefined,
    completedAt: row.completed_at,
    updatedAt: row.updated_at || row.completed_at
  };
}

/**
 * Menggabungkan riwayat lokal & cloud tanpa pernah menghapus percobaan lama.
 * Konflik session_id yang sama diselesaikan dengan updatedAt/completedAt terbaru.
 */
export function mergeSessionLists(localSessions = [], remoteSessions = []) {
  const map = new Map();
  let addedFromRemote = 0;

  for (const s of localSessions) {
    if (!s || typeof s !== 'object') continue;
    const key = s.sessionId || `${s.completedAt}-${s.packageId}`;
    map.set(key, s);
  }

  for (const r of remoteSessions) {
    if (!r || typeof r !== 'object') continue;
    const key = r.sessionId || `${r.completedAt}-${r.packageId}`;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, r);
      addedFromRemote += 1;
    } else {
      const tLocal = new Date(existing.updatedAt || existing.completedAt || 0).getTime();
      const tRemote = new Date(r.updatedAt || r.completedAt || 0).getTime();
      if (tRemote > tLocal) {
        map.set(key, r);
      }
    }
  }

  const merged = [...map.values()].sort(
    (a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime()
  );

  return { merged, addedFromRemote };
}

function setStatus(status, extra = {}) {
  syncState = { ...syncState, status, ...extra };
  notify();
}

function isBrowserOnline() {
  return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
}

export async function syncAllNow({
  client = null,
  profile = null,
  activeExam = undefined,
  theme = null,
  uploadAllLocal = false
} = {}) {
  const cfg = getActiveCloudConfig();
  const session = getStoredCloudSession();
  if (!isCloudConfigured(cfg) || !session) {
    setStatus('local-only', { lastError: null });
    return { ok: false, reason: 'not-configured-or-logged-out' };
  }
  if (!isBrowserOnline()) {
    setStatus('offline', { lastError: null });
    return { ok: false, reason: 'offline' };
  }

  const sb = client || createSupabaseClient({ config: cfg });
  setStatus('syncing', { lastError: null });

  try {
    const valid = await sb.getValidSession();
    if (!valid) {
      setStatus('local-only', { lastError: 'Sesi cloud berakhir, silakan masuk kembali.' });
      return { ok: false, reason: 'session-expired' };
    }
    const userId = valid.user.id;

    // 1. Sinkron profil peserta
    if (profile && profile.name) {
      await sb.upsertRows(
        'profiles',
        {
          id: userId,
          display_name: profile.name,
          target_agency: profile.targetAgency || '',
          category: profile.category || 'umum',
          weekly_goal: Math.max(1, Math.min(30, Number(profile.weeklyGoal) || 5))
        },
        { onConflict: 'id' }
      );
    }

    // 2. Unggah sesi lokal yang ada di antrean (atau seluruh riwayat lokal saat migrasi awal)
    const localHistory = getHistory();
    const queue = new Set(getSyncQueue());
    const toUpload = uploadAllLocal
      ? localHistory
      : localHistory.filter((item) => queue.has(item.sessionId));

    if (toUpload.length > 0) {
      const rows = toUpload.map((item) => toRemoteSessionRow(item, userId));
      await sb.upsertRows('practice_sessions', rows, { onConflict: 'session_id' });
      clearSyncedFromQueue(rows.map((r) => r.session_id));
    }

    // 3. Unduh riwayat cloud dan gabungkan tanpa menimpa percobaan lama
    const remoteRows = await sb.selectRows(
      'practice_sessions',
      `user_id=eq.${encodeURIComponent(userId)}&order=completed_at.desc&limit=250`
    );
    const remoteSessions = Array.isArray(remoteRows) ? remoteRows.map(fromRemoteSessionRow) : [];
    const { merged, addedFromRemote } = mergeSessionLists(localHistory, remoteSessions);
    writeStorage(STORAGE_KEYS.HISTORY, merged.slice(0, 250));

    // 4. Sinkron snapshot sesi ujian aktif (opsional)
    if (activeExam !== undefined) {
      await sb.upsertRows(
        'active_exams',
        { user_id: userId, state: activeExam || null },
        { onConflict: 'user_id' }
      );
    }

    // 5. Sinkron preferensi tema
    if (theme) {
      await sb.upsertRows(
        'user_preferences',
        { user_id: userId, theme },
        { onConflict: 'user_id' }
      );
    }

    const nowIso = new Date().toISOString();
    writeStorage(SYNC_META_KEY, { lastSyncedAt: nowIso, userId });
    setStatus('synced', { lastSyncedAt: nowIso, lastError: null });
    return {
      ok: true,
      uploaded: toUpload.length,
      downloaded: remoteSessions.length,
      addedFromRemote,
      total: merged.length
    };
  } catch (err) {
    setStatus('error', { lastError: err.message || 'Gagal sinkronisasi cloud.' });
    return { ok: false, reason: 'error', error: err.message };
  }
}

export async function pullRemoteProfile({ client = null } = {}) {
  const cfg = getActiveCloudConfig();
  const session = getStoredCloudSession();
  if (!isCloudConfigured(cfg) || !session) return null;
  const sb = client || createSupabaseClient({ config: cfg });
  const valid = await sb.getValidSession();
  if (!valid) return null;
  const rows = await sb.selectRows('profiles', `id=eq.${encodeURIComponent(valid.user.id)}&limit=1`);
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const r = rows[0];
  return {
    id: r.id,
    email: valid.user.email || '',
    name: r.display_name || valid.user.user_metadata?.display_name || valid.user.email?.split('@')[0] || 'Peserta',
    targetAgency: r.target_agency || '',
    category: r.category || 'umum',
    weeklyGoal: r.weekly_goal || 5,
    isCloud: true
  };
}
