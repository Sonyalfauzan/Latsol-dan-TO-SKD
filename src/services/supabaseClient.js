import { readStorage, writeStorage, removeStorage } from '../utils/storage.js';
import { getActiveCloudConfig, isCloudConfigured } from '../config/cloudConfig.js';

const SESSION_KEY = 'skd_cpns_2026_supabase_session_v1';

export function getStoredCloudSession() {
  const s = readStorage(SESSION_KEY, null);
  if (!s || !s.access_token || !s.user?.id) return null;
  return s;
}

export function saveCloudSession(session) {
  if (!session || !session.access_token || !session.user?.id) return null;
  const expiresAt = session.expires_at
    ? Number(session.expires_at)
    : Math.floor(Date.now() / 1000) + Number(session.expires_in || 3600);
  const normalized = {
    access_token: session.access_token,
    refresh_token: session.refresh_token || '',
    token_type: session.token_type || 'bearer',
    expires_at: expiresAt,
    user: {
      id: session.user.id,
      email: session.user.email || '',
      user_metadata: session.user.user_metadata || {}
    }
  };
  writeStorage(SESSION_KEY, normalized);
  return normalized;
}

export function clearCloudSession() {
  removeStorage(SESSION_KEY);
}

export function parseAuthHashCallback(hashString = '') {
  const raw = String(hashString || '').replace(/^#/, '');
  if (!raw || !raw.includes('access_token=')) return null;
  const params = new URLSearchParams(raw);
  const accessToken = params.get('access_token');
  if (!accessToken) return null;
  return {
    access_token: accessToken,
    refresh_token: params.get('refresh_token') || '',
    token_type: params.get('token_type') || 'bearer',
    expires_in: Number(params.get('expires_in') || 3600),
    type: params.get('type') || ''
  };
}

function getConfigOrThrow(configOverride) {
  const cfg = configOverride || getActiveCloudConfig();
  if (!isCloudConfigured(cfg)) {
    throw new Error('Konfigurasi Supabase belum diatur. Isi SUPABASE_URL dan SUPABASE_ANON_KEY terlebih dahulu.');
  }
  return cfg;
}

async function parseErrorMessage(res) {
  try {
    const data = await res.json();
    return data.msg || data.message || data.error_description || data.error || `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

export function createSupabaseClient({ config = null, fetchImpl = globalThis.fetch } = {}) {
  function requireFetch() {
    if (typeof fetchImpl !== 'function') {
      throw new Error('Fetch API tidak tersedia pada lingkungan ini.');
    }
    return fetchImpl;
  }

  function authHeaders(accessToken = null) {
    const cfg = getConfigOrThrow(config);
    const headers = {
      apikey: cfg.supabaseAnonKey,
      'Content-Type': 'application/json'
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    return headers;
  }

  async function fetchUser(accessToken) {
    const cfg = getConfigOrThrow(config);
    const res = await requireFetch()(`${cfg.supabaseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: authHeaders(accessToken)
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res));
    return res.json();
  }

  async function signUp({ email, password, metadata = {}, emailRedirectTo = '' }) {
    const cfg = getConfigOrThrow(config);
    const payload = {
      email: String(email || '').trim().toLowerCase(),
      password: String(password || ''),
      data: metadata
    };
    const qs = emailRedirectTo ? `?redirect_to=${encodeURIComponent(emailRedirectTo)}` : '';
    const res = await requireFetch()(`${cfg.supabaseUrl}/auth/v1/signup${qs}`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res));
    const data = await res.json();
    if (data.access_token && data.user) {
      return { session: saveCloudSession(data), needsEmailVerification: false };
    }
    return { session: null, user: data.user || data, needsEmailVerification: true };
  }

  async function signInWithPassword({ email, password }) {
    const cfg = getConfigOrThrow(config);
    const res = await requireFetch()(`${cfg.supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        email: String(email || '').trim().toLowerCase(),
        password: String(password || '')
      })
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res));
    const data = await res.json();
    return saveCloudSession(data);
  }

  async function signInWithMagicLink({ email, emailRedirectTo = '' }) {
    const cfg = getConfigOrThrow(config);
    const qs = emailRedirectTo ? `?redirect_to=${encodeURIComponent(emailRedirectTo)}` : '';
    const res = await requireFetch()(`${cfg.supabaseUrl}/auth/v1/otp${qs}`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        email: String(email || '').trim().toLowerCase(),
        create_user: true
      })
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res));
    return { sent: true };
  }

  async function refreshSession(current = getStoredCloudSession()) {
    if (!current?.refresh_token) return null;
    const cfg = getConfigOrThrow(config);
    const res = await requireFetch()(`${cfg.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ refresh_token: current.refresh_token })
    });
    if (!res.ok) {
      clearCloudSession();
      return null;
    }
    const data = await res.json();
    return saveCloudSession(data);
  }

  async function getValidSession() {
    const current = getStoredCloudSession();
    if (!current) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (current.expires_at && current.expires_at - nowSec < 60) {
      return refreshSession(current);
    }
    return current;
  }

  async function handleHashCallback(hashString = typeof window !== 'undefined' ? window.location.hash : '') {
    const parsed = parseAuthHashCallback(hashString);
    if (!parsed) return null;
    const user = await fetchUser(parsed.access_token);
    return saveCloudSession({ ...parsed, user });
  }

  async function signOut() {
    const current = getStoredCloudSession();
    if (current?.access_token && isCloudConfigured(config || getActiveCloudConfig())) {
      const cfg = getConfigOrThrow(config);
      try {
        await requireFetch()(`${cfg.supabaseUrl}/auth/v1/logout`, {
          method: 'POST',
          headers: authHeaders(current.access_token)
        });
      } catch {
        // Tetap bersihkan sesi lokal walau logout server gagal/offline
      }
    }
    clearCloudSession();
  }

  async function selectRows(table, query = '') {
    const cfg = getConfigOrThrow(config);
    const session = await getValidSession();
    if (!session) throw new Error('Sesi cloud tidak aktif.');
    const suffix = query ? `?${query}` : '';
    const res = await requireFetch()(`${cfg.supabaseUrl}/rest/v1/${table}${suffix}`, {
      method: 'GET',
      headers: authHeaders(session.access_token)
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res));
    return res.json();
  }

  async function upsertRows(table, rows, { onConflict = '' } = {}) {
    const cfg = getConfigOrThrow(config);
    const session = await getValidSession();
    if (!session) throw new Error('Sesi cloud tidak aktif.');
    const payload = Array.isArray(rows) ? rows : [rows];
    if (payload.length === 0) return [];
    const qs = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : '';
    const res = await requireFetch()(`${cfg.supabaseUrl}/rest/v1/${table}${qs}`, {
      method: 'POST',
      headers: {
        ...authHeaders(session.access_token),
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res));
    return true;
  }

  async function deleteRows(table, filterQuery) {
    const cfg = getConfigOrThrow(config);
    const session = await getValidSession();
    if (!session) throw new Error('Sesi cloud tidak aktif.');
    const res = await requireFetch()(`${cfg.supabaseUrl}/rest/v1/${table}?${filterQuery}`, {
      method: 'DELETE',
      headers: authHeaders(session.access_token)
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res));
    return true;
  }

  return {
    fetchUser,
    signUp,
    signInWithPassword,
    signInWithMagicLink,
    refreshSession,
    getValidSession,
    handleHashCallback,
    signOut,
    selectRows,
    upsertRows,
    deleteRows
  };
}
