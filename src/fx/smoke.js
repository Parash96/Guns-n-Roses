// Cursor smoke trail (desktop, fine pointer only). One half-resolution 2D
// canvas fixed over the page; soft puffs spawn along the pointer path, rise,
// curl and fade. The loop sleeps when no smoke is alive or the tab is hidden.
// One canvas is shared: puffAt() (the cursor's muzzle puff, src/lib/cursor.js)
// reuses the trail's canvas if there is one, or makes a trail-less one.

const MAX = 180;
let shared = null;

function puffSprite(r, g, b) {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.55)`);
  grad.addColorStop(0.45, `rgba(${r},${g},${b},0.22)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  return c;
}

export function createSmoke({ trail = true } = {}) {
  if (shared) { if (trail) shared.trail(); return shared; }
  const canvas = document.createElement('canvas');
  canvas.className = 'smoke';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const RES = 0.5;
  const sprites = [puffSprite(214, 206, 192), puffSprite(200, 190, 178), puffSprite(224, 40, 46)];

  let W = 0, H = 0;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.ceil(W * RES);
    canvas.height = Math.ceil(H * RES);
  }
  resize();
  window.addEventListener('resize', resize);

  const ps = [];
  for (let i = 0; i < MAX; i++) ps.push({ alive: false });
  let cursor = 0;
  let alive = 0;
  let last = null;
  let raf = 0;
  let prevT = 0;
  let time = 0;

  function spawn(x, y, dx, dy, k = 1) {
    const p = ps[cursor];
    cursor = (cursor + 1) % MAX;
    if (!p.alive) alive++;
    p.alive = true;
    p.x = x; p.y = y;
    p.vx = dx * 0.6 + (Math.random() - 0.5) * 20;
    p.vy = dy * 0.6 - 20 - Math.random() * 25;
    p.age = 0;
    p.life = (1.1 + Math.random() * 0.9) * (0.5 + k * 0.5);
    p.size = (18 + Math.random() * 22) * k;
    p.grow = (60 + Math.random() * 60) * k;
    p.rot = Math.random() * Math.PI * 2;
    p.spin = (Math.random() - 0.5) * 1.2;
    p.sprite = Math.random() < 0.12 ? 2 : Math.random() < 0.5 ? 0 : 1;
  }

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const x = e.clientX, y = e.clientY;
    if (last) {
      const dx = x - last.x, dy = y - last.y;
      const d = Math.hypot(dx, dy);
      if (d < 4) return;
      const n = Math.min(6, Math.ceil(d / 14));
      for (let i = 1; i <= n; i++) spawn(last.x + (dx * i) / n, last.y + (dy * i) / n, dx * 2, dy * 2);
    }
    last = { x, y };
    wake();
  };
  const onLeave = () => { last = null; };
  let trailing = false;
  function startTrail() {
    if (trailing) return;
    trailing = true;
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
  }
  if (trail) startTrail();

  function frame(t) {
    raf = 0;
    const dt = Math.min((t - (prevT || t)) / 1000, 0.05);
    prevT = t;
    time += dt;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(RES, 0, 0, RES, 0, 0);
    for (const p of ps) {
      if (!p.alive) continue;
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) { p.alive = false; alive--; continue; }
      // cheap curl: a sine flow field plus buoyancy and drag
      p.vx += Math.sin(p.y * 0.012 + time * 1.3) * 60 * dt;
      p.vy += (Math.cos(p.x * 0.01 - time) * 30 - 40) * dt;
      p.vx *= Math.exp(-dt * 1.8);
      p.vy *= Math.exp(-dt * 1.2);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      const s = p.size + p.grow * k;
      ctx.globalAlpha = (1 - k) * (1 - k) * Math.min(1, k * 8) * 0.9;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.drawImage(sprites[p.sprite], -s, -s, s * 2, s * 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (alive > 0 && !document.hidden) raf = requestAnimationFrame(frame);
    else prevT = 0;
  }
  function wake() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const onVis = () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; prevT = 0; } else if (alive) wake();
  };
  document.addEventListener('visibilitychange', onVis);

  const api = {
    get alive() { return alive; },
    trail: startTrail,
    /** A short burst at (x, y), drifting along (dx, dy) px/s; k scales the puff size. */
    burst(x, y, { n = 5, dx = 0, dy = 0, scale = 1 } = {}) {
      for (let i = 0; i < n; i++) spawn(x, y, dx * (0.6 + Math.random() * 0.8), dy * (0.6 + Math.random() * 0.8), scale);
      wake();
    },
    dispose() {
      if (shared === api) shared = null;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
      canvas.remove();
    },
  };
  shared = api;
  return api;
}

/** Puff of smoke at a viewport point, on the shared smoke canvas. */
export function puffAt(x, y, opts) {
  (shared || createSmoke({ trail: false })).burst(x, y, opts);
}
