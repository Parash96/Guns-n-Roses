// Device / preference flags shared by every module.
const mq = (q) => window.matchMedia(q).matches;

export const reducedMotion = mq('(prefers-reduced-motion: reduce)');
export const isMobile = mq('(max-width: 820px)') || mq('(pointer: coarse)');
/** Lighter effects on phones: no bloom, fewer particles, lower pixel ratio. */
export const quality = isMobile
  ? { pixelRatio: Math.min(window.devicePixelRatio, 1.25), bloom: false, embers: 260, shadows: false }
  : { pixelRatio: Math.min(window.devicePixelRatio, 1.75), bloom: true, embers: 1400, shadows: true };

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}
