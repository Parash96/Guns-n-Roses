// Device / preference flags shared by every module.
const mq = (q) => window.matchMedia(q).matches;

export const reducedMotion = mq('(prefers-reduced-motion: reduce)');
export const isMobile = mq('(max-width: 820px)') || mq('(pointer: coarse)');
/** Lighter effects on phones: no bloom, fewer particles, lower pixel ratio.
 *  Desktop caps the pixel ratio at 1.5: on a 2× screen that is ~44% fewer pixels to shade
 *  than 2×, and the grain/bloom hide the difference. */
/** THE performance tier. 'lite' = lighter effects (phones/tablets today; a weak-desktop-GPU
 *  check can set it too). Scenes that lighten effects read this, not isMobile. Layout choices
 *  (what fits the screen) still use isMobile. */
export const perfTier = isMobile ? 'lite' : 'full';
export const lite = perfTier === 'lite';

/** A phone-class device that is likely to be short on CPU/GPU: touch + few cores or little memory.
 *  Detected by capability (not width), so a big iPad with 6+ cores keeps the full phone tier but
 *  not the extra cuts. */
export const lowEnd = lite && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
export const quality = lite
  ? { pixelRatio: lowEnd ? 1 : Math.min(window.devicePixelRatio, 1.25), bloom: false, embers: lowEnd ? 140 : 260, shadows: false }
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
 *  frame. When the median of a 40-frame window is over ~20 ms (the GPU can't keep up at
 *  this pixel ratio), it lowers the ratio via apply(pr), never below `min`; if it is still
 *  slow there, atFloor() is called once (e.g. to drop bloom). Strong GPUs never see a change; weak ones settle within a second. */
let gpuScale = 1; // what earlier scenes learned: later ones start there, sparing a resize
export function adaptiveResolution({ max, min = 1, apply, atFloor }) {
  const top = max;
  let pr = Math.max(min, Math.floor(max * gpuScale * 20) / 20);
  if (pr < max) apply(pr);
  const win = [];
  let last = 0;
  return () => {
    const now = performance.now();
    const dt = last ? now - last : 0;
    last = now;
    if (!dt || dt > 120 || (pr <= min && !atFloor)) return; // first frame, a pause or tab switch, or done
    win.push(dt);
    if (win.length < 40) return;
    win.sort((a, b) => a - b);
    const med = win[20];
    win.length = 0;
    if (med > 20 && pr <= min) { atFloor(); atFloor = null; last = 0; return; } // still slow at the floor: shed the last extra
    if (med > 20) {
      // jump straight to the ratio that should fit a 60 Hz frame (pixel cost ∝ ratio²), in 0.05 steps;
      // each resize reallocates buffers, so one jump beats several small steps
      const next = Math.floor(pr * Math.sqrt(16.7 / med) * 20) / 20;
      pr = Math.max(min, Math.min(pr - 0.1, next));
      gpuScale = Math.min(gpuScale, pr / top);
      apply(pr); last = 0;
    }
  };
}
