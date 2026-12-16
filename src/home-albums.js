// Home page teaser: a compact carousel of the 3D album drums (src/three/cylinders.js).
// The carousel turns with scroll; each drum links to albums.html#era-<id>.
// three.js loads only when the section nears the viewport, and the scene is disposed
// once it is far away again. Usage: mountHomeAlbums(document.querySelector('[data-home-albums]')).
import './styles/home-albums.css';
import { ScrollTrigger } from './lib/smooth.js';
import { ampLeave } from './lib/transition.js';
import { reducedMotion, isMobile, lite, webglAvailable } from './lib/env.js';
import { lazyEffect } from './fx/lazy.js';
import { eras } from './data/albums.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eraUrl = (e) => `${import.meta.env.BASE_URL}albums.html#era-${e.id}`;

/** @param {HTMLElement} el  the `<section data-home-albums>` placed on the home page */
export function mountHomeAlbums(el) {
  if (!el || el.dataset.mounted) return null;
  el.dataset.mounted = '1';
  el.classList.add('ha');
  if (!el.hasAttribute('aria-labelledby')) el.setAttribute('aria-labelledby', 'ha-title');
  const N = eras.length;
  const scrolls = !reducedMotion;
  if (scrolls) el.classList.add('ha--scroll');

  el.innerHTML = `
    <div class="ha__track">
      <div class="ha__sticky">
        <header class="ha__head">
          <p class="chapter__num">02b / The records · 1987 → 2025</p>
          <h2 class="ha__title" id="ha-title"><span>Seven eras.</span> <span>Pick a record.</span></h2>
          <a class="ha__all" href="${import.meta.env.BASE_URL}albums.html">All albums <span aria-hidden="true">→</span></a>
        </header>
        <div class="ha__stage" role="img" aria-label="Fan-made 3D drums, one for each Guns N' Roses record era, turning as you scroll. Each is wrapped in its own original art with the title, year and track titles."></div>
        <p class="ha__now" aria-hidden="true"><b data-now-n>01</b> <span data-now-t>${esc(eras[0].title)}</span> <i data-now-y>${esc(eras[0].year)}</i></p>
        <ol class="ha__list" aria-label="The records">
          ${eras.map((e, i) => `<li><a href="${eraUrl(e)}" data-i="${i}"><b>${esc(e.year)}</b> ${esc(e.short)}</a></li>`).join('')}
        </ol>
      </div>
    </div>`;

  const stage = el.querySelector('.ha__stage');
  const links = [...el.querySelectorAll('.ha__list a')];
  const nowN = el.querySelector('[data-now-n]');
  const nowT = el.querySelector('[data-now-t]');
  const nowY = el.querySelector('[data-now-y]');

  let shown = -1;
  const show = (i) => {
    if (i === shown || i < 0) return;
    shown = i;
    nowN.textContent = String(i + 1).padStart(2, '0');
    nowT.textContent = eras[i].title;
    nowY.textContent = eras[i].year;
    links.forEach((a, j) => a.classList.toggle('is-on', j === i));
  };

  // scroll → float era index (the section is tall and its stage sticks while you scroll through)
  let progress = 0;
  let drums = null;
  const START = reducedMotion ? 3 : 0; // static view: centre the middle record so all of them show
  const floatIndex = () => (scrolls ? progress * (N - 1) : START);
  let st = null;
  if (scrolls) {
    st = ScrollTrigger.create({
      trigger: el.querySelector('.ha__track'), start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => {
        progress = self.progress;
        drums?.setProgress(floatIndex());
        if (!drums || drums.hover < 0) show(Math.round(floatIndex()));
      },
    });
  }
  show(Math.round(floatIndex()));

  let lazy = null;
  if (webglAvailable()) {
    lazy = lazyEffect(stage, async () => {
      const { createCylinders } = await import('./three/cylinders.js');
      const inst = await createCylinders(stage, {
        eras,
        arc: isMobile
          ? { step: 0.62, rx: 2.4, rz: 3, reach: 1.15 }
          : reducedMotion
            ? { step: 0.4, rx: 6.2, rz: 4.4, reach: 3.3, fit: 3 } // static: all seven in view
            : { step: 0.5, rx: 4.6, rz: 4.4, reach: 2.6 },
        // phones: bigger drums, the neighbours may run off the screen edges
        layout: isMobile ? (w, h) => ({ cx: w / 2, cy: h / 2, unit: Math.min(h / 3.8, w / 3.1) }) : undefined,
        onPick: (i) => ampLeave(eraUrl(eras[i])),
        onHover: (i) => show(i >= 0 ? i : Math.round(floatIndex())),
      });
      inst.snap(floatIndex());
      drums = inst;
      el.classList.add('is-3d');
      return {
        dispose() {
          if (drums === inst) drums = null;
          el.classList.remove('is-3d');
          inst.dispose();
        },
      };
    }, { near: '60% 0px', far: '180% 0px', idleStart: () => lite && !isMobile && !reducedMotion });
  }

  return {
    get drums() { return drums; },
    dispose() { st?.kill(); lazy?.instance?.dispose(); },
  };
}
