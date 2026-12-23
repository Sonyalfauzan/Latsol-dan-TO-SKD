import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTime } from '../../src/utils/formatters.js';
import { createCountdownTimer } from '../../src/hooks/useTimer.js';

test('formatTime memformat detik menjadi HH:MM:SS dan MM:SS', () => {
  assert.equal(formatTime(6000), '01:40:00');
  assert.equal(formatTime(7800), '02:10:00');
  assert.equal(formatTime(125), '02:05');
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(-10), '00:00');
});

test('createCountdownTimer memanggil onExpire ketika durasi 0', async () => {
  let expired = false;
  const timer = createCountdownTimer({
    durationSeconds: 0,
    onTick: () => {},
    onExpire: () => {
      expired = true;
    }
  });
  timer.start();
  await new Promise((resolve) => setTimeout(resolve, 600));
  timer.stop();
  assert.equal(expired, true);
  assert.equal(timer.getRemaining(), 0);
});
