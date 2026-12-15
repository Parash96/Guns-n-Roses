import { initBrand } from './brand.js';
import { initCursor } from './cursor.js';

// Fixed nav: a near-black blurred backdrop fades in once the page has scrolled,
// so the nav stays readable over whatever passes underneath it.
// Every page calls this, so it also starts the animated brand (src/lib/brand.js)
// and drives the emblem watermark's scroll parallax (body::before in main.css).
export function initNavBackdrop() {
  const nav = document.querySelector('[data-nav]');
  if (!nav) return;
  initBrand();
  initCursor(); // gun-and-roses cursor (fine pointers only)
  // the watermark's scroll parallax is a CSS scroll-driven animation (main.css): writing a
  // custom property on <html> every scroll frame restyled the whole page (~25 ms a frame)
  let scrolled = null;
  const update = () => {
    const s = window.scrollY > 24;
    if (s !== scrolled) { scrolled = s; nav.classList.toggle('is-scrolled', s); }
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
}
