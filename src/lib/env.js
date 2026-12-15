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

/** Whether WebGL is offered here. A cheap check: probing with a real context costs
 *  ~200 ms of GPU start-up on the main thread at load. A renderer that still fails to
 *  start is caught where it is created (each scene has a DOM fallback). */
export function webglAvailable() {
  return typeof window.WebGLRenderingContext !== 'undefined' || typeof window.WebGL2RenderingContext !== 'undefined';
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

/** Dynamic resolution for a render loop: call the returned function with each rendered
 *  frame's time (ms). When the median of a 40-frame window is over ~20 ms (the GPU can't
 *  keep up at this pixel ratio), it steps the ratio down by 0.25 via apply(pr), never
 *  below `min`. Strong GPUs never see a change; weak ones settle within a second. */
export function adaptiveResolution({ max, min = 1, apply }) {
  let pr = max;
  const win = [];
  let last = 0;
  return () => {
    const now = performance.now();
    const dt = last ? now - last : 0;
    last = now;
    if (!dt || dt > 120 || pr <= min) return; // first frame, a pause or tab switch, or done
    win.push(dt);
    if (win.length < 40) return;
    win.sort((a, b) => a - b);
    const med = win[20];
    win.length = 0;
    if (med > 20) { pr = Math.max(min, Math.round((pr - 0.25) * 100) / 100); apply(pr); last = 0; }
  };
}
