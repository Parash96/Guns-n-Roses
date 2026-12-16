// Device / preference flags shared by every module.
const mq = (q) => window.matchMedia(q).matches;

export const reducedMotion = mq('(prefers-reduced-motion: reduce)');
export const isMobile = mq('(max-width: 820px)') || mq('(pointer: coarse)');
/** THE performance tier: 'lite' (phones, integrated/software GPUs, few cores) or 'full'.
 *  Decided in this order: ?tier=full|lite|auto (remembered in localStorage) → phone/coarse pointer
 *  → cached GPU verdict → CPU/memory hints. Whatever is still unknown starts as 'full'; the FIRST
 *  scene's own WebGL context then reports the GPU via probeGpu() (no throwaway context), the
 *  verdict is cached by renderer string, and the tier flips before that scene configures shadows,
 *  bloom or its pixel ratio. That works because everything except `antialias` stays settable after
 *  `new WebGLRenderer` (antialias is fixed at construction and, for the stage, is already off).
 *  `perfTier`, `lite`, `lowEnd` and `quality` are live bindings / a mutated object: read them at
 *  use time, not at import time, in code that can run before the first scene exists. */
const LS = (() => { try { return window.localStorage; } catch { return null; } })();
const lsGet = (k) => { try { return LS?.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { v == null ? LS?.removeItem(k) : LS?.setItem(k, v); } catch { /* private mode */ } };
{
  const q = new URLSearchParams(location.search).get('tier');
  if (q === 'full' || q === 'lite') lsSet('gnr-tier-override', q);
  else if (q === 'auto') lsSet('gnr-tier-override', null);
}
const override = lsGet('gnr-tier-override');
/** integrated / mobile / software renderers (matched on the whole UNMASKED_RENDERER string) */
const WEAK_GPU = /intel(?!.*\barc\b)|\bmali\b|adreno|powervr|swiftshader|llvmpipe|softpipe|software|microsoft basic|virgl|vmware|mesa offscreen|\bsgx\b|videocore/i;
const touchApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
/** pure: is this renderer string a weak GPU? (Safari says just "Apple GPU" on every Mac, so that only counts on touch devices) */
export function isWeakGpu(renderer) {
  if (!renderer) return false;
  if (/apple (m\d|gpu)/i.test(renderer) && !/intel|amd|radeon/i.test(renderer)) return /apple gpu/i.test(renderer) && touchApple;
  return WEAK_GPU.test(renderer);
}
const cores = navigator.hardwareConcurrency || 8;
const mem = navigator.deviceMemory || 8;
const cached = (() => { try { return JSON.parse(lsGet('gnr-gpu') || 'null'); } catch { return null; } })();

export let tierSource = 'default';
export let gpuRenderer = cached?.r || null;
export let perfTier = 'full';
export let lite = false;
export let lowEnd = false;
export const quality = { pixelRatio: 1.5, heroPixelRatio: 1.5, bloom: true, embers: 1400, shadows: true, smoke: 6, drawCap: 1.5, floor: 0.85 };

function setTier(t, source) {
  perfTier = t; tierSource = source;
  lite = t === 'lite';
  lowEnd = isMobile && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
  const dpr = window.devicePixelRatio || 1;
  if (!lite) Object.assign(quality, { pixelRatio: Math.min(dpr, 1.5), heroPixelRatio: Math.min(dpr, 1.5), bloom: true, embers: 1400, shadows: true, smoke: 6, drawCap: 1.5, floor: 0.85 });
  else if (isMobile) Object.assign(quality, { pixelRatio: lowEnd ? 1 : Math.min(dpr, 1.25), heroPixelRatio: lowEnd ? 1 : Math.min(dpr, 1.25), bloom: false, embers: lowEnd ? 140 : 260, shadows: false, smoke: 3, drawCap: 1.25, floor: 0.75 });
  // weak desktop GPU: DPR 1 everywhere (a touch more on the hero, which is the only big soft-edged image), no bloom/shadows
  else Object.assign(quality, { pixelRatio: 1, heroPixelRatio: Math.min(dpr, 1.25), bloom: false, embers: 260, shadows: false, smoke: 3, drawCap: 1, floor: 0.7 });
  document.documentElement.classList.toggle('perf-lite', lite);
  document.documentElement.dataset.tier = t;
}
const decide = () => {
  if (override === 'full' || override === 'lite') return setTier(override, 'override');
  if (isMobile) return setTier('lite', 'phone');
  if (cached?.tier) return setTier(cached.tier, 'cached');
  if (cores <= 4 || mem <= 4) return setTier('lite', 'cpu');
  setTier('full', 'unknown');
};
decide();

let probed = !!cached || !!override || isMobile;
let readyResolve;
/** Resolves once the tier is trustworthy (known up front, or after the first scene probed its context). */
export const tierReady = probed ? Promise.resolve(perfTier) : new Promise((r) => { readyResolve = r; setTimeout(() => r(perfTier), 6000); });

/** Call right after `new THREE.WebGLRenderer(...)`, before shadows/bloom/pixel ratio are set.
 *  Reads the GPU name from that renderer's own context, caches it, and may flip the tier. */
export function probeGpu(renderer) {
  if (!probed) {
    probed = true;
    try {
      const gl = renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      gpuRenderer = String(r || '');
      const weak = isWeakGpu(gpuRenderer) || cores <= 4 || mem <= 4;
      lsSet('gnr-gpu', JSON.stringify({ r: gpuRenderer, tier: weak ? 'lite' : 'full' }));
      if (weak !== lite) setTier(weak ? 'lite' : 'full', 'probe');
      else tierSource = 'probe';
    } catch { /* unknown GPU: stay on the default */ }
    readyResolve?.(perfTier);
  }
  return perfTier;
}

/** Lite-tier frame arbiter. Sections are stacked, so two WebGL scenes overlap only at the seams;
 *  in lite the one showing the most pixels renders every frame and the others every 3rd frame
 *  (a held frame, not a frozen one). Full tier: always true. */
const scenes = new Map();
let tick = 0, tickAt = -1, primary = null;
export function registerScene(id, el) { scenes.set(id, el); return () => scenes.delete(id); }
export function sceneTurn(id) {
  if (!lite) return true;
  const now = performance.now();
  if (now - tickAt > 4) { // a new rAF tick (all loops of one tick run within a ms or two)
    tickAt = now; tick++;
    let best = 0; primary = null;
    for (const [k, el] of scenes) {
      const r = el.getBoundingClientRect();
      const a = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
      if (a > best) { best = a; primary = k; }
    }
  }
  return primary === null || id === primary || tick % 3 === 0;
}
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
