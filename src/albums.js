// Albums page: one pinned room per era, a carousel of 3D album drums (src/three/cylinders.js)
// that turns with scroll, a warp between eras, and official Spotify players that load only after
// a click. Without WebGL each room falls back to its CSS vinyl.
import '@fontsource/anton/400.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/main.css';
import './styles/albums.css';
import { initSmooth, gsap, ScrollTrigger } from './lib/smooth.js';
import { initSplitFlap } from './lib/splitflap.js';
import { initSlams } from './lib/slam.js';
import { ampArrive, initExitTransitions } from './lib/transition.js';
import { initNavBackdrop } from './lib/nav.js';
import { reducedMotion, isMobile, webglAvailable } from './lib/env.js';
import { eras, spotifyUrl, spotifyEmbed, artist } from './data/albums.js';
import { byId as memberById } from './data/members.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const memberUrl = (id) => `${import.meta.env.BASE_URL}member.html?id=${id}`;
const ART_NUM = { appetite: '87', lies: '88', uyi1: 'I', uyi2: 'II', spaghetti: '93', chinese: '08', singles: '21' };
const SHORT_YEAR = { appetite: '87', lies: '88', uyi1: '91·I', uyi2: '91·II', spaghetti: '93', chinese: '08', singles: '21+' };

// ---------- markup ----------
const deck = document.querySelector('[data-deck]');
const dotsEl = document.querySelector('[data-dots]');
const indexEl = document.querySelector('[data-index]');
const filtersEl = document.querySelector('[data-filters]');

const lineupHtml = (e) => e.lineup.map((name, i) => {
  const id = e.lineupIds?.[i];
  return id && memberById[id] ? `<a href="${memberUrl(id)}" data-internal>${esc(name)}</a>` : `<span>${esc(name)}</span>`;
}).join('<i aria-hidden="true"> · </i>');

let rnI = 0;
const ransom = (title) => title.split(' ').map((word) => `<span class="rn-w" aria-hidden="true">${[...word].map((ch) => {
  rnI += 1;
  return `<span class="rn rn-${(rnI * 7 + ch.charCodeAt(0)) % 5}">${esc(ch)}</span>`;
}).join('')}</span>`).join('<span class="rn-sp" aria-hidden="true"> </span>');

const playerHtml = (e) => `
  <div class="era__player" data-player>
    <div class="player__slot" data-slot></div>
    <div class="player__ctl">
      ${e.singles ? '' : `<button type="button" class="player__btn" data-play="${e.spotify.type}:${e.spotify.id}" data-title="${esc(e.title)}">
        <span class="player__icon" aria-hidden="true">▶</span> Play on Spotify</button>`}
      <a class="player__open" href="${spotifyUrl(e.spotify)}" target="_blank" rel="noopener">${e.singles ? 'Artist page on Spotify' : 'Open in Spotify'} ↗</a>
    </div>
    <p class="player__note">Loads Spotify's own player, which may set cookies.</p>
  </div>`;

const sideHtml = (e) => e.singles
  ? `<div class="era__tracks era__tracks--singles">
      <h3>Singles</h3>
      <ol>${e.singles.map((s) => `
        <li><time datetime="${s.date}">${esc(s.dateLabel)}</time><b>${esc(s.title)}</b>
          <button type="button" class="single__play" data-play="${s.spotify.type}:${s.spotify.id}" data-title="${esc(s.title)}" aria-label="Play ${esc(s.title)} on Spotify">▶ Play</button></li>`).join('')}
      </ol></div>`
  : `<div class="era__tracks">
      <h3>Track list <small>${e.tracks.length} songs</small></h3>
      <ol>${e.tracks.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>`;

deck.innerHTML = eras.map((e, i) => `
  <article class="era era--${e.id}" id="era-${e.id}" data-era="${i}" aria-labelledby="era-${e.id}-title">
    <div class="era__art" aria-hidden="true">
      <i class="art-num">${ART_NUM[e.id]}</i><i class="art-a"></i><i class="art-b"></i><i class="art-c"></i>
    </div>
    <div class="era__inner">
      <div class="era__copy">
        <p class="era__kicker">${String(i + 1).padStart(2, '0')} / ${esc(e.kind)}</p>
        <h2 class="era__title" id="era-${e.id}-title">${e.id === 'spaghetti' ? `<span class="visually-hidden">${esc(e.title)}</span>${ransom(e.title)}` : esc(e.title)}</h2>
        <dl class="era__meta">
          <div><dt>Released</dt><dd><time datetime="${e.date}">${esc(e.dateLabel)}</time></dd></div>
          <div><dt>Line-up</dt><dd class="era__lineup">${lineupHtml(e)}${e.lineupNote ? `<small>${esc(e.lineupNote)}</small>` : ''}</dd></div>
        </dl>
        <div class="era__words">${e.words.map((w) => `<p>${esc(w)}</p>`).join('')}</div>
        ${playerHtml(e)}
      </div>
      <div class="era__side">
        <div class="era__drum" aria-hidden="true">
          <div class="vinyl">
            <div class="vinyl__disc"><div class="vinyl__label"><span>${esc(e.label.top)}</span><b>${esc(e.label.mid)}</b><span>${esc(e.label.bottom)}</span></div></div>
            <div class="vinyl__sheen"></div>
            <div class="vinyl__arm"><i></i></div>
          </div>
        </div>
        ${sideHtml(e)}
      </div>
    </div>
  </article>`).join('');

dotsEl.innerHTML = `<ol>${eras.map((e, i) => `<li><button type="button" data-go="${i}" aria-label="${esc(e.title)}, ${esc(e.year)}"><b>${SHORT_YEAR[e.id]}</b><span>${esc(e.short)}</span></button></li>`).join('')}</ol>`;
indexEl.innerHTML = eras.map((e, i) => `<li><a href="#era-${e.id}" data-go="${i}"><b>${esc(e.year)}</b> ${esc(e.short)}</a></li>`).join('');

document.querySelector('[data-sources]').innerHTML = eras.map((e) => `
  <div><h3>${esc(e.title)}</h3><ul>${e.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join('')}
    <li><a href="${spotifyUrl(e.spotify)}" target="_blank" rel="noopener">Spotify: ${esc(e.singles ? 'ABSUЯD single' : e.title)}</a></li></ul></div>`).join('')
  + `<div><h3>Artist</h3><ul><li><a href="${artist.spotify}" target="_blank" rel="noopener">Guns N' Roses on Spotify</a></li></ul></div>`;

// one displacement filter per era, for the warp
filtersEl.innerHTML = `<defs>${eras.map((e, i) => `
  <filter id="warp-${e.id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.004 0.03" numOctaves="2" seed="${i + 3}" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/>
  </filter>`).join('')}</defs>`;

// ---------- players: nothing from Spotify loads before this click ----------
deck.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-play]');
  if (!btn) return;
  const [type, id] = btn.dataset.play.split(':');
  const player = btn.closest('.era').querySelector('[data-player]');
  const slot = player.querySelector('[data-slot]');
  let frame = slot.querySelector('iframe');
  const src = spotifyEmbed({ type, id });
  if (!frame) {
    frame = document.createElement('iframe');
    frame.width = '100%';
    frame.height = '152';
    frame.setAttribute('frameborder', '0');
    frame.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture');
    frame.setAttribute('loading', 'eager');
    slot.appendChild(frame);
  }
  frame.title = `Spotify player: ${btn.dataset.title}`;
  frame.src = src;
  player.classList.add('is-loaded');
  btn.closest('.era').querySelectorAll('[data-play]').forEach((b) => b.removeAttribute('aria-current'));
  btn.setAttribute('aria-current', 'true');
  if (!btn.classList.contains('single__play')) btn.remove();
  if (!reducedMotion) gsap.from(slot, { height: 0, opacity: 0, duration: 0.5, ease: 'power3.out', clearProps: 'height,opacity' });
});

// ---------- page chrome ----------
const lenis = initSmooth();
initSplitFlap();
initSlams();
ampArrive();

initExitTransitions();
initNavBackdrop();

// ---------- scroll story ----------
// the records spin with scroll: set on each disc (a leaf), not the deck, so a frame restyles four
// elements instead of the whole deck
const discs = [...deck.querySelectorAll('.vinyl__disc')];
const setSpin = (deg) => { const v = `${deg.toFixed(1)}deg`; discs.forEach((d) => d.style.setProperty('--spin', v)); };
const articles = [...deck.querySelectorAll('.era')];
const dotBtns = [...dotsEl.querySelectorAll('button')];
let active = -1;
let drums = null; // the 3D carousel, once loaded
let drumHost = null;
const setActive = (i) => {
  if (i === active) return;
  active = i;
  articles.forEach((a, j) => a.classList.toggle('is-active', j === i));
  dotBtns.forEach((b, j) => b.setAttribute('aria-current', String(j === i)));
  document.body.dataset.era = eras[i].id;
  onEraChange(i);
};
const onEraChange = (i) => {
  if (!drums) return;
  drums.setTint(eraTint(i));
  if (!pinned) {
    // stacked rooms: the carousel lives in the active room's drum slot
    const slot = articles[i].querySelector('.era__drum');
    if (drumHost.parentElement !== slot) slot.appendChild(drumHost);
    drums.setProgress(i);
  }
};
let eraTint = () => '#0b0a09';
let eraFloat = null; // pinned: scroll progress → float era index

const pinned = !reducedMotion && !isMobile;
let stageST = null;
const HOLD = 1;
const TR = 0.75;
let jumpTo = (i) => articles[i].scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });

if (pinned) {
  document.documentElement.classList.add('al-pinned');
  const total = (eras.length - 1) * (HOLD + TR) + HOLD;
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  const ORIGIN = 'at 74% 46%';
  // eras waiting their turn are clipped to nothing but stay focusable: Tab into one brings it on screen
  articles.forEach((a, i) => { if (i) gsap.set(a, { clipPath: `circle(0% ${ORIGIN})` }); });

  const warp = (el, id, from, to, at, dur) => {
    const dm = document.querySelector(`#warp-${id} feDisplacementMap`);
    const p = { d: from };
    tl.fromTo(p, { d: from }, {
      d: to, duration: dur, ease: 'sine.inOut',
      onUpdate: () => {
        dm.setAttribute('scale', p.d.toFixed(1));
        const peak = Math.max(from, to);
        el.style.filter = p.d > 0.5 && p.d < peak - 0.5 ? `url(#warp-${id})` : '';
      },
    }, at);
  };

  for (let i = 0; i < articles.length - 1; i++) {
    const out = articles[i];
    const inc = articles[i + 1];
    const t0 = i * (HOLD + TR) + HOLD;
    warp(out, eras[i].id, 0, 140, t0, TR * 0.7);
    tl.to(out, { scale: 1.12, skewX: -6, duration: TR, ease: 'power2.in' }, t0)
      .to(out.querySelector('.era__inner'), { opacity: 0, x: -60, duration: TR * 0.6 }, t0 + TR * 0.2)
      .fromTo(inc, { clipPath: `circle(0% ${ORIGIN})` }, { clipPath: `circle(150% ${ORIGIN})`, duration: TR, ease: 'power2.inOut' }, t0)
      .fromTo(inc.querySelector('.era__inner'), { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: TR * 0.7, ease: 'power3.out' }, t0 + TR * 0.3);
    warp(inc, eras[i + 1].id, 90, 0, t0 + TR * 0.25, TR * 0.75);
  }
  tl.to({}, { duration: HOLD }, total - HOLD); // hold the last era

  const stage = document.querySelector('[data-stage]');
  const st = ScrollTrigger.create({
    trigger: stage, start: 'top top', end: () => `+=${window.innerHeight * total * 1.1}`,
    pin: deck, pinSpacing: true, animation: tl, scrub: 0.6, invalidateOnRefresh: true,
    onUpdate: (self) => {
      const t = self.progress * total;
      setActive(Math.min(eras.length - 1, Math.floor((t + TR * 0.5) / (HOLD + TR))));
      drums?.setProgress(eraFloat(self.progress));
      setSpin(self.progress * 360 * eras.length * 2.2);
    },
    onToggle: (self) => dotsEl.classList.toggle('is-on', self.isActive),
  });
  eraFloat = (p) => {
    const t = p * total;
    const i = Math.min(eras.length - 1, Math.floor(t / (HOLD + TR)));
    const local = (t - i * (HOLD + TR) - HOLD) / TR;
    if (i >= eras.length - 1 || local <= 0) return i;
    return i + gsap.parseEase('power2.inOut')(Math.min(1, local));
  };
  stageST = st;
  const eraTime = (i) => (i === 0 ? 0 : i * (HOLD + TR) + HOLD * 0.35);
  const eraScroll = (i) => st.start + (eraTime(i) / total) * (st.end - st.start);
  jumpTo = (i, { instant = false } = {}) => {
    if (lenis) lenis.scrollTo(eraScroll(i), { duration: 1.0, immediate: instant, force: true });
    else window.scrollTo(0, eraScroll(i));
  };
  // keyboard: tabbing into an era that is not on screen brings it on screen
  deck.addEventListener('focusin', (ev) => {
    const a = ev.target.closest('.era');
    const i = articles.indexOf(a);
    if (i !== active && i >= 0) {
      // after the browser's own focus scroll has run
      requestAnimationFrame(() => {
        if (lenis) lenis.scrollTo(eraScroll(i), { immediate: true, force: true });
        else window.scrollTo(0, eraScroll(i));
        ScrollTrigger.update();
      });
    }
  });
  setActive(0);
} else {
  articles.forEach((a, i) => {
    ScrollTrigger.create({ trigger: a, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && setActive(i) });
    if (reducedMotion || i === 0) return;
    gsap.fromTo(a, { clipPath: 'circle(12% at 50% 30%)' }, {
      clipPath: 'circle(150% at 50% 30%)', ease: 'none',
      scrollTrigger: { trigger: a, start: 'top bottom', end: 'top 15%', scrub: true },
    });
  });
  if (!reducedMotion) {
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => setSpin(s.progress * 360 * eras.length * 3) });
  }
  dotsEl.hidden = true;
  setActive(0);
}

document.addEventListener('click', (ev) => {
  const go = ev.target.closest('[data-go]');
  if (!go) return;
  ev.preventDefault();
  jumpTo(Number(go.dataset.go));
});

// deep link from the timeline: albums.html#era-<id>
const hashIdx = eras.findIndex((e) => `#era-${e.id}` === location.hash);
window.addEventListener('orientationchange', () => setTimeout(() => { ScrollTrigger.refresh(); lenis?.resize(); }, 300));
if (hashIdx >= 0) {
  history.replaceState(null, '', location.pathname);
  const go = () => { ScrollTrigger.refresh(); lenis?.resize(); jumpTo(hashIdx, { instant: true }); };
  if (document.readyState === 'complete') document.fonts.ready.then(go);
  else window.addEventListener('load', () => document.fonts.ready.then(go), { once: true });
}

// ---------- the 3D drums ----------
async function mountDrums() {
  const { createCylinders, ERA_LOOK } = await import('./three/cylinders.js');
  eraTint = (i) => ERA_LOOK[eras[i].id]?.bg || '#0b0a09';
  drumHost = document.createElement('div');
  drumHost.className = 'al-drums';
  const firstSlot = articles[0].querySelector('.era__drum');
  if (pinned) deck.appendChild(drumHost);
  else articles[Math.max(0, active)].querySelector('.era__drum').appendChild(drumHost);
  document.documentElement.classList.add('has-drums');
  const DRUM_H = 3.55; // drum height + lift room, in world units
  drums = await createCylinders(drumHost, {
    eras,
    pointerTarget: pinned ? deck : undefined,
    arc: isMobile ? { rx: 2.3, rz: 3, reach: 1.15 } : { reach: 1.7 },
    layout: pinned
      ? () => ({ // centre on the room's drum slot (offsets ignore the warp transforms)
        cx: firstSlot.offsetLeft + firstSlot.offsetWidth / 2,
        cy: firstSlot.offsetTop + firstSlot.offsetHeight / 2,
        unit: Math.min(firstSlot.offsetHeight / DRUM_H, firstSlot.offsetWidth / 2.4),
      })
      : (w, h) => ({ cx: w / 2, cy: h / 2, unit: Math.min(h / DRUM_H, w / 2.2) }),
    onPick: (i) => {
      if (i !== active) jumpTo(i);
      else drums.kick(i, 7);
    },
  });
  drums.setTint(eraTint(Math.max(0, active)));
  if (pinned && stageST) drums.snap(eraFloat(stageST.progress));
  else drums.snap(Math.max(0, active));
  if (import.meta.env.DEV) window.__drums = drums;
}
if (webglAvailable()) {
  const go = () => mountDrums().catch((err) => {
    console.warn('3D drums unavailable:', err);
    document.documentElement.classList.remove('has-drums');
    drumHost?.remove();
    drums = null;
  });
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 600 });
  else setTimeout(go, 200);
}

if (!reducedMotion) {
  gsap.from('.al-intro__body > *, .al-index li', { y: 30, opacity: 0, stagger: 0.04, duration: 0.55, delay: 0.1, ease: 'power3.out' });
}
