// Hero copy entrance: the kicker fades up and the tagline slams in on load
// (it sits low in the frame, so a scroll trigger would never fire).
import { gsap } from '../lib/smooth.js';
import { reducedMotion } from '../lib/env.js';
import { slamLines } from './text.js';

export function initHero(hero) {
  if (!hero) return;
  const lede = hero.querySelector('[data-hero-slam]');
  const kicker = hero.querySelector('.kicker');
  if (reducedMotion || !lede) return;
  const { tl } = slamLines(lede, { trigger: null, stagger: 0.05 });
  gsap.from(kicker, { opacity: 0, y: 10, duration: 0.5, delay: 0.15, ease: 'power3.out' });
  gsap.delayedCall(0.25, () => tl.play());
}
