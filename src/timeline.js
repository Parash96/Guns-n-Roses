// Timeline page: a horizontal line scrubbed by vertical scroll, a split-flap year counter,
// filter chips and keyboard access. Data in src/data/timeline.js.
import '@fontsource/anton/400.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/main.css';
import './styles/timeline.css';
import { initSmooth, gsap, ScrollTrigger } from './lib/smooth.js';
import { initSplitFlap } from './lib/splitflap.js';
import { initSlams } from './lib/slam.js';
import { ampLeave, ampArrive } from './lib/transition.js';
import { reducedMotion } from './lib/env.js';
import { entries, categories } from './data/timeline.js';
import { byId as memberById } from './data/members.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const memberUrl = (id) => `${import.meta.env.BASE_URL}member.html?id=${id}`;
const catLabel = Object.fromEntries(categories.map((c) => [c.id, c.label]));
/** "{slash|Slash}" → link to the member page (only for members that have one). */
const linkMembers = (text) => esc(text).replace(/\{([a-z]+)\|([^}]+)\}/g, (_, id, name) =>
  (memberById[id] ? `<a class="tl-member" href="${memberUrl(id)}">${name}</a>` : name));

const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
const yearOf = (e) => e.date.slice(0, 4);

// ---------- markup ----------
const track = document.querySelector('[data-track]');
let lastYear = '';
track.innerHTML = sorted.map((e, i) => {
  const y = yearOf(e);
  const newYear = y !== lastYear;
  lastYear = y;
  return `
  <li class="tl-item tl-item--${e.cat}${newYear ? ' tl-item--newyear' : ''}" data-cat="${e.cat}" data-year="${y}">
    ${newYear ? `<span class="tl-item__year" aria-hidden="true">${y}</span>` : ''}
    <article class="tl-entry" tabindex="0" aria-labelledby="tl-e${i}" aria-describedby="tl-e${i}-when">
      <p class="tl-entry__meta"><time id="tl-e${i}-when" datetime="${e.date}">${esc(e.when)}</time><span class="tl-tag">${catLabel[e.cat]}</span></p>
      <h3 id="tl-e${i}">${esc(e.title)}</h3>
      <p class="tl-entry__text">${linkMembers(e.text)}</p>
      <p class="tl-entry__src">Source: <a href="${esc(e.source.url)}" target="_blank" rel="noopener">${esc(e.source.label)}</a>${e.also ? ` · <a href="${esc(e.also.url)}" target="_blank" rel="noopener">${esc(e.also.label)}</a>` : ''}</p>
      ${e.album ? `<a class="tl-entry__album" href="/albums.html#era-${e.album}">On the albums page →</a>` : ''}
    </article>
  </li>`;
}).join('');

const filtersEl = document.querySelector('[data-filters]');
filtersEl.innerHTML = [{ id: 'all', label: 'All' }, ...categories].map((c) =>
  `<button type="button" class="chip chip--${c.id}" data-filter="${c.id}" aria-pressed="${c.id === 'all'}">${c.label}<small>${c.id === 'all' ? sorted.length : sorted.filter((e) => e.cat === c.id).length}</small></button>`).join('');

const seen = new Map();
sorted.forEach((e) => [e.source, e.also].filter(Boolean).forEach((s) => seen.set(s.url, s.label)));
document.querySelector('[data-sources]').innerHTML = [...seen].map(([url, label]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a></li>`).join('');

// ---------- split-flap year counter ----------
const yearEl = document.querySelector('[data-year]');
yearEl.innerHTML = [0, 1, 2, 3].map(() => '<span class="flapd"><span>0</span></span>').join('');
const cells = [...yearEl.querySelectorAll('.flapd > span')];
let shownYear = '';
function showYear(y) {
  if (y === shownYear) return;
  const prev = shownYear || '0000';
  shownYear = y;
  yearEl.setAttribute('data-value', y);
  [...y].forEach((d, i) => {
    const inner = cells[i];
    if (prev[i] === d && inner.textContent === d) return;
    gsap.killTweensOf(inner);
    if (reducedMotion) { inner.textContent = d; return; }
    const tl = gsap.timeline({ delay: i * 0.04 });
    const flips = 2 + ((Math.random() * 2) | 0);
    for (let f = 0; f < flips; f++) {
      tl.to(inner, { rotateX: -90, duration: 0.05, ease: 'none' })
        .add(() => { inner.textContent = String((Number(inner.textContent) + 1 + f) % 10); })
        .set(inner, { rotateX: 90 })
        .to(inner, { rotateX: 0, duration: 0.05, ease: 'none' });
    }
    tl.to(inner, { rotateX: -90, duration: 0.05 })
      .add(() => { inner.textContent = d; })
      .set(inner, { rotateX: 90 })
      .to(inner, { rotateX: 0, duration: 0.12, ease: 'back.out(3)' });
  });
}

// ---------- page chrome ----------
const lenis = initSmooth();
initSplitFlap();
initSlams();
ampArrive();
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[href]');
  if (!a || a.target === '_blank' || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
  ev.preventDefault();
  ampLeave(url.href);
});

// ---------- scrub ----------
const section = document.querySelector('[data-tl]');
const pin = document.querySelector('[data-pin]');
const viewport = document.querySelector('[data-viewport]');
const progressEl = document.querySelector('[data-progress]');
const live = document.querySelector('[data-live]');
const items = [...track.querySelectorAll('.tl-item')];
const visibleItems = () => items.filter((li) => !li.hidden);
let current = null;

const horizontal = !reducedMotion;
section.classList.toggle('tl--static', !horizontal);
const maxX = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

function setCurrent(li) {
  if (!li || li === current) return;
  current?.classList.remove('is-current');
  current = li;
  li.classList.add('is-current');
  showYear(li.dataset.year);
}

// the browser may scroll the clipped viewport when focus lands off screen: keep it at 0
viewport.addEventListener('scroll', () => { viewport.scrollLeft = 0; viewport.scrollTop = 0; });

let st = null;
let x = 0;
function nearestToCentre() {
  const centre = x + viewport.clientWidth * 0.45;
  let best = null;
  let bestD = Infinity;
  for (const li of visibleItems()) {
    const d = Math.abs(li.offsetLeft + li.offsetWidth / 2 - centre);
    if (d < bestD) { bestD = d; best = li; }
  }
  return best;
}

const snapPoints = () => {
  const m = maxX();
  if (!m) return [0];
  return [0, ...visibleItems().map((li) => Math.min(1, Math.max(0, (li.offsetLeft + li.offsetWidth / 2 - viewport.clientWidth * 0.45) / m))), 1];
};

if (horizontal) {
  const setX = gsap.quickSetter(track, 'x', 'px');
  st = ScrollTrigger.create({
    trigger: section, start: 'top top', end: () => `+=${maxX() * 1.15 + 1}`,
    pin, pinSpacing: true, invalidateOnRefresh: true,
    // settle with one entry in the middle of the line
    snap: { snapTo: (v) => snapPoints().reduce((best, p) => (Math.abs(p - v) < Math.abs(best - v) ? p : best), v), duration: { min: 0.2, max: 0.6 }, delay: 0.15, ease: 'power2.out' },
    onUpdate: (self) => {
      x = self.progress * maxX();
      setX(-x);
      progressEl.style.transform = `scaleX(${self.progress})`;
      setCurrent(nearestToCentre());
    },
  });
} else {
  items.forEach((li) => ScrollTrigger.create({ trigger: li, start: 'top 60%', end: 'bottom 60%', onToggle: (s) => s.isActive && setCurrent(li) }));
}
setCurrent(visibleItems()[0]);

/** Scroll the page so this entry sits in the middle of the line. */
function bringIntoView(li, { instant = false } = {}) {
  if (!horizontal) {
    li.scrollIntoView({ block: 'center', behavior: instant ? 'auto' : 'smooth' });
    return;
  }
  const m = maxX();
  const target = Math.min(m, Math.max(0, li.offsetLeft + li.offsetWidth / 2 - viewport.clientWidth * 0.45));
  const y = st.start + (m ? target / m : 0) * (st.end - st.start);
  if (lenis) lenis.scrollTo(y, { immediate: instant, duration: 0.9, force: true });
  else window.scrollTo(0, y);
}

// keyboard: arrows move along the line, Home/End jump to the ends
track.addEventListener('keydown', (ev) => {
  const entry = ev.target.closest('.tl-entry');
  if (!entry || ev.target !== entry) return;
  const list = visibleItems();
  const i = list.indexOf(entry.parentElement);
  let next = null;
  if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') next = list[i + 1];
  else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') next = list[i - 1];
  else if (ev.key === 'Home') next = list[0];
  else if (ev.key === 'End') next = list[list.length - 1];
  else return;
  ev.preventDefault();
  if (!next) return;
  next.querySelector('.tl-entry').focus({ preventScroll: true });
  bringIntoView(next);
});
// Tab into an entry (or a link inside it) that is off screen: bring it on screen
track.addEventListener('focusin', (ev) => {
  const li = ev.target.closest('.tl-item');
  if (!li) return;
  const left = li.offsetLeft - x;
  if (!horizontal || left < 0 || left + li.offsetWidth > viewport.clientWidth) bringIntoView(li, { instant: ev.target.matches('a') });
});

// ---------- filters ----------
filtersEl.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-filter]');
  if (!btn) return;
  const f = btn.dataset.filter;
  filtersEl.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  section.dataset.filter = f;
  let lastY = '';
  items.forEach((li) => {
    li.hidden = f !== 'all' && li.dataset.cat !== f;
    if (li.hidden) return;
    li.classList.toggle('tl-item--newyear', li.dataset.year !== lastY);
    li.querySelector('.tl-item__year')?.remove();
    if (li.dataset.year !== lastY) li.insertAdjacentHTML('afterbegin', `<span class="tl-item__year" aria-hidden="true">${li.dataset.year}</span>`);
    lastY = li.dataset.year;
  });
  const shown = visibleItems();
  live.textContent = `${shown.length} ${f === 'all' ? 'entries' : `${btn.firstChild.textContent} entries`} shown.`;
  if (!reducedMotion) gsap.fromTo(shown.map((li) => li.querySelector('.tl-entry')), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.02, ease: 'power3.out' });
  ScrollTrigger.refresh();
  current?.classList.remove('is-current');
  current = null;
  if (horizontal) {
    // stay inside the line, back at its start
    if (window.scrollY > st.start) { if (lenis) lenis.scrollTo(st.start, { immediate: true, force: true }); else window.scrollTo(0, st.start); }
    x = 0;
    gsap.set(track, { x: 0 });
    progressEl.style.transform = 'scaleX(0)';
  }
  setCurrent(shown[0]);
});

if (!reducedMotion) {
  gsap.from('.tl-intro__body', { y: 30, opacity: 0, duration: 0.8, delay: 0.4, ease: 'power3.out' });
}
