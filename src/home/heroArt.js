// Hero side art: crossed flintlocks to the left of the five, three long-stemmed roses
// to the right. Our own drawings in the emblem's family (public/brand/emblem.svg,
// src/lib/brand.js, the cursor's flintlock), not the band's logo.
//
// A new layer only: it never moves or resizes the photo. It is placed from the
// photo's own rect (heroPhoto.js → setRect; without WebGL the <picture> fallback is
// measured) so it sits in the side space beside the outer two, clear of every face
// and of the GUNS N' ROSES title.
//
// Motion: the guns slide and spin in from the left edge, fire one muzzle flash
// each with a smoke wisp; the stems draw on from the right edge, thorns and leaves
// pop as the stem reaches them, the buds bloom. Idle: a slow sway, a glint running
// down a barrel now and then, a petal falling now and then. Scroll: both drift
// outward as the hero leaves. Reduced motion: the final pose, still.
import { gsap } from '../lib/smooth.js';
import { reducedMotion } from '../lib/env.js';

const INK = '#0b0a09';
const BONE = '#e9e1d0';
const STEM = '#9c958a';
const RED = '#b3121b';
const HOT = '#e01e26';

// ---------- guns ----------
// the emblem's long-barrelled flintlock (grip at the origin, muzzle at +x ≈ 179)
const PISTOL_SOLID = `
  <path d="M22 -6 L-6 -7 C-18 -7 -26 -3 -32 4 C-38 12 -42 22 -45 31 C-47 38 -41 43 -35 41 C-31 39 -29 35 -27 31 C-23 23 -15 16 -4 13 L4 12 L22 10 Z"/>
  <circle cx="-39" cy="37" r="7.5"/>
  <path d="M18 -7 L172 -5.5 L172 3 L18 4.5 Z"/>
  <rect x="169" y="-9" width="10" height="14" rx="2"/>
  <path d="M16 4 L150 3 Q155 6 150 8.5 L16 12 Z"/>
  <path d="M-15 -4.5 L24 -4.5 Q28 1 24 6.5 L-15 6.5 Q-19 1 -15 -4.5 Z"/>
  <path d="M10 -4 L12 -19 L17 -19 L16 -4 Z"/>`;
const HAMMER = `
  <path d="M-11 -4 C-18 -15 -11 -26 -2 -26 L7 -26 L7 -20 L0 -20 C-5 -19 -5 -11 -1 -4 Z"/>
  <rect x="-1" y="-31" width="9" height="6" rx="1"/>`;
const PISTOL_CUTS = `
  <path d="M-8 -2 C-20 -1 -30 10 -37 29"/><path d="M-2 4 C-14 8 -22 16 -29 31"/>
  <circle cx="-39" cy="37" r="3.2"/><path d="M22 -1.5 L170 -1"/>
  <path d="M66 -7 L66 4.5 M70 -7 L70 4.5 M122 -6.5 L122 4 M126 -6.5 L126 4"/>
  <path d="M30 8.5 L148 6.3"/><path d="M-10 1 C-6 -3 0 -2 0 2 C0 5 -4 5 -4 2 M4 1 C8 -2 14 -2 18 1"/>`;
// a muzzle flash pointing along +x from the muzzle tip
const FLASH = `<path d="M0 0 L14 -9 L12 -3 L34 -6 L16 2 L36 9 L12 6 L16 15 Z"/>`;

// both pistols in a 300-wide box, crossed, barrels up and out (the emblem's pose);
// the art spans x ≈ 30…270, so the viewBox is 240×300
const GUN = { x: 64, y: 205, rot: -45, s: 1.5 };
const GUN_POSE = `translate(${GUN.x} ${GUN.y}) rotate(${GUN.rot}) scale(${GUN.s})`;
const pistol = (id, mirror) => `
  <g class="ha-gun" data-gun="${id}" ${mirror ? 'transform="translate(300 0) scale(-1 1)"' : ''}>
    <g transform="${GUN_POSE}">
      <g class="ha-gun__pose">
        <g stroke="${INK}" stroke-width="5" stroke-linejoin="round" paint-order="stroke" fill="url(#ha-steel)">
          ${PISTOL_SOLID}
          <path d="M2 11 C1 28 25 28 26 11" fill="none" stroke-width="7"/>
        </g>
        <path d="M2 11 C1 28 25 28 26 11 M11 11 Q8 18 13 23" fill="none" stroke="${BONE}" stroke-width="3"/>
        <g class="ha-gun__hammer" fill="url(#ha-steel)" stroke="${INK}" stroke-width="4" paint-order="stroke">${HAMMER}</g>
        <g fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".9">${PISTOL_CUTS}</g>
        <g mask="url(#ha-mask-gun)"><rect class="ha-gun__glint" x="-70" y="-40" width="16" height="90" fill="url(#ha-glint)" transform="skewX(-24)"/></g>
        <g transform="translate(180 -1)"><g class="ha-gun__flash" fill="${HOT}" stroke="${BONE}" stroke-width="2" stroke-linejoin="round" opacity="0">${FLASH}<circle r="5" fill="${BONE}" stroke="none"/></g></g>
        <g transform="translate(176 -2)"><g class="ha-gun__spark" opacity="0"><path d="M0 -13 L2 -2 L13 0 L2 2 L0 13 L-2 2 L-13 0 L-2 -2 Z" fill="#fff"/></g></g>
      </g>
    </g>
  </g>`;

const GUNS_SVG = `
<svg class="hero-art__svg" viewBox="30 2 240 300" overflow="visible" focusable="false">
  <defs>
    <linearGradient id="ha-steel" x1="-40" y1="0" x2="180" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${BONE}"/><stop offset=".45" stop-color="#d4cbb8"/><stop offset="1" stop-color="#a39b8d"/>
    </linearGradient>
    <linearGradient id="ha-glint" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <mask id="ha-mask-gun" maskUnits="userSpaceOnUse" x="-60" y="-50" width="260" height="110"><g fill="#fff">${PISTOL_SOLID}</g></mask>
  </defs>
  ${pistol('a', false)}
  ${pistol('b', true)}
  <g class="ha-smoke" fill="${STEM}"></g>
</svg>`;

// muzzle tips in the 300-box, for the smoke (pistol b is mirrored about x = 150)
const muzzle = (() => {
  const a = (GUN.rot * Math.PI) / 180, s = GUN.s, [mx, my] = [181, -1];
  const x = GUN.x + s * (mx * Math.cos(a) - my * Math.sin(a));
  const y = GUN.y + s * (mx * Math.sin(a) + my * Math.cos(a));
  return { a: [x, y], b: [300 - x, y] };
})();

// ---------- roses ----------
const petal = (len, wid) =>
  `M0 0 C${-wid} ${-len * 0.2} ${-wid * 1.15} ${-len * 0.86} 0 ${-len} C${wid * 1.15} ${-len * 0.86} ${wid} ${-len * 0.2} 0 0 Z`;
const ring = (cls, n, len, wid, rot, fill) => Array.from({ length: n }, (_, i) =>
  `<g transform="rotate(${rot + (i * 360) / n})"><path class="${cls}" d="${petal(len, wid)}" fill="${fill}"/></g>`).join('');
const LEAF = 'M0 0 C8 -9 22 -9 30 -3 C22 5 9 7 0 0 Z';
const THORN = 'M-3 0 L0 -9 L3 0 Z';

// three roses in a 240×420 box; stems come in from the right edge, low down
const ROSES = [
  { stem: 'M262 402 C214 378 170 330 158 262 C150 212 150 160 132 112', at: [132, 112], r: 1.6, tilt: -18, leaves: [0.36, 0.62], thorns: [0.22, 0.48, 0.74] },
  { stem: 'M262 360 C228 340 210 300 196 252 C186 220 190 196 196 178', at: [196, 178], r: 1.25, tilt: 14, leaves: [0.5], thorns: [0.3, 0.68] },
  { stem: 'M262 414 C200 404 136 380 98 330 C76 300 64 272 60 246', at: [60, 246], r: 1.4, tilt: -36, leaves: [0.42, 0.72], thorns: [0.26, 0.56, 0.84] },
];
const rose = (r, i) => `
  <g class="ha-rose" data-rose="${i}">
    <path class="ha-rose__stem" d="${r.stem}" fill="none" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/>
    <path class="ha-rose__stem ha-rose__stem--fill" d="${r.stem}" fill="none" stroke="${STEM}" stroke-width="3.6" stroke-linecap="round"/>
    <g class="ha-rose__parts"></g>
    <g transform="translate(${r.at[0]} ${r.at[1]}) rotate(${r.tilt}) scale(${r.r})">
      <g class="ha-rose__head">
        <g class="ha-rose__sepals" fill="${STEM}" stroke="${INK}" stroke-width="2">
          <path d="M0 4 C-10 10 -18 12 -24 10 C-16 4 -8 2 0 4 Z"/><path d="M0 4 C10 10 18 12 24 10 C16 4 8 2 0 4 Z"/>
        </g>
        <g class="ha-rose__bloom" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
          <g>${ring('ha-petal ha-petal--outer', 5, 27, 17, 0, RED)}</g>
          <g>${ring('ha-petal ha-petal--mid', 5, 19, 12.5, 36, HOT)}</g>
          <circle class="ha-rose__cup" r="10" fill="${RED}"/>
          <path class="ha-rose__spiral" d="M0 -2 C3 -2.5 4.5 1.5 2 3.5 C-1.5 5.5 -5 2 -4.5 -2 C-4 -6.5 2.5 -8 5.5 -5 C9 -1.5 7.5 5.5 2 8" fill="none" stroke-width="1.8" stroke-linecap="round"/>
        </g>
      </g>
    </g>
  </g>`;

const ROSES_SVG = `
<svg class="hero-art__svg" viewBox="0 0 240 420" overflow="visible" focusable="false">
  ${ROSES.map(rose).join('')}
  <g class="ha-falling"></g>
</svg>`;

/** Thorns and leaves sit on the stem itself: placed from the path, so they follow any edit. */
function decorateStems(svg) {
  const NS = 'http://www.w3.org/2000/svg';
  svg.querySelectorAll('.ha-rose').forEach((g, i) => {
    const r = ROSES[i];
    const path = g.querySelector('.ha-rose__stem--fill');
    const parts = g.querySelector('.ha-rose__parts');
    const len = path.getTotalLength();
    const at = (t) => {
      const p = path.getPointAtLength(t * len), q = path.getPointAtLength(Math.min(len, t * len + 1));
      return { x: p.x, y: p.y, deg: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI };
    };
    const add = (d, t, side, cls, attrs) => {
      const { x, y, deg } = at(t);
      const outer = document.createElementNS(NS, 'g');
      outer.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(deg + side * 90).toFixed(1)})`);
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', cls);
      p.dataset.t = t;
      Object.entries(attrs).forEach(([k, v]) => p.setAttribute(k, v));
      outer.appendChild(p);
      parts.appendChild(outer);
    };
    r.thorns.forEach((t, k) => add(THORN, t, k % 2 ? 1 : -1, 'ha-thorn', { fill: STEM, stroke: INK, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
    r.leaves.forEach((t, k) => add(LEAF, t, k % 2 ? -0.6 : 0.6, 'ha-leaf', { fill: '#7d776c', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  });
}

export function initHeroArt(hero) {
  const layer = hero?.querySelector('[data-hero-art]');
  if (!layer) return { setRect() {}, play() {}, done: Promise.resolve() };
  const gunsBox = layer.querySelector('[data-hero-guns]');
  const rosesBox = layer.querySelector('[data-hero-roses]');
  gunsBox.querySelector('.hero-art__idle').innerHTML = GUNS_SVG;
  rosesBox.querySelector('.hero-art__idle').innerHTML = ROSES_SVG;
  const rosesSvg = rosesBox.querySelector('svg');
  decorateStems(rosesSvg);

  // ---------- placement ----------
  let glRect = null; // fractions of the hero, from the WebGL photo plane
  function fallbackRect() {
    const pic = hero.querySelector('.hero__photo');
    const hb = hero.getBoundingClientRect();
    const b = pic.getBoundingClientRect();
    const scale = Math.max(b.width / 1920, b.height / 1440);
    const w = 1920 * scale, h = 1440 * scale;
    const left = b.left - hb.left + (b.width - w) / 2, top = b.top - hb.top + (b.height - h) / 2;
    return { left: left / hb.width, top: top / hb.height, width: w / hb.width, height: h / hb.height };
  }
  const put = (el, l, t, w, h) => {
    el.hidden = !(w > 40 && h > 40);
    Object.assign(el.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
  };
  function place() {
    const W = hero.clientWidth, H = hero.clientHeight;
    if (!W || !H) return;
    const f = glRect || fallbackRect();
    const r = { l: f.left * W, t: f.top * H, w: f.width * W, h: f.height * H };
    // the outer faces (Izzy's left edge, Slash's right edge; see faces.js) bound the side space
    const faceL = r.l + (100 / 960) * r.w, faceR = r.l + (900 / 960) * r.w;
    const portrait = W / H < 1;
    if (!portrait) {
      // the chrome title's top edge sits at ~62% of the hero on landscape screens: stay above it
      const floor = H * 0.615;
      const gh = Math.min(r.h * 0.32, (faceL - 14) / 0.8, floor - H * 0.2), gw = gh * 0.8;
      const rw = Math.min(r.h * 0.24, W - 6 - (faceR + 12)), rh = rw * 1.75;
      if (gh > r.h * 0.2 && rw > r.h * 0.12) {
        // wide screens: in the side space beside Izzy and Slash
        put(gunsBox, faceL - 12 - gw, floor - gh, gw, gh);
        put(rosesBox, faceR + 12, Math.min(floor + rw * 0.35, H * 0.9) - rh, rw, rh);
      } else {
        // squarer screens leave no side space: over the outer two's bodies, under their faces
        const faceB = r.t + r.h * (272 / 720) + 10;
        const s = Math.min(r.h * 0.24, floor - faceB);
        put(gunsBox, Math.max(2, r.l + r.w * 0.02), floor - s, s * 0.8, s);
        const h2 = s * 1.45, w2 = h2 / 1.75;
        put(rosesBox, Math.min(W - 2, r.l + r.w * 0.98) - w2, faceB, w2, h2);
      }
    } else {
      // portrait: the photo spans the width; small art on the outer bodies, below the faces
      // (head boxes end at ~38% of the photo) and above the title (under the photo)
      const top = r.t + r.h * 0.45, bottom = Math.min(r.t + r.h * 0.97, H * 0.56);
      const gs = Math.min(W * 0.27, 150, bottom - top);
      put(gunsBox, -gs * 0.04, top, gs * 0.8, gs);
      const rh = Math.min(bottom - top + 10, gs * 1.75), rw = rh / 1.75;
      put(rosesBox, W - rw + rw * 0.04, bottom - rh, rw, rh);
    }
    layer.classList.add('is-placed');
  }
  window.addEventListener('resize', place);
  window.addEventListener('load', place);
  place();

  // ---------- parts ----------
  const guns = [...gunsBox.querySelectorAll('.ha-gun__pose')];
  const flashes = [...gunsBox.querySelectorAll('.ha-gun__flash')];
  const sparks = [...gunsBox.querySelectorAll('.ha-gun__spark')];
  const glints = [...gunsBox.querySelectorAll('.ha-gun__glint')];
  const hammers = [...gunsBox.querySelectorAll('.ha-gun__hammer')];
  const smoke = gunsBox.querySelector('.ha-smoke');
  const roses = [...rosesSvg.querySelectorAll('.ha-rose')];
  const falling = rosesSvg.querySelector('.ha-falling');

  if (reducedMotion) return { setRect(r) { glRect = { ...r }; place(); }, play() {}, done: Promise.resolve() };

  // ---------- entrance ----------
  const gEnter = gunsBox.querySelector('.hero-art__enter');
  const rEnter = rosesBox.querySelector('.hero-art__enter');
  gsap.set(gEnter, { xPercent: -160, rotation: -28, transformOrigin: '30% 80%' });
  gsap.set(guns, { rotation: -200, svgOrigin: '0 0' });
  gsap.set([flashes, sparks], { opacity: 0 });
  const stems = roses.map((g) => [...g.querySelectorAll('.ha-rose__stem')]);
  const lens = stems.map(([p]) => p.getTotalLength());
  stems.forEach((ps, i) => gsap.set(ps, { strokeDasharray: lens[i] + 2, strokeDashoffset: lens[i] + 2 }));
  roses.forEach((g) => {
    gsap.set(g.querySelectorAll('.ha-thorn, .ha-leaf'), { scale: 0, svgOrigin: '0 0' });
    gsap.set(g.querySelector('.ha-rose__head'), { scale: 0, svgOrigin: '0 6' });
    gsap.set(g.querySelectorAll('.ha-petal--outer'), { scale: 0.25, rotation: 30, svgOrigin: '0 0' });
    gsap.set(g.querySelectorAll('.ha-petal--mid'), { scale: 0.3, rotation: -30, svgOrigin: '0 0' });
  });

  const puff = (x, y, dir) => {
    for (let k = 0; k < 4; k++) {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 5 + k * 1.5);
      smoke.appendChild(c);
      gsap.fromTo(c, { opacity: 0.55, scale: 0.3, svgOrigin: `${x} ${y}` }, {
        opacity: 0, scale: 2.6, x: dir * (8 + k * 7), y: -26 - k * 14, duration: 1.8 + k * 0.25, delay: k * 0.07, ease: 'power2.out',
        onComplete: () => c.remove(),
      });
    }
  };
  const fire = (i) => {
    const tl = gsap.timeline();
    tl.to(hammers[i], { rotation: -24, svgOrigin: '-1 -4', duration: 0.12, ease: 'power2.out' })
      .to(hammers[i], { rotation: 4, svgOrigin: '-1 -4', duration: 0.05, ease: 'power4.in' }, '+=0.05')
      .fromTo(flashes[i], { opacity: 1, scale: 0.3, svgOrigin: '0 0' }, { scale: 1.25, duration: 0.09, ease: 'power2.out', immediateRender: false })
      .to(flashes[i], { opacity: 0, scale: 0.8, duration: 0.22 }, '>')
      .to(guns[i], { rotation: -9, svgOrigin: '0 0', duration: 0.07, ease: 'power2.out' }, '<-0.3')
      .to(guns[i], { rotation: 0, svgOrigin: '0 0', duration: 0.8, ease: 'elastic.out(1, 0.45)' }, '>')
      .to(hammers[i], { rotation: 0, svgOrigin: '-1 -4', duration: 0.3 }, '<')
      .add(() => puff(...muzzle[i ? 'b' : 'a'], i ? -1 : 1), 0.2);
    return tl;
  };

  let entered;
  const done = new Promise((r) => { entered = r; });
  const intro = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' }, onComplete: () => { layer.dataset.done = String(performance.now()); entered(); } }); // entrance end (data-done for tests)
  intro
    // guns: the pair slides in from the left edge, each pistol twirls into the cross
    .to(gEnter, { xPercent: 0, rotation: 0, duration: 1.0, ease: 'back.out(1.1)' }, 0)
    .to(guns[0], { rotation: 0, duration: 1.1, ease: 'back.out(1.4)' }, 0.05)
    .to(guns[1], { rotation: 0, duration: 1.1, ease: 'back.out(1.4)' }, 0.2)
    .add(fire(0), 1.15)
    .add(fire(1), 1.35);
  // roses: the bunch leans in from the right edge, the stems draw, thorns and leaves pop, buds bloom
  intro.fromTo(rEnter, { xPercent: 70, rotation: 10, transformOrigin: '100% 100%' }, { xPercent: 0, rotation: 0, duration: 1.2 }, 0.1);
  roses.forEach((g, i) => {
    const t0 = 0.2 + i * 0.18, dur = 1.0;
    intro.to(stems[i], { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut' }, t0);
    g.querySelectorAll('.ha-thorn, .ha-leaf').forEach((p) => {
      intro.to(p, { scale: 1, duration: 0.4, ease: 'back.out(2.4)' }, t0 + dur * (+p.dataset.t) * 0.9);
    });
    const tb = t0 + dur - 0.1;
    intro.to(g.querySelector('.ha-rose__head'), { scale: 1, duration: 0.45, ease: 'back.out(2)' }, tb)
      .to(g.querySelectorAll('.ha-petal--mid'), { scale: 1, rotation: 0, duration: 0.6, stagger: 0.04, ease: 'back.out(1.7)' }, tb + 0.2)
      .to(g.querySelectorAll('.ha-petal--outer'), { scale: 1, rotation: 0, duration: 0.8, stagger: 0.05, ease: 'back.out(1.5)' }, tb + 0.3);
  });
  intro.add(idle);
  // short and crisp: the whole choreography plays in ~1.2 s (it was ~2.8 s)
  intro.timeScale(intro.duration() / 1.2);

  // ---------- idle ----------
  function idle() {
    const gIdle = gunsBox.querySelector('.hero-art__idle');
    const rIdle = rosesBox.querySelector('.hero-art__idle');
    gsap.to(gIdle, { y: -6, rotation: 1.4, transformOrigin: '50% 70%', duration: 3.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    roses.forEach((g, i) => gsap.fromTo(g, { rotation: -1.6 }, {
      rotation: 1.8, svgOrigin: '262 400', duration: 3 + i * 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.4,
    }));
    gsap.to(rIdle, { x: -3, duration: 4.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    // a glint runs down one barrel, then the muzzle twinkles
    let g = 0;
    const glint = () => {
      const i = g++ % 2;
      gsap.timeline()
        .fromTo(glints[i], { x: -40 }, { x: 260, duration: 1.1, ease: 'power1.inOut' })
        .fromTo(sparks[i], { opacity: 0, scale: 0.2, rotation: 0, svgOrigin: '0 0' }, { opacity: 1, scale: 1, rotation: 45, duration: 0.18, ease: 'power2.out' }, 0.85)
        .to(sparks[i], { opacity: 0, scale: 0.4, rotation: 90, duration: 0.35, ease: 'power2.in' });
      gsap.delayedCall(4.5 + Math.random() * 3, glint);
    };
    gsap.delayedCall(1.2, glint);
    // a petal comes loose and falls
    let n = 0;
    const shed = () => {
      const g2 = roses[n++ % roses.length];
      const outer = g2.querySelectorAll('.ha-petal--outer');
      const src = outer[(n * 2 + 1) % outer.length];
      const m = src.getCTM(), toSvg = rosesSvg.getCTM().inverse().multiply(m);
      const p = src.cloneNode(true);
      p.removeAttribute('style');
      p.setAttribute('transform', `matrix(${toSvg.a} ${toSvg.b} ${toSvg.c} ${toSvg.d} ${toSvg.e} ${toSvg.f})`);
      const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      wrap.appendChild(p);
      falling.appendChild(wrap);
      gsap.to(src, { opacity: 0, duration: 0.15 });
      gsap.timeline({ onComplete: () => wrap.remove() })
        .to(wrap, { y: 230, duration: 3.6, ease: 'power1.in' }, 0)
        .to(wrap, { x: 18, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0)
        .to(wrap, { rotation: 140, svgOrigin: `${toSvg.e} ${toSvg.f}`, duration: 3.6, ease: 'none' }, 0)
        .to(wrap, { opacity: 0, duration: 0.8 }, 2.8);
      gsap.fromTo(src, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, svgOrigin: '0 0', duration: 0.7, delay: 2.6, ease: 'back.out(1.8)' });
      gsap.delayedCall(6 + Math.random() * 4, shed);
    };
    gsap.delayedCall(2.4, shed);
  }

  // ---------- scroll: both drift outward as the hero leaves ----------
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 } })
    .to(gunsBox.querySelector('.hero-art__scroll'), { xPercent: -45, rotation: -10, opacity: 0.4, transformOrigin: '50% 100%', ease: 'none' }, 0)
    .to(rosesBox.querySelector('.hero-art__scroll'), { xPercent: 45, rotation: 8, opacity: 0.4, transformOrigin: '50% 100%', ease: 'none' }, 0);

  let started = false;
  const play = () => {
    if (started) return;
    started = true;
    layer.dataset.start = String(performance.now()); // entrance clock (for tests)
    intro.play(0);
  };
  // starts at once, over the <picture> photo (src/main.js warms WebGL up after the entrance)
  requestAnimationFrame(play);

  return {
    /** The WebGL photo's screen rect (fractions of the hero). */
    setRect(r) { glRect = { ...r }; place(); },
    play,
    /** resolves when the entrance has finished */
    done,
  };
}
