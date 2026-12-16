import { gsap } from 'gsap';
import { reducedMotion } from './env.js';

const KEY = 'amp-transition';

/* Web Storage can throw on access (all cookies blocked) or on write (quota); never let that break navigation. */
const ssGet = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
const ssSet = (k, v) => { try { sessionStorage.setItem(k, v); return true; } catch (e) { return false; } };
const ssDel = (k) => { try { sessionStorage.removeItem(k); } catch (e) { /* ignore */ } };

/**
 * "Amp powering on": flicker, valve-glow hum light, then a wipe.
 * leave(url) plays the out half and navigates; arrive() plays the in half.
 */
export function ampLeave(url, { beforeWipe } = {}) {
  const amp = document.querySelector('[data-amp]');
  if (reducedMotion || !amp) { location.href = url; return; }
  ssSet(KEY, '1');
  let gone = false;
  const go = () => { if (gone) return; gone = true; location.href = url; };
  // rAF/GSAP pause in background tabs: never strand the click
  setTimeout(go, 1500);
  const glow = amp.querySelector('.amp__glow');
  const wipe = amp.querySelector('.amp__wipe');
  amp.classList.add('is-on');
  const tl = gsap.timeline({ onComplete: go });
  tl.set(glow, { opacity: 0, scaleX: 0.2 })
    // flicker
    .to(glow, { opacity: 0.9, duration: 0.05 })
    .to(glow, { opacity: 0.1, duration: 0.05 })
    .to(glow, { opacity: 0.7, duration: 0.04 })
    .to(glow, { opacity: 0.05, duration: 0.08 })
    // hum light warms up
    .to(glow, { opacity: 1, scaleX: 1, duration: 0.45, ease: 'power2.out' })
    .add(() => beforeWipe && beforeWipe())
    .fromTo(wipe, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.45, ease: 'power3.inOut' }, '-=0.15')
    .to(glow, { opacity: 0.35, scaleY: 0.4, duration: 0.25 }, '-=0.2');
}

export function ampArrive() {
  const amp = document.querySelector('[data-amp]');
  const incoming = ssGet(KEY) === '1';
  ssDel(KEY);
  document.documentElement.classList.remove('amp-incoming');
  if (!amp || !incoming || reducedMotion) return Promise.resolve(false);
  const glow = amp.querySelector('.amp__glow');
  const wipe = amp.querySelector('.amp__wipe');
  amp.classList.add('is-on');
  return new Promise((resolve) => {
    gsap.timeline({ onComplete: () => { amp.classList.remove('is-on'); resolve(true); } })
      .set(wipe, { clipPath: 'inset(0 0 0% 0)' })
      .set(glow, { opacity: 0.6, scaleX: 1, scaleY: 0.5 })
      .to(glow, { opacity: 0.15, duration: 0.06 })
      .to(glow, { opacity: 0.8, duration: 0.05 })
      .to(wipe, { clipPath: 'inset(100% 0 0% 0)', duration: 0.5, ease: 'power3.inOut' })
      .to(glow, { opacity: 0, duration: 0.5 }, '-=0.5');
  });
}

/** Call from an inline-free early point to keep the screen covered on arrival. */
export function markIncoming() {
  if (ssGet(KEY) === '1' && !reducedMotion) document.documentElement.classList.add('amp-incoming');
}

/**
 * Play the amp transition when leaving through any same-site link.
 * Skips new-tab clicks, modified clicks, external links, same-page hash links
 * and clicks another handler already took (defaultPrevented).
 */
export function initExitTransitions() {
  document.addEventListener('click', (ev) => {
    if (ev.defaultPrevented || ev.button !== 0) return;
    const a = ev.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    ev.preventDefault();
    ampLeave(url.href);
  });
}
