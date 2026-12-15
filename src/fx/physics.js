// The pit: guitar picks and stylised roses drop in, pile up, and can be
// grabbed and flung (mouse) or flicked (touch). matter-js on one 2D canvas.
import Matter from 'matter-js';
import { gsap } from '../lib/smooth.js';
import { onScreen } from './lazy.js';
import { drawRose, INK, BLOOD, HOT, BONE } from './art.js';

const { Engine, Bodies, Body, Composite, Constraint, Query, Sleeping } = Matter;

const PICK_STYLES = [
  { fill: BLOOD, edge: '#5c060b', mark: BONE },
  { fill: BONE, edge: '#b9b09e', mark: HOT },
  { fill: '#1a1715', edge: '#4a433d', mark: BONE },
  { fill: '#7a3b1c', edge: '#3d1d0e', mark: '#e7b47f' }, // tortoiseshell-ish
];
const MARKS = ['★', '1985', '★', 'LOUD', '87', '★'];

/** A rounded-triangle pick outline (convex), centred near the origin. */
function pickOutline(size) {
  const A = { x: -0.95, y: -0.7 }, B = { x: 0.95, y: -0.7 }, C = { x: 0, y: 1.0 };
  const corners = [[A, B, C, 0.46], [B, C, A, 0.46], [C, A, B, 0.26]];
  const pts = [];
  for (const [P, N, Pr, f] of corners) {
    // curve from a point on the incoming edge, through the corner, to a point on the outgoing edge
    const s = { x: P.x + (Pr.x - P.x) * f, y: P.y + (Pr.y - P.y) * f };
    const e = { x: P.x + (N.x - P.x) * f, y: P.y + (N.y - P.y) * f };
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const u = 1 - t;
      pts.push({
        x: (u * u * s.x + 2 * u * t * P.x + t * t * e.x) * size,
        y: (u * u * s.y + 2 * u * t * P.y + t * t * e.y) * size,
      });
    }
  }
  return pts;
}

function roseSprite(r, dpr) {
  const pad = r * 0.9;
  const c = document.createElement('canvas');
  const s = Math.ceil((r + pad) * 2 * dpr);
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  const m = r + pad;
  // two leaves
  ctx.fillStyle = '#26301f';
  for (const a of [2.3, 0.9]) {
    ctx.save();
    ctx.translate(m, m);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(r * 1.15, 0, r * 0.62, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawRose(ctx, m, m, r);
  return { canvas: c, half: m };
}

export function createPit(container, { mobile = false, reducedMotion = false, onReady } = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);

  const engine = Engine.create({ enableSleeping: true });
  engine.gravity.y = 1.1;
  const world = engine.world;

  let W = 0, H = 0;
  let walls = [];
  function buildWalls() {
    if (walls.length) Composite.remove(world, walls);
    const t = 200;
    walls = [
      Bodies.rectangle(W / 2, H + t / 2, W * 3, t, { isStatic: true, friction: 0.8 }),
      Bodies.rectangle(-t / 2, H / 2 - H, t, H * 4, { isStatic: true }),
      Bodies.rectangle(W + t / 2, H / 2 - H, t, H * 4, { isStatic: true }),
    ];
    Composite.add(world, walls);
  }
  function resize() {
    const r = container.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    buildWalls();
    // keep everything inside after a resize
    items.forEach(({ body }) => {
      if (body.position.x > W - 10 || body.position.x < 10 || body.position.y > H) {
        Body.setPosition(body, { x: Math.min(W - 30, Math.max(30, body.position.x)), y: Math.min(H - 40, body.position.y) });
      }
    });
    if (reducedMotion) draw();
  }

  // ---------- bodies ----------
  const scale = Math.min(1, Math.max(0.65, (container.clientWidth || 1200) / 1300));
  const nPicks = mobile ? 12 : 34;
  const nRoses = mobile ? 6 : 14;
  const items = [];
  const roseR = 30 * scale;
  const sprite = roseSprite(roseR, dpr);
  for (let i = 0; i < nPicks; i++) {
    const size = (30 + (i % 3) * 5) * scale;
    const body = Bodies.fromVertices(0, -500, [pickOutline(size)], {
      restitution: 0.32, friction: 0.5, frictionAir: 0.012, density: 0.0016,
    });
    items.push({ body, kind: 'pick', style: PICK_STYLES[i % PICK_STYLES.length], mark: MARKS[i % MARKS.length], size });
  }
  for (let i = 0; i < nRoses; i++) {
    const body = Bodies.circle(0, -500, roseR, { restitution: 0.2, friction: 0.7, frictionAir: 0.02, density: 0.0012 });
    items.push({ body, kind: 'rose' });
  }
  // shuffle so picks and roses mix in the drop
  for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // ---------- drop ----------
  const dropTimers = [];
  function drop({ instant = false } = {}) {
    dropTimers.forEach(clearTimeout);
    dropTimers.length = 0;
    items.forEach((it, i) => {
      const place = () => {
        const b = it.body;
        Sleeping.set(b, false);
        Body.setPosition(b, { x: 40 + Math.random() * (W - 80), y: instant ? H - 60 - Math.random() * H * 0.5 : -60 - Math.random() * 120 });
        Body.setVelocity(b, { x: (Math.random() - 0.5) * 4, y: instant ? 0 : 2 + Math.random() * 3 });
        Body.setAngle(b, Math.random() * Math.PI * 2);
        Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.3);
        if (!it.added) { Composite.add(world, b); it.added = true; }
      };
      if (instant) place();
      else dropTimers.push(setTimeout(place, i * 55));
    });
  }

  // ---------- grab and fling ----------
  let grab = null;
  const bodies = () => items.filter((i) => i.added).map((i) => i.body);
  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onDown = (e) => {
    const p = local(e);
    const hit = Query.point(bodies(), p)[0];
    if (!hit) return;
    Sleeping.set(hit, false);
    if (e.pointerType !== 'mouse') {
      // touch: a flick, so the page can still scroll
      Body.setVelocity(hit, { x: (Math.random() - 0.5) * 14, y: -14 - Math.random() * 6 });
      Body.setAngularVelocity(hit, (Math.random() - 0.5) * 0.6);
      return;
    }
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const off = { x: p.x - hit.position.x, y: p.y - hit.position.y };
    // express the offset in the body's own frame
    const c = Math.cos(-hit.angle), s = Math.sin(-hit.angle);
    grab = Constraint.create({
      pointA: p, bodyB: hit, pointB: { x: off.x * c - off.y * s, y: off.x * s + off.y * c },
      stiffness: 0.12, damping: 0.05, length: 0,
    });
    Composite.add(world, grab);
    container.classList.add('is-grabbing');
  };
  const onMove = (e) => {
    const p = local(e);
    if (grab) { grab.pointA = p; Sleeping.set(grab.bodyB, false); return; }
    if (e.pointerType === 'mouse') container.classList.toggle('is-over', !!Query.point(bodies(), p)[0]);
  };
  const onUp = () => {
    if (!grab) return;
    Composite.remove(world, grab);
    grab = null;
    container.classList.remove('is-grabbing');
  };
  if (!reducedMotion) {
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
  }

  // ---------- draw ----------
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const it of items) {
      if (!it.added) continue;
      const b = it.body;
      if (b.position.y < -200) continue;
      if (it.kind === 'rose') {
        ctx.save();
        ctx.translate(b.position.x, b.position.y);
        ctx.rotate(b.angle);
        ctx.drawImage(sprite.canvas, -sprite.half, -sprite.half, sprite.half * 2, sprite.half * 2);
        ctx.restore();
        continue;
      }
      const v = b.vertices;
      ctx.beginPath();
      ctx.moveTo(v[0].x, v[0].y);
      for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
      ctx.closePath();
      ctx.fillStyle = it.style.fill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = it.style.edge;
      ctx.stroke();
      ctx.save();
      ctx.translate(b.position.x, b.position.y);
      ctx.rotate(b.angle);
      ctx.fillStyle = it.style.mark;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = it.mark.length > 2 ? `${it.size * 0.42}px Anton, Impact, sans-serif` : `${it.size * 0.55}px Anton, Impact, sans-serif`;
      ctx.fillText(it.mark, 0, -it.size * 0.12);
      ctx.restore();
    }
  }

  // ---------- loop ----------
  const vis = onScreen(container, '10% 0px');
  let acc = 0;
  const STEP = 1000 / 60;
  const tick = (_t, deltaMs) => {
    if (!vis.visible) return;
    acc += Math.min(deltaMs, 100);
    let n = 0;
    while (acc >= STEP && n < 4) { Engine.update(engine, STEP); acc -= STEP; n++; }
    if (n === 4) acc = 0;
    draw();
  };

  let io = null;
  if (reducedMotion) {
    // a still pile: settle it off-screen, draw once
    drop({ instant: true });
    for (let i = 0; i < 240; i++) Engine.update(engine, STEP);
    draw();
  } else {
    gsap.ticker.add(tick);
    // drop in when the pit is well in view
    io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { drop(); io.disconnect(); io = null; }
    }, { threshold: 0.35 });
    io.observe(container);
  }
  onReady?.();

  return {
    shake: () => drop(),
    get count() { return items.length; },
    /** for tests: positions of the bodies */
    get bodies() { return items.map((i) => ({ kind: i.kind, x: i.body.position.x, y: i.body.position.y, added: !!i.added })); },
    dispose() {
      gsap.ticker.remove(tick);
      dropTimers.forEach(clearTimeout);
      io?.disconnect();
      ro.disconnect();
      vis.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      Composite.clear(world, false);
      Engine.clear(engine);
      canvas.remove();
    },
  };
}
