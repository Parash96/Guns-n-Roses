import '../styles/cursor.css';
import { reducedMotion } from './env.js';

// Custom cursor: a small flintlock with a rose stuck in the barrel and a thorned
// sprig wound round the grip. Our own drawing, in the family of
// public/brand/emblem.svg and the nav brand (src/lib/brand.js); not the band's logo.
//
// - The hotspot is the muzzle tip. The art is moved to the pointer exactly every
//   frame; only the rose (a decorative part) sways behind with the motion.
// - Over anything clickable the hammer cocks and the rose blooms. A press fires:
//   recoil, a smoke puff from the muzzle (src/fx/smoke.js) and a few petals.
// - Drag areas (member ring, album drums, the pit) turn the gun sideways with a
//   gloved hand on the grip; it closes while dragging.
// - Text fields, and text being selected, get the native I-beam.
// - Fine pointers with motion allowed only. Elsewhere, and before this runs, the
//   static CSS cursor in cursor.css (public/brand/cursor*.svg) or the native one shows.

const INK = '#0b0a09';
const BONE = '#e9e1d0';
const STEM = '#9c958a';
const RED = '#b3121b';
const HOT = '#e01e26';

/** Hotspot (muzzle tip) in px inside the 40px art box. Keep in step with cursor.css. */
export const HOTSPOT = [4, 5];
const SIZE = 40;

const petal = (len, wid) =>
  `M0 0 C${-wid} ${-len * 0.2} ${-wid * 1.15} ${-len * 0.86} 0 ${-len} C${wid * 1.15} ${-len * 0.86} ${wid} ${-len * 0.2} 0 0 Z`;
const ring = (n, len, wid, rot, fill) => Array.from({ length: n }, (_, i) =>
  `<path transform="rotate(${rot + (i * 360) / n})" fill="${fill}" d="${petal(len, wid)}"/>`).join('');

// ART:START (the static cursor files in public/brand are generated from this)
/**
 * The drawing. Local units follow the nav brand's flintlock (muzzle to the right),
 * mirrored and turned 45° so the barrel points up-left, then scaled so the muzzle
 * tip lands on HOTSPOT. `hot` draws the cocked, bloomed pose for the static file.
 */
export function cursorArt({ hot = false, static: still = false } = {}) {
  const hammer = hot ? ' transform="rotate(-30 -1 -4)"' : '';
  const bloom = hot ? ' transform="scale(1.3)"' : '';
  // the static file is 32px with a margin, so its hotspot is (4, 6): see cursor.css
  const box = still ? '-1.5 -3.25 44 44' : '0 0 40 40';
  const size = still ? 32 : SIZE;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="gc__svg" viewBox="${box}" width="${size}" height="${size}" overflow="visible" focusable="false" aria-hidden="true">
<g class="gc__art"><g class="gc__kick">
<g transform="translate(${HOTSPOT[0]} ${HOTSPOT[1]}) scale(.26) rotate(45) scale(-1 1) translate(-75 2)" stroke-linejoin="round" stroke-linecap="round">
  <g class="gc__hammer"${hammer} fill="${BONE}" stroke="${INK}" stroke-width="7" paint-order="stroke">
    <path d="M-11 -4 C-18 -15 -11 -26 -2 -26 L7 -26 L7 -20 L0 -20 C-5 -19 -5 -11 -1 -4 Z"/>
    <rect x="-1" y="-31" width="9" height="6" rx="1"/>
  </g>
  <path d="M2 11 C1 30 25 30 26 11" fill="none" stroke="${INK}" stroke-width="10"/>
  <path d="M2 11 C1 30 25 30 26 11 M11 11 Q8 18 13 23" fill="none" stroke="${BONE}" stroke-width="4"/>
  <g fill="${BONE}" stroke="${INK}" stroke-width="7" paint-order="stroke">
    <path d="M22 -6 L-6 -7 C-18 -7 -26 -3 -32 4 C-38 12 -42 22 -45 31 C-47 38 -41 43 -35 41 C-31 39 -29 35 -27 31 C-23 23 -15 16 -4 13 L4 12 L22 10 Z"/>
    <circle cx="-39" cy="37" r="7.5"/>
    <path d="M16 4 L58 3 Q63 6 58 8.5 L16 12 Z"/>
    <path d="M18 -7 L70 -6 L70 3 L18 4.5 Z"/>
    <rect x="66" y="-9.5" width="9" height="14.5" rx="2"/>
    <path d="M-15 -4.5 L24 -4.5 Q28 1 24 6.5 L-15 6.5 Q-19 1 -15 -4.5 Z"/>
    <path d="M10 -4 L12 -19 L17 -19 L16 -4 Z"/>
  </g>
  <g fill="none" stroke="${INK}" stroke-width="2.6">
    <path d="M-8 -1 C-20 0 -30 10 -37 29"/><path d="M22 -1.5 L66 -1"/><circle cx="-39" cy="37" r="2.6"/>
    <path d="M40 -7 L40 4.5"/>
  </g>
  <g class="gc__vine">
    <path d="M-2 10 C-10 22 -20 6 -26 16 C-32 26 -22 30 -32 36 C-38 40 -46 34 -50 42" fill="none" stroke="${INK}" stroke-width="7"/>
    <path d="M-2 10 C-10 22 -20 6 -26 16 C-32 26 -22 30 -32 36 C-38 40 -46 34 -50 42" fill="none" stroke="${STEM}" stroke-width="3.4"/>
    <path d="M-20 10 C-16 1 -6 -1 0 0 C-4 8 -12 12 -20 10 Z" fill="${STEM}" stroke="${INK}" stroke-width="2.4"/>
    <path d="M-29 23 L-37 22 L-30 28 Z M-40 37 L-44 30 L-43 39 Z" fill="${STEM}" stroke="${INK}" stroke-width="1.6"/>
    <g transform="translate(-51 44)"><circle r="6" fill="${HOT}" stroke="${INK}" stroke-width="2.6"/></g>
  </g>
  ${still ? '' : `<g class="gc__hand" fill="${RED}" stroke="${INK}" stroke-width="3">
    <path class="gc__palm" d="M-36 2 C-46 10 -52 26 -48 40 L-34 44 C-36 30 -30 16 -22 8 Z"/>
    <g class="gc__fingers">
      <rect x="-15" y="10" width="17" height="10" rx="5" transform="rotate(-38 -6 15)"/>
      <rect x="-22" y="17" width="17" height="10" rx="5" transform="rotate(-38 -13 22)"/>
      <rect x="-29" y="24" width="17" height="10" rx="5" transform="rotate(-38 -20 29)"/>
      <rect x="-34" y="31" width="15" height="9" rx="4.5" transform="rotate(-38 -26 35)"/>
    </g>
    <path class="gc__thumb" d="M-30 0 C-22 -8 -8 -10 4 -6 C6 -2 2 2 -4 1 C-14 0 -22 4 -28 8 Z"/>
  </g>`}
  <g transform="translate(74 -2)"><g class="gc__sway"><g transform="translate(-10 -22)">
    <path d="M10 22 C6 12 3 6 0 0" fill="none" stroke="${INK}" stroke-width="6"/>
    <path d="M10 22 C6 12 3 6 0 0" fill="none" stroke="${STEM}" stroke-width="3"/>
    <path d="M6 13 C0 8 -7 9 -10 13 C-4 18 2 17 6 13 Z" fill="${STEM}" stroke="${INK}" stroke-width="2"/>
    <g class="gc__bloom"${bloom} stroke="${INK}" stroke-width="2.4">
      ${ring(5, 15, 9.5, 0, HOT)}
      ${ring(5, 11, 7, 36, RED)}
      <circle r="6" fill="${HOT}"/>
      <path d="M0 -1 C2 -1.5 2.5 1 1 2 C-1 3 -3 1 -2.5 -1 C-2 -3.5 1.5 -4 3 -2.5" fill="none" stroke-width="1.4"/>
    </g>
  </g></g></g>
</g>
</g></g>
</svg>`;
}
// ART:END

const PETAL_SVG = `<svg viewBox="-8 -16 16 18" width="9" height="10" aria-hidden="true"><path d="${petal(15, 7)}" fill="currentColor" stroke="${INK}" stroke-width="1.6"/></svg>`;

const HOT_SEL = [
  'a[href]', 'button:not(:disabled)', '[role="button"]', '[role="link"]', '[role="tab"]', 'summary', 'label[for]', 'select',
  'input[type="button"]', 'input[type="submit"]', 'input[type="reset"]', 'input[type="checkbox"]', 'input[type="radio"]',
  'input[type="range"]', '.five__card', '[data-cursor="hot"]', '[style*="cursor: pointer"]',
].join(',');
const TEXT_SEL = [
  'textarea', '[contenteditable=""]', '[contenteditable="true"]', 'input:not([type])', 'input[type="text"]', 'input[type="search"]',
  'input[type="email"]', 'input[type="url"]', 'input[type="tel"]', 'input[type="password"]', 'input[type="number"]', 'iframe',
].join(',');
// drag areas: the member ring, the album drums (they set an inline grab cursor), the pit
const DRAG_SEL = '.ring, .pit__box, [data-cursor="grab"], [style*="cursor: grab"]';
// something grabbable is right under the hotspot: a drum or a pick/rose in the pit
const DRAG_HIT_SEL = '[style*="cursor: grab"], .pit__box.is-over, .pit__box.is-grabbing';
const GRABBING_SEL = '[style*="cursor: grabbing"], .is-grabbing';

export function initCursor() {
  if (reducedMotion || window.__gnrCursor) return;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (!fine.matches) return;
  window.__gnrCursor = true;

  const root = document.documentElement;
  const el = document.createElement('div');
  el.className = 'gc';
  el.dataset.mode = '';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = cursorArt();
  const fx = document.createElement('div');
  fx.className = 'gc-fx';
  fx.setAttribute('aria-hidden', 'true');
  document.body.append(fx, el);

  const art = el.querySelector('.gc__art');
  const kick = el.querySelector('.gc__kick');
  const sway = el.querySelector('.gc__sway');
  const petals = Array.from({ length: 6 }, (_, i) => {
    const p = document.createElement('span');
    p.className = 'gc-petal';
    p.style.color = i % 2 ? RED : HOT;
    p.innerHTML = PETAL_SVG;
    fx.appendChild(p);
    return p;
  });

  let x = -100, y = -100;          // pointer = hotspot
  let target = null;               // element under the pointer
  let shown = false;
  let down = false, downX = 0, downY = 0;
  let selecting = false;
  let mode = '';                   // '', 'hot', 'grab', 'grab hot', 'grabbing', 'text'
  let dirty = false, reclass = false;
  let raf = 0;
  let prevX = x, prevT = 0;
  let ang = 0, angV = 0, vel = 0;  // rose sway spring

  const setMode = (m) => {
    if (m === mode) return;
    mode = m;
    el.dataset.mode = m;
    root.classList.toggle('gc-text', m === 'text' && selecting);
  };

  function classify() {
    reclass = false;
    if (selecting) return setMode('text');
    const t = target;
    if (!t || t.nodeType !== 1) return setMode('');
    if (t.closest(TEXT_SEL)) return setMode('text');
    const drag = t.closest(DRAG_SEL);
    const hot = t.closest(HOT_SEL);
    // pressed in a drag area and moved: that's a drag, whatever was under the press
    if (drag && down && Math.hypot(x - downX, y - downY) > 6) return setMode('grabbing');
    // a clickable thing (a ring figure sets an inline pointer on the ring) wins over
    // the drag area around it, but not over a drag area nested inside it
    if (hot && (!drag || hot === drag || drag.contains(hot))) return setMode('hot');
    if (drag) {
      if (down || t.closest(GRABBING_SEL)) return setMode('grabbing');
      return setMode(t.closest(DRAG_HIT_SEL) ? 'grab hot' : 'grab');
    }
    setMode('');
  }

  const show = () => {
    if (shown) return;
    shown = true;
    el.classList.add('is-on');
    root.classList.add('gc-on'); // hides the native cursor, now that ours is drawn
  };
  const hide = () => {
    if (!shown) return;
    shown = false;
    el.classList.remove('is-on');
    root.classList.remove('gc-on', 'gc-text');
  };

  function frame(t) {
    raf = 0;
    if (document.hidden) return;
    if (reclass) {
      if (!down || !mode.startsWith('grab')) target = document.elementFromPoint(x, y) || target;
      classify();
    }
    if (dirty) {
      dirty = false;
      el.style.transform = `translate3d(${x - HOTSPOT[0]}px, ${y - HOTSPOT[1]}px, 0)`;
    }
    // the rose trails a little: a damped spring driven by horizontal speed
    const dt = Math.min(0.05, prevT ? (t - prevT) / 1000 : 1 / 60);
    prevT = t;
    const v = (x - prevX) / Math.max(dt, 1 / 240);
    prevX = x;
    vel += (v - vel) * 0.35;
    const goal = Math.max(-28, Math.min(28, -vel * 0.03));
    angV += ((goal - ang) * 160 - angV * 14) * dt;
    ang += angV * dt;
    sway.style.transform = `rotate(${ang.toFixed(2)}deg)`;
    if (Math.abs(ang) > 0.05 || Math.abs(angV) > 0.05 || Math.abs(vel) > 1) wake();
    else { ang = angV = vel = 0; prevT = 0; sway.style.transform = ''; }
  }
  function wake() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  }

  // ---- pointer ----
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') { hide(); return; }
    x = e.clientX; y = e.clientY;
    if (!(down && mode.startsWith('grab'))) target = e.target;
    dirty = true; reclass = true;
    if (!shown) { el.style.transform = `translate3d(${x - HOTSPOT[0]}px, ${y - HOTSPOT[1]}px, 0)`; prevX = x; show(); }
    wake();
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') { hide(); return; }
    down = true;
    x = downX = e.clientX; y = downY = e.clientY; target = e.target;
    classify();
    if (mode.startsWith('grab')) setMode('grabbing');
    else if (mode !== 'text' && e.button === 0) fire();
    wake();
  }, { passive: true });

  const up = () => {
    if (!down) return;
    down = false;
    if (selecting) { selecting = false; root.classList.remove('gc-text'); }
    reclass = true; wake();
  };
  window.addEventListener('pointerup', up, { passive: true });
  window.addEventListener('pointercancel', up, { passive: true });
  window.addEventListener('blur', () => { up(); hide(); });

  // leaving the window (or into an iframe) hides it
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) hide(); });
  root.addEventListener('mouseleave', hide);

  // selecting text: native I-beam while the drag is selecting
  document.addEventListener('selectionchange', () => {
    if (!down || selecting || mode.startsWith('grab')) return;
    const s = document.getSelection();
    if (s && !s.isCollapsed) { selecting = true; setMode(''); setMode('text'); }
  });

  // content scrolls under a still pointer: re-check what is under it
  window.addEventListener('scroll', () => { if (shown) { reclass = true; wake(); } }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; prevT = 0; } else if (shown) { dirty = true; wake(); }
  });

  fine.addEventListener?.('change', () => { if (!fine.matches) hide(); });

  // ---- press: recoil, puff, petals ----
  let smoke = null;
  const loadSmoke = () => (smoke ||= import('../fx/smoke.js'));
  if ('requestIdleCallback' in window) requestIdleCallback(loadSmoke, { timeout: 4000 });

  let pi = 0;
  function fire() {
    kick.animate([
      { transform: 'translate(0, 0) rotate(0deg)' },
      { transform: 'translate(3px, 3px) rotate(9deg)', offset: 0.18 },
      { transform: 'translate(0, 0) rotate(0deg)' },
    ], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' });
    art.animate([{ filter: 'brightness(1.6)' }, { filter: 'none' }], { duration: 140 });
    const mx = x, my = y;
    loadSmoke().then((m) => m.puffAt(mx, my, { n: 7, dx: -70, dy: -70, scale: 0.55 })).catch(() => {});
    for (let i = 0; i < 3; i++) {
      const p = petals[pi++ % petals.length];
      const a = (-135 + (Math.random() - 0.5) * 110) * (Math.PI / 180);
      const d = 26 + Math.random() * 30;
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      const r0 = Math.random() * 360, r1 = r0 + (Math.random() < 0.5 ? -1 : 1) * (160 + Math.random() * 200);
      p.animate([
        { transform: `translate(${mx}px, ${my}px) rotate(${r0}deg) scale(.6)`, opacity: 1 },
        { transform: `translate(${mx + dx}px, ${my + dy}px) rotate(${(r0 + r1) / 2}deg) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${mx + dx * 1.3}px, ${my + dy + 34}px) rotate(${r1}deg) scale(.85)`, opacity: 0 },
      ], { duration: 820 + Math.random() * 260, easing: 'cubic-bezier(.25,.6,.4,1)' });
    }
  }
}
