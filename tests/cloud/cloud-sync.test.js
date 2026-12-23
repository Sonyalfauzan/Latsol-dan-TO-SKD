import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAuthHashCallback,
  createSupabaseClient
} from '../../src/services/supabaseClient.js';
import {
  mergeSessionLists,
  toRemoteSessionRow,
  fromRemoteSessionRow
} from '../../src/services/cloudSyncService.js';

test('parseAuthHashCallback membaca token magic link dari hash URL', () => {
  const parsed = parseAuthHashCallback('#access_token=abc123&refresh_token=ref456&expires_in=3600&type=magiclink');
  assert.equal(parsed.access_token, 'abc123');
  assert.equal(parsed.refresh_token, 'ref456');
  assert.equal(parsed.expires_in, 3600);
  assert.equal(parsed.type, 'magiclink');
});

test('parseAuthHashCallback mengembalikan null jika tidak ada access_token', () => {
  assert.equal(parseAuthHashCallback('#foo=bar'), null);
  assert.equal(parseAuthHashCallback(''), null);
});

test('mergeSessionLists menggabungkan tanpa menimpa percobaan lama dan memilih updatedAt terbaru', () => {
  const local = [
    { sessionId: 'SES-1', packageId: 'to-01', total: 400, completedAt: '2026-12-20T10:00:00.000Z', updatedAt: '2026-12-20T10:00:00.000Z' },
    { sessionId: 'SES-2', packageId: 'to-01', total: 420, completedAt: '2026-12-21T10:00:00.000Z', updatedAt: '2026-12-21T10:00:00.000Z' }
  ];
  const remote = [
    { sessionId: 'SES-2', packageId: 'to-01', total: 435, completedAt: '2026-12-21T10:00:00.000Z', updatedAt: '2026-12-21T12:00:00.000Z' },
    { sessionId: 'SES-3', packageId: 'to-02', total: 450, completedAt: '2026-12-22T09:00:00.000Z', updatedAt: '2026-12-22T09:00:00.000Z' }
  ];

  const { merged, addedFromRemote } = mergeSessionLists(local, remote);
  assert.equal(merged.length, 3);
  assert.equal(addedFromRemote, 1);
  assert.equal(merged[0].sessionId, 'SES-3');
  assert.equal(merged.find((s) => s.sessionId === 'SES-2').total, 435);
  assert.equal(merged.find((s) => s.sessionId === 'SES-1').total, 400);
});

test('toRemoteSessionRow dan fromRemoteSessionRow menjaga integritas bidang utama', () => {
  const entry = {
    sessionId: 'SES-ABC',
    packageId: 'tryout-01',
    mode: 'tryout',
    category: 'umum',
    title: 'Tryout SKD 01',
    total: 412,
    twk: 95,
    tiu: 130,
    tkp: 187,
    passed: true,
    answers: { q1: 2 },
    completedAt: '2026-12-22T08:00:00.000Z'
  };
  const row = toRemoteSessionRow(entry, 'user-uuid-1');
  assert.equal(row.user_id, 'user-uuid-1');
  assert.equal(row.session_id, 'SES-ABC');
  assert.equal(row.score_summary.total, 412);

  const restored = fromRemoteSessionRow(row);
  assert.equal(restored.sessionId, 'SES-ABC');
  assert.equal(restored.total, 412);
  assert.equal(restored.twk, 95);
  assert.equal(restored.tiu, 130);
  assert.equal(restored.tkp, 187);
  assert.equal(restored.passed, true);
  assert.deepEqual(restored.answers, { q1: 2 });
});

test('createSupabaseClient mengirim request Magic Link OTP dengan header apikey yang benar', async () => {
  let capturedUrl = '';
  let capturedOptions = null;

  const mockFetch = async (url, options) => {
    capturedUrl = url;
    capturedOptions = options;
    return { ok: true, json: async () => ({}) };
  };

  const client = createSupabaseClient({
    config: { supabaseUrl: 'https://demo.supabase.co', supabaseAnonKey: 'anon-test-key' },
    fetchImpl: mockFetch
  });

  const res = await client.signInWithMagicLink({
    email: 'Peserta@Example.com',
    emailRedirectTo: 'http://localhost:3000/'
  });

  assert.equal(res.sent, true);
  assert.equal(capturedUrl, 'https://demo.supabase.co/auth/v1/otp?redirect_to=http%3A%2F%2Flocalhost%3A3000%2F');
  assert.equal(capturedOptions.headers.apikey, 'anon-test-key');
  const body = JSON.parse(capturedOptions.body);
  assert.equal(body.email, 'peserta@example.com');
  assert.equal(body.create_user, true);
});
