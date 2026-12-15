import { gsap } from 'gsap';
import { reducedMotion } from './env.js';

// Nav brand: "Guns N' Roses" between a small drawn flintlock and a rose.
// On load the pistol twirls in and the rose blooms (stem draws, petals open).
// On hover the pistol cocks and recoils with a smoke puff and the rose sheds a petal.
// Our own drawings (same family as public/brand/emblem.svg), not the band's logo.

const INK = '#0b0a09';

// Flintlock, drawn muzzle-right around its lock, then mirrored so it points away from the word.
const GUN = `
<svg class="brand__svg" viewBox="-128 -44 182 96" overflow="visible" focusable="false">
  <g transform="rotate(10) scale(-1 1)">
    <g class="gun__body" fill="currentColor">
      <path d="M22 -6 L-6 -7 C-18 -7 -26 -3 -32 4 C-38 12 -42 22 -45 31 C-47 38 -41 43 -35 41 C-31 39 -29 35 -27 31 C-23 23 -15 16 -4 13 L4 12 L22 10 Z"/>
      <circle cx="-39" cy="37" r="7.5"/>
      <path d="M18 -7 L102 -6 L102 3 L18 4.5 Z"/>
      <rect x="99" y="-9.5" width="10" height="14.5" rx="2"/>
      <path d="M16 4 L86 3 Q91 6 86 8.5 L16 12 Z"/>
      <path d="M-15 -4.5 L24 -4.5 Q28 1 24 6.5 L-15 6.5 Q-19 1 -15 -4.5 Z"/>
      <path d="M10 -4 L12 -19 L17 -19 L16 -4 Z"/>
      <path d="M2 11 C1 28 25 28 26 11" fill="none" stroke="currentColor" stroke-width="4"/>
      <g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round">
        <path d="M-6 -1 C-20 0 -30 10 -37 29"/><path d="M24 -1.5 L100 -1"/><circle cx="-39" cy="37" r="2.6"/>
      </g>
    </g>
    <g class="gun__hammer" fill="currentColor">
      <path d="M-11 -4 C-18 -15 -11 -26 -2 -26 L7 -26 L7 -20 L0 -20 C-5 -19 -5 -11 -1 -4 Z"/>
      <rect x="-1" y="-31" width="9" height="6" rx="1"/>
    </g>
    <g class="gun__smoke" fill="currentColor" opacity="0">
      <circle cx="116" cy="-2" r="7"/><circle cx="126" cy="-8" r="5"/><circle cx="124" cy="5" r="4"/>
    </g>
  </g>
</svg>`;

const petal = (len, wid) =>
  `M0 0 C${-wid} ${-len * .2} ${-wid * 1.15} ${-len * .86} 0 ${-len} C${wid * 1.15} ${-len * .86} ${wid} ${-len * .2} 0 0 Z`;
const ring = (cls, n, len, wid, rot) => Array.from({ length: n }, (_, i) =>
  `<g transform="rotate(${rot + i * 360 / n})"><path class="${cls}" d="${petal(len, wid)}"/></g>`).join('');

const ROSE = `
<svg class="brand__svg" viewBox="-30 -30 60 92" overflow="visible" focusable="false">
  <path class="rose__stem" d="M0 14 C-4 34 5 50 0 60" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
  <path class="rose__leaf" d="M1 38 C10 28 24 29 30 33 C24 41 11 45 1 38 Z" fill="currentColor"/>
  <path class="rose__thorn" d="M-2 27 L-9 24 L-2 31 Z M3 49 L10 46 L3 53 Z" fill="currentColor"/>
  <g class="rose__bloom" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
    <g class="rose__outer">${ring('petal petal--outer', 5, 29, 18, 0)}</g>
    <g class="rose__mid">${ring('petal petal--mid', 5, 21, 13.5, 36)}</g>
    <circle class="rose__cup" r="11.5"/>
    <path class="rose__spiral" d="M0 -2 C3 -2.5 4.5 1.5 2 3.5 C-1.5 5.5 -5 2 -4.5 -2 C-4 -6.5 2.5 -8 5.5 -5 C9 -1.5 7.5 5.5 2 8" fill="none" stroke-width="1.8" stroke-linecap="round"/>
  </g>
  <g class="rose__falling"></g>
</svg>`;

export function initBrand() {
  const brand = document.querySelector('[data-brand]');
  if (!brand || brand.dataset.ready) return;
  brand.dataset.ready = '1';
  const gunSlot = brand.querySelector('.brand__gun');
  const roseSlot = brand.querySelector('.brand__rose');
  const word = brand.querySelector('.brand__word');
  const tag = brand.querySelector('.brand__tag');
  gunSlot.innerHTML = GUN;
  roseSlot.innerHTML = ROSE;

  // letters, for the reveal; the link's aria-label carries the name for screen readers
  const text = word.textContent;
  word.textContent = '';
  const chars = [...text].map((ch) => {
    const s = document.createElement('span');
    s.className = ch === ' ' ? 'brand__ch brand__ch--sp' : 'brand__ch';
    if (ch === 'N' || ch === "'") s.classList.add('brand__ch--n');
    s.textContent = ch;
    word.appendChild(s);
    return s;
  });

  if (reducedMotion) return; // static: everything already drawn at rest

  const gunSvg = gunSlot.querySelector('svg');
  const hammer = gunSlot.querySelector('.gun__hammer');
  const smoke = gunSlot.querySelector('.gun__smoke');
  const smokePuffs = smoke.querySelectorAll('circle');
  const stem = roseSlot.querySelector('.rose__stem');
  const leaf = roseSlot.querySelector('.rose__leaf');
  const thorns = roseSlot.querySelector('.rose__thorn');
  const outer = [...roseSlot.querySelectorAll('.petal--outer')];
  const mid = [...roseSlot.querySelectorAll('.petal--mid')];
  const cup = roseSlot.querySelector('.rose__cup');
  const spiral = roseSlot.querySelector('.rose__spiral');
  const falling = roseSlot.querySelector('.rose__falling');

  const stemLen = stem.getTotalLength();
  const spiralLen = spiral.getTotalLength();

  // ---- load: pistol twirls in, rose blooms ----
  const intro = gsap.timeline({ delay: 0.3, defaults: { ease: 'power3.out' } });
  intro
    .from(gunSvg, { rotation: -720, scale: 0.2, opacity: 0, transformOrigin: '62% 58%', duration: 1.15, ease: 'back.out(1.3)' }, 0)
    .from(chars, { yPercent: 115, opacity: 0, duration: 0.55, stagger: 0.035 }, 0.15)
    .fromTo(stem, { strokeDasharray: stemLen, strokeDashoffset: stemLen }, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut' }, 0.35)
    .from(thorns, { opacity: 0, duration: 0.3 }, 0.7)
    .from(leaf, { scale: 0, transformOrigin: '0% 50%', duration: 0.5, ease: 'back.out(2)' }, 0.75)
    .from(cup, { scale: 0, transformOrigin: '50% 50%', duration: 0.4, ease: 'back.out(2)' }, 0.85)
    .from(mid, { scale: 0, rotation: -40, transformOrigin: '50% 100%', duration: 0.5, stagger: 0.05, ease: 'back.out(1.8)' }, 0.95)
    .from(outer, { scale: 0.15, rotation: 30, opacity: 0, transformOrigin: '50% 100%', duration: 0.7, stagger: 0.06, ease: 'back.out(1.6)' }, 1.05)
    .fromTo(spiral, { strokeDasharray: spiralLen, strokeDashoffset: spiralLen }, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.out' }, 1.2)
    .from(tag, { clipPath: 'inset(0 100% 0 0)', duration: 0.6, ease: 'power2.inOut' }, 1.1)
    .add(() => gsap.set(gunSvg, { clearProps: 'transform' }));

  // ---- hover: cock + recoil + smoke; shed a petal ----
  let firing = false;
  const fire = () => {
    if (firing || intro.isActive()) return;
    firing = true;
    gsap.timeline({ onComplete: () => { firing = false; } })
      .to(hammer, { rotation: -28, transformOrigin: '37% 100%', duration: 0.14, ease: 'power2.out' })
      .to(hammer, { rotation: 6, transformOrigin: '37% 100%', duration: 0.06, ease: 'power4.in' }, '+=0.08')
      .addLabel('bang')
      .to(gunSvg, { rotation: 16, x: 3, transformOrigin: '62% 58%', duration: 0.07, ease: 'power2.out' }, 'bang')
      .to(gunSvg, { rotation: 0, x: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)' }, 'bang+=0.2')
      .set(smoke, { opacity: 1 }, 'bang')
      .fromTo(smokePuffs, { scale: 0.2, opacity: 0.85, x: 0, y: 0, transformOrigin: '50% 50%' },
        { scale: 2.2, x: 16, y: -10, duration: 1.2, stagger: 0.06, ease: 'power2.out' }, 'bang')
      .to(smokePuffs, { opacity: 0, duration: 0.7, stagger: 0.06, ease: 'power1.in' }, 'bang+=0.5')
      .to(hammer, { rotation: 0, transformOrigin: '37% 100%', duration: 0.3 }, 'bang+=0.3');
  };

  let shed = 0;
  let shedding = false;
  const shedPetal = () => {
    if (shedding || intro.isActive()) return;
    shedding = true;
    const src = outer[(shed++ * 2 + 1) % outer.length];
    const clone = src.parentNode.cloneNode(true);
    falling.appendChild(clone);
    gsap.set(src, { opacity: 0 });
    gsap.timeline({ onComplete: () => clone.remove() })
      .to(clone, { x: 10, y: 54, rotation: 150, transformOrigin: '50% 50%', duration: 1.4, ease: 'power1.in' })
      .to(clone, { opacity: 0, duration: 0.5 }, 0.9);
    gsap.fromTo(src, { opacity: 0, scale: 0 }, {
      opacity: 1, scale: 1, transformOrigin: '50% 100%', duration: 0.6, delay: 1.3, ease: 'back.out(1.8)',
      onComplete: () => { shedding = false; },
    });
  };

  const hover = () => { fire(); shedPetal(); };
  brand.addEventListener('mouseenter', hover);
  brand.addEventListener('focus', hover);
}
