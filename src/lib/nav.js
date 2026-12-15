import { initBrand } from './brand.js';
import { initCursor } from './cursor.js';
import { reducedMotion } from './env.js';

// Fixed nav: a near-black blurred backdrop fades in once the page has scrolled,
// so the nav stays readable over whatever passes underneath it.
// Every page calls this, so it also starts the animated brand (src/lib/brand.js)
// and drives the emblem watermark's scroll parallax (body::before in main.css).
export function initNavBackdrop() {
  const nav = document.querySelector('[data-nav]');
  if (!nav) return;
  initBrand();
  initCursor(); // gun-and-roses cursor (fine pointers only)
  const root = document.documentElement;
  const update = () => {
    nav.classList.toggle('is-scrolled', window.scrollY > 24);
    if (reducedMotion) return;
    const max = root.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    root.style.setProperty('--wm-shift', `${((0.5 - p) * 14).toFixed(2)}vh`);
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
}
