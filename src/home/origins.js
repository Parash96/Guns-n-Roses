// Origins: the Strip in 1985. Background: neon signs and xerox flyers on four
// layers that drift at different depths, under a flickering street light.
// Foreground: a slam headline with a scrambled year, words that brighten as you
// scroll, a big per-letter "Sunset Strip", the club photos sliding and masking in
// with parallax, and last the five (1987 crops, each a link to its member page)
// wiping in with their names scrambling into place, right above the band ring. Phones get shorter moves; reduced motion leaves everything still.
import { gsap, ScrollTrigger } from '../lib/smooth.js';
import { reducedMotion, isMobile } from '../lib/env.js';
import { slamLines, scrubWords, scramble, dropChars } from './text.js';

export function initOrigins(root) {
  if (!root) return;
  if (reducedMotion) { root.classList.add('is-still'); return; }

  // ---------- background: depth layers drift up and sideways with scroll ----------
  root.querySelectorAll('.origins__layer').forEach((layer) => {
    const d = +layer.dataset.depth || 0.5;
    gsap.fromTo(layer, { yPercent: d * 6 }, {
      yPercent: -d * (isMobile ? 14 : 24), xPercent: -d * (isMobile ? 6 : 10), ease: 'none',
      scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // ---------- headline ----------
  const title = root.querySelector('[data-o-slam]');
  const year = title.querySelector('.origins__year');
  const { tl } = slamLines(title, { start: 'top 80%' });
  tl.add(() => scramble(year, { duration: 0.6 }), 0.05);

  root.querySelectorAll('[data-scrub]').forEach((p) => scrubWords(p, { start: 'top 88%', end: isMobile ? 'bottom 55%' : 'bottom 50%' }));

  // ---------- the five ----------
  const cards = [...root.querySelectorAll('.five__card')];
  if (cards.length) {
    gsap.set(cards, { clipPath: 'inset(100% 0% 0% 0%)' });
    ScrollTrigger.create({
      trigger: root.querySelector('.five__list'), start: 'top 82%', once: true,
      onEnter: () => {
        // clear the clip once in, so the hover lift and focus ring are not cut off
        gsap.to(cards, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power4.inOut', stagger: 0.05, clearProps: 'clipPath' });
        cards.forEach((c, i) => scramble(c.querySelector('[data-scramble]'), { delay: 0.2 + i * 0.05, duration: 0.55 }));
      },
    });
    cards.forEach((c, i) => {
      gsap.fromTo(c.querySelector('img'), { yPercent: -6 }, {
        yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true },
      });
      if (!isMobile) gsap.fromTo(c, { y: (i % 2 ? 50 : -20) }, {
        y: (i % 2 ? -30 : 20), ease: 'none',
        scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }

  // ---------- big word ----------
  const big = root.querySelector('[data-drop]');
  if (big) {
    dropChars(big, { start: 'top 85%' });
    gsap.fromTo(big, { xPercent: 4 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: big, start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  // ---------- club photos: slide + mask in, image parallax inside the mask ----------
  root.querySelectorAll('[data-club]').forEach((club, i) => {
    const mask = club.querySelector('.club__mask');
    const img = mask.querySelector('img');
    const fromLeft = i % 2 === 0;
    const enter = { trigger: club, start: 'top 92%', end: 'top 40%', scrub: 0.8 };
    gsap.fromTo(mask, { clipPath: fromLeft ? 'inset(8% 100% 8% 0%)' : 'inset(8% 0% 8% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: enter });
    gsap.fromTo(club, { x: (fromLeft ? -1 : 1) * (isMobile ? 30 : 90), rotate: fromLeft ? -2 : 2 }, { x: 0, rotate: 0, ease: 'none', scrollTrigger: enter });
    gsap.fromTo(img, { yPercent: -9, scale: 1.2 }, {
      yPercent: 9, scale: 1.1, ease: 'none',
      scrollTrigger: { trigger: club, start: 'top bottom', end: 'bottom top', scrub: true },
    });
    const name = club.querySelector('.club__name');
    const rest = club.querySelectorAll('.club__where, .club__what, .club__credit');
    gsap.set(rest, { opacity: 0, y: 12 });
    ScrollTrigger.create({
      trigger: club, start: 'top 85%', once: true,
      onEnter: () => { scramble(name, { duration: 0.55 }); gsap.to(rest, { opacity: 1, y: 0, duration: 0.5, stagger: 0.04, delay: 0.1, ease: 'power3.out' }); },
    });
  });

  // ---------- facts ----------
  const facts = root.querySelector('.origins__facts');
  if (facts) {
    const items = facts.querySelectorAll('li');
    gsap.set(items, { opacity: 0, y: 30 });
    ScrollTrigger.create({
      trigger: facts, start: 'top 88%', once: true,
      onEnter: () => {
        gsap.to(items, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: 'power3.out' });
        facts.querySelectorAll('[data-scramble]').forEach((b, i) => scramble(b, { delay: 0.1 + i * 0.05, duration: 0.6 }));
      },
    });
  }
}
