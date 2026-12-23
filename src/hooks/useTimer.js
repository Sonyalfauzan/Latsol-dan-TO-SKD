export function createCountdownTimer({ durationSeconds, onTick, onExpire }) {
  let remaining = Math.max(0, Math.floor(durationSeconds));
  let intervalId = null;
  let endTimestamp = null;

  function tick() {
    if (endTimestamp === null) return;
    remaining = Math.max(0, Math.round((endTimestamp - Date.now()) / 1000));
    if (typeof onTick === 'function') onTick(remaining);
    if (remaining <= 0) {
      stop();
      if (typeof onExpire === 'function') onExpire();
    }
  }

  function start(resumeSeconds = remaining) {
    stop();
    remaining = Math.max(0, Math.floor(resumeSeconds));
    endTimestamp = Date.now() + remaining * 1000;
    if (typeof onTick === 'function') onTick(remaining);
    intervalId = setInterval(tick, 500);
  }

  function stop() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    endTimestamp = null;
  }

  function getRemaining() {
    return remaining;
  }

  return { start, stop, getRemaining };
}
