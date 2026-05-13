const ACTIVITY_EVENTS = ["mousemove", "keydown", "click", "touchstart"] as const;

/**
 * Auto-locks the vault after `timeoutMs` of inactivity.
 * Resets the timer on any user interaction.
 * Call `stop()` on component unmount to clean up.
 */
export function useSessionTimeout(onTimeout: () => void, timeoutMs = 15 * 60 * 1000) {
  const secondsLeft = ref(Math.floor(timeoutMs / 1000));
  let idleTimer: ReturnType<typeof setTimeout>;
  let tickInterval: ReturnType<typeof setInterval>;

  function reset() {
    clearTimeout(idleTimer);
    secondsLeft.value = Math.floor(timeoutMs / 1000);
    idleTimer = setTimeout(() => {
      stop();
      onTimeout();
    }, timeoutMs);
  }

  function start() {
    reset();
    tickInterval = setInterval(() => {
      secondsLeft.value = Math.max(0, secondsLeft.value - 1);
    }, 1000);
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, reset, { passive: true }));
  }

  function stop() {
    clearTimeout(idleTimer);
    clearInterval(tickInterval);
    ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, reset));
  }

  onMounted(start);
  onUnmounted(stop);

  return { secondsLeft, reset, stop };
}
