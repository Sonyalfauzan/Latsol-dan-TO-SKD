import test from 'node:test';
import assert from 'node:assert/strict';
import { toRemoteSessionRow, fromRemoteSessionRow } from '../../src/services/cloudSyncService.js';

test('detail laporan bertahan setelah bolak-balik cloud', () => {
  const entry = { sessionId: 'S1', mode: 'latihan', file: 'custom:TWK/integritas/1.0', scores: { total: 5 }, topicStats: [{ materi: 'Integritas' }], totalDurationSec: 9 };
  const back = fromRemoteSessionRow(toRemoteSessionRow(entry, 'u1'));
  for (const k of ['file', 'scores', 'topicStats', 'totalDurationSec']) assert.deepEqual(back[k], entry[k]);
});
