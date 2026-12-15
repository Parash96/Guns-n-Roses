// Device / preference flags shared by every module.
const mq = (q) => window.matchMedia(q).matches;

export const reducedMotion = mq('(prefers-reduced-motion: reduce)');
export const isMobile = mq('(max-width: 820px)') || mq('(pointer: coarse)');
/** Lighter effects on phones: no bloom, fewer particles, lower pixel ratio.
 *  Desktop caps the pixel ratio at 1.5: on a 2× screen that is ~44% fewer pixels to shade
 *  than 2×, and the grain/bloom hide the difference. */
export const quality = isMobile
  ? { pixelRatio: Math.min(window.devicePixelRatio, 1.25), bloom: false, embers: 260, shadows: false }
  : { pixelRatio: Math.min(window.devicePixelRatio, 1.5), bloom: true, embers: 1400, shadows: true };

let glOk;
/** Whether WebGL works here. Probed once (each probe spins up a GPU context), then released. */
export function webglAvailable() {
  if (glOk !== undefined) return glOk;
  try {
    const c = document.createElement('canvas');
    const g = c.getContext('webgl2') || c.getContext('webgl');
    glOk = !!g;
    g?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { glOk = false; }
  return glOk;
}

/** Shared renderer setup: in production skip three's synchronous shader-error check
 *  (it blocks the main thread on every program link). */
export function tuneRenderer(renderer) {
  renderer.debug.checkShaderErrors = !import.meta.env.PROD;
  return renderer;
}

/** Compile a scene's shaders without blocking (KHR_parallel_shader_compile), then resolve.
 *  Falls back to resolving at once where compileAsync is missing. */
export async function warmUp(renderer, scene, camera) {
  try { if (renderer.compileAsync) await renderer.compileAsync(scene, camera); } catch { /* compile at first draw instead */ }
}

/** Yield to the browser so a long build does not block input or paint. */
export const yieldFrame = () => new Promise((r) => (globalThis.scheduler?.yield ? scheduler.yield().then(r) : setTimeout(r, 0)));
