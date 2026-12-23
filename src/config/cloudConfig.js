import { readStorage, writeStorage, removeStorage } from '../utils/storage.js';

const CLOUD_CONFIG_KEY = 'skd_cpns_2026_cloud_config_v1';

let cachedConfig = null;

function sanitizeUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

export function getStoredCloudConfig() {
  const saved = readStorage(CLOUD_CONFIG_KEY, null);
  if (saved && saved.supabaseUrl && saved.supabaseAnonKey) {
    return {
      supabaseUrl: sanitizeUrl(saved.supabaseUrl),
      supabaseAnonKey: String(saved.supabaseAnonKey).trim(),
      source: 'localStorage'
    };
  }
  return null;
}

export function saveCloudConfig({ supabaseUrl, supabaseAnonKey }) {
  const url = sanitizeUrl(supabaseUrl);
  const key = String(supabaseAnonKey || '').trim();
  if (!url || !key) {
    removeStorage(CLOUD_CONFIG_KEY);
    cachedConfig = null;
    return null;
  }
  const cfg = { supabaseUrl: url, supabaseAnonKey: key };
  writeStorage(CLOUD_CONFIG_KEY, cfg);
  cachedConfig = { ...cfg, source: 'localStorage' };
  return cachedConfig;
}

export function clearCloudConfig() {
  removeStorage(CLOUD_CONFIG_KEY);
  cachedConfig = null;
}

export async function loadCloudConfig({ fetchImpl = globalThis.fetch } = {}) {
  const stored = getStoredCloudConfig();
  if (stored) {
    cachedConfig = stored;
    return cachedConfig;
  }

  if (typeof window !== 'undefined' && window.__SKD_CLOUD_CONFIG__) {
    const winCfg = window.__SKD_CLOUD_CONFIG__;
    if (winCfg.supabaseUrl && winCfg.supabaseAnonKey) {
      cachedConfig = {
        supabaseUrl: sanitizeUrl(winCfg.supabaseUrl),
        supabaseAnonKey: String(winCfg.supabaseAnonKey).trim(),
        source: 'window'
      };
      return cachedConfig;
    }
  }

  if (typeof fetchImpl === 'function') {
    try {
      const res = await fetchImpl('/api/config', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data?.supabaseUrl && data?.supabaseAnonKey) {
          cachedConfig = {
            supabaseUrl: sanitizeUrl(data.supabaseUrl),
            supabaseAnonKey: String(data.supabaseAnonKey).trim(),
            source: 'server'
          };
          return cachedConfig;
        }
      }
    } catch {
      // Mode offline / static hosting tanpa endpoint /api/config
    }
  }

  cachedConfig = null;
  return null;
}

export function getActiveCloudConfig() {
  return cachedConfig || getStoredCloudConfig();
}

export function isCloudConfigured(cfg = getActiveCloudConfig()) {
  return Boolean(cfg && cfg.supabaseUrl && cfg.supabaseAnonKey);
}
