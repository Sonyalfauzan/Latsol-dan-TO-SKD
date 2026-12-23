import { STORAGE_KEYS } from '../config/constants.js';
import { readStorage, writeStorage, removeStorage } from '../utils/storage.js';

const PARTICIPANT_KEY = 'skd_cpns_2026_participant_id_v3';

export function getParticipantId() {
  let id = readStorage(PARTICIPANT_KEY, null);
  if (!id) {
    id = `PSR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    writeStorage(PARTICIPANT_KEY, id);
  }
  return id;
}

export function getHistory() {
  const items = readStorage(STORAGE_KEYS.HISTORY, []);
  return Array.isArray(items) ? items : [];
}

export function saveHistoryEntry(entry) {
  const history = getHistory();
  const record = {
    participantId: entry.participantId || getParticipantId(),
    sessionId: entry.sessionId || `SES-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    completedAt: entry.completedAt || new Date().toISOString(),
    ...entry
  };
  history.unshift(record);
  // Simpan hingga 250 sesi terakhir tanpa menimpa sesi lama dari paket yang sama
  writeStorage(STORAGE_KEYS.HISTORY, history.slice(0, 250));
  return record;
}

export function getSessionById(sessionId) {
  return getHistory().find((item) => item.sessionId === sessionId) || null;
}

export function clearHistory() {
  removeStorage(STORAGE_KEYS.HISTORY);
}

export function exportHistoryBackup() {
  return JSON.stringify(
    {
      version: '3.1.0',
      exportedAt: new Date().toISOString(),
      participantId: getParticipantId(),
      sessions: getHistory()
    },
    null,
    2
  );
}

export function importHistoryBackup(jsonString) {
  const parsed = JSON.parse(jsonString);
  const incoming = Array.isArray(parsed) ? parsed : parsed?.sessions;
  if (!Array.isArray(incoming)) {
    throw new Error('Format berkas backup tidak valid (daftar sesi tidak ditemukan).');
  }
  const existing = getHistory();
  const byId = new Map(existing.map((s) => [s.sessionId || `${s.completedAt}-${s.packageId}`, s]));
  let added = 0;
  for (const s of incoming) {
    if (!s || typeof s !== 'object' || !s.mode) continue;
    const key = s.sessionId || `${s.completedAt}-${s.packageId}`;
    if (!byId.has(key)) {
      byId.set(key, s);
      added += 1;
    }
  }
  const merged = [...byId.values()].sort(
    (a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime()
  );
  writeStorage(STORAGE_KEYS.HISTORY, merged.slice(0, 250));
  return { total: merged.length, added };
}
