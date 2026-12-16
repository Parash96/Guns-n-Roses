// Live: stadium light beams that sweep and breathe, a sea of crowd lights, a
// per-letter "LIVE", a slam headline, words that brighten with scroll, and the
// road: live photos from 1993 to 2025. On desktop the road is a pinned strip that
// scrolls sideways; on phones it is a simple stack.
//
// Strobe safety: nothing flashes. The beams dim and recover at most about once a
// second (smooth fades, never full on/off), and each crowd light pulses slower
// than once a second. Reduced motion draws one still frame.
import { gsap, ScrollTrigger } from '../lib/smooth.js';
import { reducedMotion, isMobile, lite } from '../lib/env.js';
import { lazyEffect, onScreen } from '../fx/lazy.js';
import { slamLines, scrubWords, scramble, dropChars } from './text.js';

export function initLive(root) {
  if (!root) return;
  const crowd = root.querySelector('[data-crowd]');
  if (crowd) lazyEffect(crowd, () => createCrowd(crowd, { count: lite ? 90 : 260, still: reducedMotion }), { near: '40% 0px', far: '150% 0px' });
  if (reducedMotion) { root.classList.add('is-still'); return; }

  // ---------- beams: slow sweeps + a gentle, strobe-safe breathing ----------
  root.querySelectorAll('.beams i').forEach((beam, i) => {
    const base = (i - 3) * 9;
    gsap.fromTo(beam, { rotate: base - 10 }, {
      rotate: base + 10, duration: gsap.utils.random(4.5, 8), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: -i * 1.3,
    });
    gsap.to(beam, {
      opacity: () => gsap.utils.random(0.45, 1), duration: () => gsap.utils.random(0.9, 2.2),
      ease: 'sine.inOut', repeat: -1, repeatRefresh: true,
    });
  });
  // beams swing a little wider while the section scrolls by
  gsap.fromTo(root.querySelector('.beams'), { rotate: -4 }, {
    rotate: 4, ease: 'none', scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: true },
  });

  // ---------- type ----------
  const word = root.querySelector('[data-drop]');
  if (word) dropChars(word, { start: 'top 85%' });
  slamLines(root.querySelector('[data-l-slam]'), { start: 'top 80%' });
  root.querySelectorAll('[data-scrub]').forEach((p) => scrubWords(p, { start: 'top 88%', end: 'bottom 55%' }));

  // ---------- the road ----------
  const road = root.querySelector('[data-road]');
  const track = road.querySelector('.road__track');
  const gigs = [...track.children];
  if (!isMobile && window.innerWidth > 820) {
    road.classList.add('is-pinned');
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const slide = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: road, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
    });
    gigs.forEach((g) => {
      const img = g.querySelector('img');
      gsap.fromTo(img, { xPercent: -7 }, {
        xPercent: 7, ease: 'none',
        scrollTrigger: { trigger: g, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true },
      });
      const cap = g.querySelectorAll('.gig__where, .gig__what, small');
      gsap.set(cap, { opacity: 0, y: 14 });
      ScrollTrigger.create({
        trigger: g, containerAnimation: slide, start: 'left 85%', once: true,
        onEnter: () => { scramble(g.querySelector('.gig__year'), { duration: 0.7 }); gsap.to(cap, { opacity: 1, y: 0, duration: 0.5, stagger: 0.04, ease: 'power3.out' }); },
      });
    });
  } else {
    gigs.forEach((g) => {
      const box = g.querySelector('.gig__img');
      gsap.fromTo(box, { clipPath: 'inset(0% 0% 100% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
        scrollTrigger: { trigger: g, start: 'top 92%', end: 'top 55%', scrub: 0.6 },
      });
      ScrollTrigger.create({ trigger: g, start: 'top 70%', once: true, onEnter: () => scramble(g.querySelector('.gig__year'), { duration: 0.7 }) });
    });
  }
}

/** Phone screens and lighters held up in the dark: soft dots that sway and pulse slowly. */
function createCrowd(canvas, { count, still }) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const vis = onScreen(canvas);
  // one pre-drawn glow sprite per colour
  const sprite = (rgb) => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grd.addColorStop(0, `rgba(${rgb},1)`); grd.addColorStop(0.25, `rgba(${rgb},.55)`); grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
    return c;
  };
  const sprites = [sprite('233,225,208'), sprite('190,210,255'), sprite('255,170,90'), sprite('224,30,38')];
  const lights = Array.from({ length: count }, () => {
    const depth = Math.random();
    return {
      x: Math.random(), y: 0.42 + Math.pow(Math.random(), 0.7) * 0.58, depth,
      size: 5 + depth * 15, sprite: sprites[Math.random() < 0.55 ? 0 : Math.random() < 0.5 ? 1 : Math.random() < 0.7 ? 2 : 3],
      hz: 0.15 + Math.random() * 0.6, // slower than once a second: a pulse, never a flash
      phase: Math.random() * Math.PI * 2, sway: 0.002 + Math.random() * 0.008,
    };
  }).sort((a, b) => a.depth - b.depth);

  let w = 0, h = 0;
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (still) draw(1.7);
  };
  const draw = (t) => {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * l.hz * Math.PI * 2 + l.phase));
      const x = (l.x + Math.sin(t * 0.5 + l.phase) * l.sway) * w;
      const y = l.y * h + Math.cos(t * 0.7 + l.phase) * 3;
      ctx.globalAlpha = a * (0.35 + l.depth * 0.65);
      ctx.drawImage(l.sprite, x - l.size / 2, y - l.size / 2, l.size, l.size);
    }
    ctx.globalAlpha = 1;
  };
  resize();
  window.addEventListener('resize', resize);
  let raf = 0;
  if (!still) {
    const loop = (ms) => { raf = requestAnimationFrame(loop); if (vis.visible && !document.hidden) draw(ms / 1000); };
    raf = requestAnimationFrame(loop);
  }
  return {
    dispose() { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); vis.disconnect(); ctx.clearRect(0, 0, w, h); },
  };
}
