// Home-page signature effects: whammy gallery, live wall of paper, the pit,
// and the cursor smoke. Each one loads lazily near the viewport and is
// disposed again when it is far away. Phones get lighter versions; reduced
// motion gets static ones (or none).
import { gsap } from '../lib/smooth.js';
import { reducedMotion, lite, isMobile, quality, tierReady, webglAvailable, yieldFrame } from '../lib/env.js';
import { lazyEffect, velocityTracker } from './lazy.js';
const loadArt = () => import('./art.js');

export function initFx() {
  const gl = webglAvailable();
  const handles = {};
  if (import.meta.env.DEV) window.__fx = handles;

  // ---------- 1. whammy-bar gallery ----------
  const wSection = document.querySelector('[data-whammy]');
  if (wSection) {
    const slots = [...wSection.querySelectorAll('[data-tile]')];
    let tiles = null;
    let drawing = null;
    const ensureTiles = () => (tiles ? Promise.resolve(tiles) : (drawing ||= drawTiles()));
    const drawTiles = async () => {
      const { fontsReady, galleryTiles, drawTile } = await loadArt();
      await fontsReady();
      // one tile per task, so drawing the art never blocks a scroll frame
      const out = [];
      for (const [i, slot] of slots.entries()) {
        await yieldFrame();
        const c = drawTile(galleryTiles[i % galleryTiles.length], lite ? 420 : 600, lite ? 560 : 800);
        c.setAttribute('aria-hidden', 'true');
        slot.appendChild(c);
        out.push(c);
      }
      tiles = out;
      return tiles;
    };
    lazyEffect(wSection, async () => {
      const t = await ensureTiles();
      if (reducedMotion) return { dispose() {} };
      if (isMobile || !gl) {
        // light fallback: the grid skews a little with scroll speed
        const grid = wSection.querySelector('.whammy__grid');
        const vel = velocityTracker(8);
        let last = '';
        const tick = () => {
          const v = Math.max(-1, Math.min(1, vel() / 2500));
          const k = `${(-v * 5).toFixed(2)}deg`;
          if (k !== last) { last = k; grid.style.setProperty('--skew', k); } // no restyle while still
        };
        gsap.ticker.add(tick);
        return { dispose() { gsap.ticker.remove(tick); grid.style.removeProperty('--skew'); } };
      }
      const { createWhammyGallery } = await import('./gallery.js');
      return (handles.gallery = await createWhammyGallery(wSection, t, { pixelRatio: quality.pixelRatio }));
    }, { near: '80% 0px', far: '200% 0px' });
  }

  // ---------- 2. live wall: posters + ticket stubs ----------
  const stage = document.querySelector('[data-livewall]');
  if (stage) {
    lazyEffect(stage, async () => {
      const { fontsReady, livePieces, drawPiece } = await loadArt();
      await fontsReady();
      // phones (≤480px) show the three posters only, so the paper doesn't pile up
      const compact = window.matchMedia('(max-width: 480px)').matches;
      if (compact) stage.setAttribute('aria-label', 'Three fan-made tour posters hang in the dark, for the Appetite for Destruction, Use Your Illusion and Not in This Lifetime tours. They turn and flutter as you scroll.');
      if (!gl) {
        stage.classList.add('is-flat');
        const cs = (compact ? livePieces.filter((p) => p.kind === 'poster') : livePieces).map((p) => { const c = drawPiece(p); c.setAttribute('aria-hidden', 'true'); stage.appendChild(c); return c; });
        return { dispose() { cs.forEach((c) => c.remove()); stage.classList.remove('is-flat'); } };
      }
      const { createLiveWall } = await import('./posters.js');
      return (handles.livewall = await createLiveWall(stage, { reducedMotion, mobile: lite, compact, pixelRatio: quality.pixelRatio }));
    });
  }

  // ---------- 3. the pit: picks and roses ----------
  const pitBox = document.querySelector('[data-pit]');
  const shakeBtn = document.querySelector('[data-pit-shake]');
  if (pitBox) {
    let pit = null;
    if (reducedMotion && shakeBtn) shakeBtn.hidden = true;
    lazyEffect(pitBox, async () => {
      await (await loadArt()).fontsReady();
      const { createPit } = await import('./physics.js');
      pit = handles.pit = createPit(pitBox, { mobile: lite, reducedMotion });
      return { dispose() { pit.dispose(); pit = null; } };
    });
    shakeBtn?.addEventListener('click', () => pit?.shake());
  }

  // ---------- 4. cursor smoke (desktop, fine pointer, motion allowed) ----------
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer && !isMobile && !reducedMotion) {
    // after the hero has settled, so it never competes with first paint; lite tier (weak GPU) skips it
    const start = () => tierReady.then(() => { if (!lite) return import('./smoke.js').then(({ createSmoke }) => { handles.smoke = createSmoke(); }); });
    if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 2500 });
    else setTimeout(start, 1200);
  }
  return handles;
}
