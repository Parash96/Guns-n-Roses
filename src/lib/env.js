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

let probed = false;
let readyResolve;
const known = !!cached || !!override || isMobile;
/** Resolves once the tier is trustworthy (known up front, or after the first scene probed its context). */
export const tierReady = known ? Promise.resolve(perfTier) : new Promise((r) => { readyResolve = r; setTimeout(() => r(perfTier), 6000); });

/** Call right after `new THREE.WebGLRenderer(...)`, before shadows/bloom/pixel ratio are set.
 *  The first call per page reads the GPU name from that renderer's own context (free), compares
 *  it with the cached one and re-caches when it differs (GPU switch, blocklist, SwiftShader once).
 *  The tier may flip; that only affects scenes not yet built. A ?tier= override or a phone keeps its tier. */
export function probeGpu(renderer) {
  if (!probed) {
    probed = true;
    try {
      const gl = renderer.getContext();
      // gl.RENDERER first (Firefox deprecates the debug extension); Chrome/Safari mask it as "WebKit WebGL", so only then ask the extension
      let r = String(gl.getParameter(gl.RENDERER) || '');
      if (!r || /^(webkit webgl|webgl|mozilla|firefox)$/i.test(r.trim())) {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        if (ext) r = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || r);
      }
      const weak = isWeakGpu(r) || cores <= 4 || mem <= 4;
      if (r !== cached?.r) lsSet('gnr-gpu', JSON.stringify({ r, tier: weak ? 'lite' : 'full' }));
      gpuRenderer = r;
      if (!override && !isMobile) {
        if (weak !== lite) setTier(weak ? 'lite' : 'full', 'probe');
        else if (!cached) tierSource = 'probe';
      }
    } catch { /* unknown GPU: stay on the default */ }
    readyResolve?.(perfTier);
  }
  return perfTier;
}

/** Lite-tier frame arbiter. Sections are stacked, so two WebGL scenes overlap only at the seams;
 *  in lite the one showing the most pixels renders every frame and the others every 3rd frame
 *  (a held frame, not a frozen one). Full tier: always true.
 *  Visible area comes from IntersectionObservers (no layout reads); one tick = one browser frame
 *  (document.timeline.currentTime is the same for every callback in a frame). */
const scenes = new Map(); // id -> { el, ratio, area }
let tick = 0, tickAt = -1, primary = null;
export function registerScene(id, el) {
  const rec = { el, ratio: 0, area: 0 };
  scenes.set(id, rec);
  const thresholds = Array.from({ length: 21 }, (_, i) => i / 20);
  new IntersectionObserver(([e]) => { rec.ratio = e.intersectionRatio; rec.area = e.intersectionRect.width * e.intersectionRect.height; }, { threshold: thresholds }).observe(el);
  return () => scenes.delete(id);
}
function advance() {
  const now = document.timeline.currentTime ?? performance.now();
  if (now === tickAt) return;
  tickAt = now; tick++;
  let best = 0; primary = null;
  for (const [k, rec] of scenes) if (rec.area > best) { best = rec.area; primary = k; }
}
/** how much of a registered scene is on screen, 0..1 */
export const sceneRatio = (id) => scenes.get(id)?.ratio ?? 0;
/** lite: does this scene have the screen (largest visible area) this frame? Use to feed adaptiveResolution. */
export function isPrimary(id) { if (!lite) return true; advance(); return primary === null || primary === id; }
export function sceneTurn(id) { if (!lite) return true; advance(); return primary === null || primary === id || tick % 3 === 0; }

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
let lastScroll = 0;
addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
let gpuScale = 1; // what earlier scenes learned: later ones start there, sparing a resize
export function adaptiveResolution({ max, min = 1, apply, atFloor }) {
  const top = max;
  let pr = Math.max(min, Math.floor(max * gpuScale * 20) / 20);
  if (pr < max) apply(pr);
  const win = [];
  let last = 0;
  // a resize reallocates the canvas (~100 ms on an integrated GPU): in lite, wait until scrolling pauses
  const commit = (v) => {
    if (!lite) return apply(v);
    clearTimeout(commit.t);
    commit.t = setTimeout(() => (performance.now() - lastScroll < 180 ? commit(v) : apply(v)), 200);
  };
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
      commit(pr); last = 0;
    }
  };
}
