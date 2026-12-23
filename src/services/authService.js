import { readStorage, writeStorage, removeStorage } from '../utils/storage.js';

const PROFILES_KEY = 'skd_cpns_2026_profiles_v33';
const ACTIVE_PROFILE_KEY = 'skd_cpns_2026_active_profile_v33';

export function listProfiles() {
  const list = readStorage(PROFILES_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function getActiveProfile() {
  return readStorage(ACTIVE_PROFILE_KEY, null);
}

export function loginOrCreateProfile({ name, targetAgency = '', category = 'umum', weeklyGoal = 5 }) {
  const cleanName = String(name || '').trim();
  if (!cleanName) {
    throw new Error('Nama peserta wajib diisi.');
  }
  const profiles = listProfiles();
  let existing = profiles.find((p) => p.name.toLowerCase() === cleanName.toLowerCase());
  if (!existing) {
    existing = {
      id: `USR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      name: cleanName,
      targetAgency: String(targetAgency || '').trim(),
      category,
      weeklyGoal: Math.max(1, Math.min(30, Number(weeklyGoal) || 5)),
      createdAt: new Date().toISOString()
    };
    profiles.unshift(existing);
    writeStorage(PROFILES_KEY, profiles.slice(0, 20));
  } else {
    existing.targetAgency = String(targetAgency || existing.targetAgency || '').trim();
    existing.category = category || existing.category;
    existing.weeklyGoal = Math.max(1, Math.min(30, Number(weeklyGoal) || existing.weeklyGoal || 5));
    existing.lastLoginAt = new Date().toISOString();
    writeStorage(PROFILES_KEY, profiles);
  }
  writeStorage(ACTIVE_PROFILE_KEY, existing);
  return existing;
}

export function setCloudActiveProfile({ id, email, name, targetAgency = '', category = 'umum', weeklyGoal = 5 }) {
  const profile = {
    id,
    email: String(email || '').trim().toLowerCase(),
    name: String(name || email?.split('@')[0] || 'Peserta').trim(),
    targetAgency: String(targetAgency || '').trim(),
    category: category || 'umum',
    weeklyGoal: Math.max(1, Math.min(30, Number(weeklyGoal) || 5)),
    isCloud: true,
    lastLoginAt: new Date().toISOString()
  };
  writeStorage(ACTIVE_PROFILE_KEY, profile);
  return profile;
}

export function selectProfile(profileId) {
  const profile = listProfiles().find((p) => p.id === profileId);
  if (!profile) return null;
  profile.lastLoginAt = new Date().toISOString();
  writeStorage(ACTIVE_PROFILE_KEY, profile);
  return profile;
}

export function logoutProfile() {
  removeStorage(ACTIVE_PROFILE_KEY);
}
