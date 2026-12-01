import { pythonBlocksConfig } from "../services/pythonBlocksStorage";

export const isReducedMotion = () =>
  Boolean(pythonBlocksConfig.reduzirMovimento);

export const isTouchDevice = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover: none) and (pointer: coarse)").matches;

/**
 * Interpolação numérica leve via requestAnimationFrame (sem dependências externas).
 * Retorna função de cancelamento para cleanup em desmontagem.
 */
export function animateCount(to, duration, onUpdate, delay = 0) {
  if (isReducedMotion() || duration <= 0) {
    onUpdate(to);
    return () => {};
  }

  let rafId = null;
  let timerId = null;
  let cancelled = false;

  const startAnimation = () => {
    if (cancelled) return;
    const start = performance.now();
    const tick = (now) => {
      if (cancelled) return;
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) * (1 - progress);
      onUpdate(to * eased);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        onUpdate(to);
      }
    };
    rafId = window.requestAnimationFrame(tick);
  };

  if (delay > 0) {
    timerId = window.setTimeout(startAnimation, delay);
  } else {
    startAnimation();
  }

  return () => {
    cancelled = true;
    if (timerId !== null) window.clearTimeout(timerId);
    if (rafId !== null) window.cancelAnimationFrame(rafId);
  };
}
