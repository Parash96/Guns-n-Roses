// Home page: hero (the original five on the smoky stage, each face a link),
// Origins (ending on the five), member ring, albums teaser, marquee, flyers,
// Live, tour paper, the pit.
import '@fontsource/anton/400.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/main.css';
import './styles/home.css';
import { initSmooth, gsap, ScrollTrigger } from './lib/smooth.js';
import { initSplitFlap } from './lib/splitflap.js';
import { initSlams } from './lib/slam.js';
import { ampLeave, ampArrive, initExitTransitions } from './lib/transition.js';
import { initNavBackdrop } from './lib/nav.js';
import { reducedMotion, isMobile, webglAvailable } from './lib/env.js';
import { members } from './data/members.js';
import { initFx } from './fx/index.js';
import { initHero } from './home/hero.js';
import { initFaces } from './home/faces.js';
import { initOrigins } from './home/origins.js';
import { initLive } from './home/live.js';
import { initHeroArt } from './home/heroArt.js';
import { initHeroName } from './home/heroName.js';

const memberUrl = (id) => `${import.meta.env.BASE_URL}member.html?id=${id}`;

const lenis = initSmooth();
// pins (the band ring, the Live road) change the page height on every refresh: keep Lenis's limits in step
if (lenis) ScrollTrigger.addEventListener('refresh', () => lenis.resize());
// phones rotating: scenes listen to `resize`; re-measure the pins once the new size has settled
window.addEventListener('orientationchange', () => setTimeout(() => ScrollTrigger.refresh(), 300));

// Arriving with a hash (e.g. /#pit from another page): pinned sections change the
// layout after load, so land on the target again once the layout has settled.
function settleHash() {
  const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY;
  if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }); } // resize: pin spacers grew the page
  else window.scrollTo(0, y);
}
if (location.hash.length > 1) {
  // keep re-landing after each ScrollTrigger refresh until the user scrolls, or for 5 s at most
  // (pin spacers and lazy sections change the page height after load; re-land whenever it changes)
  const ro = new ResizeObserver(() => requestAnimationFrame(settleHash));
  const stop = () => { ro.disconnect(); ScrollTrigger.removeEventListener('refresh', settleHash); ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => window.removeEventListener(t, stop)); };
  ro.observe(document.body);
  ScrollTrigger.addEventListener('refresh', settleHash);
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => window.addEventListener(t, stop, { passive: true, once: true }));
  window.addEventListener('load', () => requestAnimationFrame(settleHash));
  setTimeout(stop, 5000);
}
initSplitFlap();
initSlams();
ampArrive();
initExitTransitions();
initNavBackdrop();
initFx(); // whammy gallery, tour paper, the pit, cursor smoke (all lazy)

// ---------- chapters ----------
initHero(document.querySelector('.hero'));
const faces = initFaces(document.querySelector('.hero'));
const heroName = initHeroName(document.querySelector('.hero')); // GUNS N' ROSES as type at first paint, until the 3D title is up
const heroArt = initHeroArt(document.querySelector('.hero')); // guns left, roses right: a layer over the stage, placed from the photo's rect
// the emblem watermark (body::before) stays off the hero photo; it fades in once the hero is half gone
// (root = the lower half of the viewport: hidden while the hero reaches below the middle)
new IntersectionObserver(([e]) => document.body.classList.toggle('wm-hide', e.isIntersecting), { rootMargin: '-50% 0px 0px 0px' })
  .observe(document.querySelector('.hero'));
initOrigins(document.querySelector('[data-origins]'));
initLive(document.querySelector('[data-live]'));

// after the hero entrance, when the browser is idle (or at the latest after `timeout` ms)
const whenIdle = (fn, timeout = 1500) => heroArt.done.then(() => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout }) : setTimeout(fn, 200)));

// ---------- albums teaser (built separately as src/home-albums.js; optional here) ----------
{
  const el = document.querySelector('[data-home-albums]');
  const m = import.meta.glob('./home-albums.js');
  const load = m['./home-albums.js'];
  // mounted at once when it is near (a deep link), else once the hero has settled
  let mounted = false;
  const mount = () => {
    if (mounted) return;
    mounted = true;
    near.disconnect();
    load().then((mod) => mod.mountHomeAlbums(el)).then(() => ScrollTrigger.refresh()).catch((err) => console.warn('Albums teaser unavailable:', err));
  };
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) mount(); }, { rootMargin: '150% 0px' });
  if (el && load) { near.observe(el); whenIdle(mount); }
}

// ---------- marquee: endless loop, sped up by scroll velocity ----------
document.querySelectorAll('[data-marquee]').forEach((row, i) => {
  row.innerHTML += row.innerHTML; // two copies for a seamless loop
  if (reducedMotion) return;
  const dir = row.classList.contains('marquee__row--rev') ? 1 : -1;
  const loop = gsap.fromTo(row, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, duration: 38 + i * 6, ease: 'none', repeat: -1 });
  ScrollTrigger.create({
    trigger: row, start: 'top bottom', end: 'bottom top',
    onUpdate: (self) => {
      const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 400, 5);
      gsap.to(loop, { timeScale: boost, duration: 0.2, overwrite: true, onComplete: () => gsap.to(loop, { timeScale: 1, duration: 1.2 }) });
    },
  });
});

// ---------- roster (text alternative + direct links) ----------
const roster = document.querySelector('[data-roster]');
roster.innerHTML = members.map((m) => `<li><a href="${memberUrl(m.id)}" data-id="${m.id}">${m.name}<span class="visually-hidden">, ${m.role}</span></a></li>`).join('');
roster.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  ampLeave(a.href);
});

// ---------- 3D ----------
const canWebGL = webglAvailable();
if (canWebGL) {
  const stageEl = document.querySelector('[data-stage]');
  // The <picture> photo and the DOM title carry the first paint while the guns and roses
  // enter; the WebGL stage is built after the entrance (so the two never fight for the main
  // thread) and crossfades in once its photo is up. three.js downloads meanwhile.
  const stageMod = import('./three/stage.js');
  Promise.all([stageMod, heroArt.done]).then(async ([{ createStage }]) => {
    const photo = `${import.meta.env.BASE_URL}photos/${isMobile ? 'band-1987-960' : 'band-1987'}.webp`;
    const stage = await createStage(stageEl, {
      photo,
      onPhotoRect: (r) => { faces.setRect(r); heroArt.setRect(r); },
      onTitleRect: (r) => heroName.setRect(r),
    });
    stage.photoReady.then(() => document.querySelector('.hero').classList.add('hero--gl'));
    ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', onUpdate: (s) => { stage.setScroll(s.progress); faces.setScroll(s.progress); } });
  }).catch((err) => console.warn('Stage unavailable:', err));

  const ringEl = document.querySelector('[data-ring]');
  const nameEl = document.querySelector('[data-ring-name]');
  const roleEl = document.querySelector('[data-ring-role]');
  const liveEl = document.querySelector('[data-ring-live]');
  // the pin exists from the start (so the page height never jumps mid-scroll); the ring is
  // built lazily: once the hero has settled, or as soon as the band section comes near
  let ring = null;
  ScrollTrigger.create({
    trigger: '.band', start: 'top top', end: '+=120%', pin: '.band__pin', refreshPriority: 1, // sits above the Live pin
    onUpdate: (self) => { if (ring && !reducedMotion) ring.nudge(self.getVelocity() / 2200 * 0.25); },
  });
  let ringStarted = false;
  const buildRing = () => {
    if (ringStarted) return;
    ringStarted = true;
    ringNear.disconnect();
    import('./three/ring.js').then(async ({ createRing }) => {
    ring = await createRing(ringEl, {
      members,
      onFront: (m) => {
        nameEl.textContent = m.name;
        roleEl.textContent = `${m.role} · ${m.years}`;
        liveEl.textContent = `${m.name}, ${m.role}, at the front. Press Enter to read the story.`;
        roster.querySelectorAll('a').forEach((a) => a.setAttribute('aria-current', String(a.dataset.id === m.id)));
        if (!reducedMotion) gsap.fromTo([nameEl, roleEl], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.04, ease: 'power3.out' });
      },
      onOpen: (m) => ampLeave(memberUrl(m.id)),
    });
  }).catch((err) => console.warn('Ring unavailable:', err));
  };
  const ringNear = new IntersectionObserver(([e]) => { if (e.isIntersecting) buildRing(); }, { rootMargin: '100% 0px' });
  ringNear.observe(ringEl);
  whenIdle(buildRing, 3000);
} else {
  document.querySelector('.band__hint').textContent = '3D is not available in this browser. Pick a member from the list below.';
}
