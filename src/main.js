// Home page: hero stage, slam chapters, marquee, member ring.
import '@fontsource/anton/400.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/main.css';
import { initSmooth, gsap, ScrollTrigger } from './lib/smooth.js';
import { initSplitFlap } from './lib/splitflap.js';
import { initSlams } from './lib/slam.js';
import { ampLeave, ampArrive, initExitTransitions } from './lib/transition.js';
import { initNavBackdrop } from './lib/nav.js';
import { reducedMotion, webglAvailable } from './lib/env.js';
import { members } from './data/members.js';
import { initFx } from './fx/index.js';

const memberUrl = (id) => `${import.meta.env.BASE_URL}member.html?id=${id}`;

const lenis = initSmooth();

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

// ---------- pinned chapters ----------
if (!reducedMotion) {
  document.querySelectorAll('[data-chapter]').forEach((ch) => {
    const pin = ch.querySelector('.chapter__pin');
    ScrollTrigger.create({ trigger: ch, start: 'top top', end: '+=70%', pin, pinSpacing: true });
    gsap.from(ch.querySelectorAll('.chapter__body p, .chapter__facts li, .btn'), {
      y: 40, opacity: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out',
      scrollTrigger: { trigger: ch, start: 'top 55%' },
    });
  });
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
  import('./three/stage.js').then(async ({ createStage }) => {
    const stage = await createStage(stageEl);
    ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', onUpdate: (s) => stage.setScroll(s.progress) });
  }).catch((err) => console.warn('Stage unavailable:', err));

  const ringEl = document.querySelector('[data-ring]');
  const nameEl = document.querySelector('[data-ring-name]');
  const roleEl = document.querySelector('[data-ring-role]');
  const liveEl = document.querySelector('[data-ring-live]');
  import('./three/ring.js').then(async ({ createRing }) => {
    const ring = await createRing(ringEl, {
      members,
      onFront: (m) => {
        nameEl.textContent = m.name;
        roleEl.textContent = `${m.role} · ${m.years}`;
        liveEl.textContent = `${m.name}, ${m.role}, at the front. Press Enter to read the story.`;
        roster.querySelectorAll('a').forEach((a) => a.setAttribute('aria-current', String(a.dataset.id === m.id)));
        if (!reducedMotion) gsap.fromTo([nameEl, roleEl], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.06, ease: 'power3.out' });
      },
      onOpen: (m) => ampLeave(memberUrl(m.id)),
    });
    // scrolling through the pinned band section spins the ring
    ScrollTrigger.create({
      trigger: '.band', start: 'top top', end: '+=120%', pin: '.band__pin',
      onUpdate: (self) => { if (!reducedMotion) ring.nudge(self.getVelocity() / 2200 * 0.25); },
    });
    ScrollTrigger.refresh();
    settleHash();
  }).catch((err) => console.warn('Ring unavailable:', err));
} else {
  document.querySelector('.band__hint').textContent = '3D is not available in this browser. Pick a member from the list below.';
}
