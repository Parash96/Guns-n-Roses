// Album cylinders: every record era is a tall drum wrapped in its own original art
// (drawn here on a canvas: title, year and track titles running around it, no cover art).
// The drums stand on an arc. The active one sits in the centre; the carousel follows a
// float index the page drives from scroll. Each drum turns slowly on its own, a drag spins
// it with inertia, and hover lifts and lights it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { reducedMotion, lite as perfLite, quality, tuneRenderer, probeGpu, registerScene, sceneTurn, isPrimary, warmUp, yieldFrame, adaptiveResolution } from '../lib/env.js';

const TAU = Math.PI * 2;
const R = 0.8; // drum radius
const H = 2.6; // drum height
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------------------
// Era art (own work, drawn from the era looks in src/styles/albums.css)
// ---------------------------------------------------------------------------
const BIG_NUM = { appetite: '87', lies: '88', uyi1: 'I', uyi2: 'II', spaghetti: '93', chinese: '08', singles: '21' };

/** Era looks for the canvas. bg = room colour (also the fog tint). */
export const ERA_LOOK = {
  appetite: { bg: '#0d0c0b', ink: '#e9e1d0', dim: '#9c958a', accent: '#e01e26', label: ['#e9e1d0', '#0b0a09'] },
  lies: { bg: '#17110d', ink: '#1a1410', dim: '#5b4a3a', accent: '#b3121b', label: ['#2a1d14', '#e8c98f'] },
  uyi1: { bg: '#3a0509', ink: '#f6e7c1', dim: '#d9b980', accent: '#f0cf7a', label: ['#7d0d14', '#f0cf7a'] },
  uyi2: { bg: '#0c0906', ink: '#f0cf7a', dim: '#a88a4c', accent: '#f0cf7a', label: ['#c9a24c', '#140d04'] },
  spaghetti: { bg: '#12100e', ink: '#e9e1d0', dim: '#9c958a', accent: '#e01e26', label: ['#e9e1d0', '#b3121b'] },
  chinese: { bg: '#0c0f10', ink: '#d9dcdc', dim: '#8d9396', accent: '#ff3b30', label: ['#2a2d2f', '#ff3b30'] },
  singles: { bg: '#080707', ink: '#e9e1d0', dim: '#9c958a', accent: '#e01e26', label: ['#0b0a09', '#e01e26'] },
};

const TW = 2048; // logical texture size; drawn smaller on phones via ctx.scale
const TH = 1024;
const FRONT = TW / 2; // u = 0.5 faces the viewer at rest

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function speckle(ctx, seed, color, n, alpha) {
  const r = rng(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = alpha * r();
    const s = r() < 0.9 ? 1.5 + r() * 2 : 3 + r() * 6;
    ctx.fillRect(r() * TW, r() * TH, s, s * (0.6 + r()));
  }
  ctx.globalAlpha = 1;
}

/** Greedy word wrap at a reference size, then each line is sized to fill maxW (poster style). */
function titleLines(ctx, title, maxW, maxSize, font = 'Anton') {
  const words = title.toUpperCase().split(/\s+/);
  const lines = [];
  ctx.font = `400 100px ${font}`;
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(next).width > 560 && cur.length > 2) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines.map((text) => {
    ctx.font = `400 100px ${font}`;
    const w = ctx.measureText(text).width;
    return { text, size: Math.min(maxSize, (100 * maxW) / w) };
  });
}

/** Draw stacked title lines centred on x, starting at y (top). Returns the bottom y. */
function drawTitle(ctx, lines, x, y, paint) {
  let yy = y;
  for (const l of lines) {
    ctx.font = `400 ${l.size}px Anton`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    yy += l.size * 0.92;
    paint(l.text, x, yy, l.size);
    yy += l.size * 0.04;
  }
  return yy;
}

/** A seamless band of text all the way round the drum. */
function marquee(ctx, text, y, size, color, { font = 'IBM Plex Mono', weight = 500, offset = 0 } = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px "${font}"`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  const unit = `${text}   ✶   `;
  const w = ctx.measureText(unit).width;
  const k = Math.max(1, Math.round(TW / w));
  ctx.translate(offset % (TW / k), 0);
  ctx.scale(TW / (k * w), 1);
  for (let i = -1; i <= k; i++) ctx.fillText(unit, i * w, y);
  ctx.restore();
}

/** Draws at x and x ± TW so anything crossing the seam wraps round. */
function wrapDraw(ctx, x, fn) {
  for (const dx of [-TW, 0, TW]) {
    if (x + dx < -TW / 2 || x + dx > TW * 1.5) continue;
    ctx.save(); ctx.translate(dx, 0); fn(x); ctx.restore();
  }
}

function trackBlock(ctx, era, x, look, { ink = look.ink, dim = look.dim } = {}) {
  const items = era.singles
    ? era.singles.map((s) => [s.dateLabel.toUpperCase(), s.title.toUpperCase()])
    : era.tracks.map((t, i) => [String(i + 1).padStart(2, '0'), t.toUpperCase()]);
  const top = 170;
  const room = TH - 2 * top;
  const lh = Math.min(64, room / items.length);
  const size = Math.min(era.singles ? 40 : 30, lh * 0.62);
  ctx.textBaseline = 'middle';
  items.forEach(([n, t], i) => {
    const y = top + lh * (i + 0.5);
    ctx.textAlign = 'right';
    ctx.font = `500 ${size * 0.8}px "IBM Plex Mono"`;
    ctx.fillStyle = dim;
    ctx.fillText(n, x - (era.singles ? 130 : 225), y);
    ctx.textAlign = 'left';
    ctx.font = era.singles ? `400 ${size * 1.4}px Anton` : `500 ${size}px "IBM Plex Mono"`;
    ctx.fillStyle = ink;
    let label = t;
    while (ctx.measureText(label).width > 470 && label.length > 4) label = `${label.slice(0, -2)}…`;
    ctx.fillText(label, x - (era.singles ? 110 : 205), y);
  });
}

function bigNum(ctx, era, look, x, alpha = 0.22, stroke = look.accent) {
  ctx.save();
  ctx.font = '400 600px Anton';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 5;
  ctx.strokeStyle = stroke;
  ctx.strokeText(BIG_NUM[era.id], x, TH / 2 + 30);
  ctx.restore();
}

function kickerAndYear(ctx, era, index, look, { kickerColor = look.accent, yearColor = look.ink, bottom }) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '500 30px "IBM Plex Mono"';
  ctx.fillStyle = kickerColor;
  ctx.fillText(`${String(index + 1).padStart(2, '0')} / ${era.kind.toUpperCase()}`, FRONT, 190);
  ctx.font = '500 34px "IBM Plex Mono"';
  ctx.fillStyle = yearColor;
  ctx.fillText(era.dateLabel.toUpperCase(), FRONT, Math.min(bottom + 70, TH - 150));
}

const tape = (ctx, x, y, w, h, rot, color) => {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 4, -h / 2); ctx.lineTo(w / 2, -h / 2 + 3); ctx.lineTo(w / 2 - 4, h / 2); ctx.lineTo(-w / 2, h / 2 - 3);
  ctx.closePath(); ctx.fill();
  ctx.restore();
};

const PAINT = {
  appetite(ctx, era, i, look) {
    ctx.fillStyle = look.bg; ctx.fillRect(0, 0, TW, TH);
    for (let y = 0; y < TH; y += 4) { ctx.fillStyle = 'rgba(233,225,208,.025)'; ctx.fillRect(0, y, TW, 1); }
    speckle(ctx, 4, '#e9e1d0', 9000, 0.22);
    // torn photocopy strip + gaffer tape
    ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#e9e1d0';
    ctx.translate(1300, 300); ctx.rotate(-0.05); ctx.fillRect(0, 0, 700, 70); ctx.restore();
    tape(ctx, 760, 260, 220, 40, 0.65, 'rgba(179,18,27,.8)');
    tape(ctx, 1330, 760, 200, 38, -0.25, 'rgba(233,225,208,.18)');
    bigNum(ctx, era, look, 512); bigNum(ctx, era, look, 1536);
    const lines = titleLines(ctx, era.title, 520, 190);
    const bottom = drawTitle(ctx, lines, FRONT, 230, (t, x, y) => {
      ctx.fillStyle = 'rgba(224,30,38,.95)'; ctx.fillText(t, x + 7, y + 5);
      ctx.fillStyle = look.ink; ctx.fillText(t, x, y);
    });
    kickerAndYear(ctx, era, i, look, { bottom });
    wrapDraw(ctx, 0, (x) => trackBlock(ctx, era, x, look));
    marquee(ctx, era.tracks.join('  ·  ').toUpperCase(), 58, 30, look.dim);
    marquee(ctx, `${era.title} · ${era.year}`.toUpperCase(), TH - 58, 34, look.accent, { font: 'Anton', weight: 400 });
  },
  lies(ctx, era, i, look) {
    // notebook paper
    ctx.fillStyle = '#e9e1d0'; ctx.fillRect(0, 0, TW, TH);
    ctx.fillStyle = '#9fb0c2';
    for (let y = 120; y < TH - 80; y += 46) ctx.fillRect(0, y, TW, 2);
    ctx.fillStyle = 'rgba(179,18,27,.6)';
    for (const x of [140, 1164]) ctx.fillRect(x, 0, 3, TH);
    speckle(ctx, 8, '#5b4a3a', 2500, 0.12);
    // warm band top + bottom (the dark room the notebook sits in)
    ctx.fillStyle = '#2a1d14'; ctx.fillRect(0, 0, TW, 100); ctx.fillRect(0, TH - 100, TW, 100);
    // sound-hole rings
    ctx.save(); ctx.strokeStyle = 'rgba(217,163,91,.35)'; ctx.lineWidth = 3;
    for (let r = 60; r < 300; r += 26) { ctx.beginPath(); ctx.arc(1536, TH / 2, r, 0, TAU); ctx.stroke(); }
    ctx.restore();
    bigNum(ctx, era, look, 512, 0.25, '#b3121b');
    const lines = titleLines(ctx, era.title, 500, 210);
    const bottom = drawTitle(ctx, lines, FRONT, 250, (t, x, y) => { ctx.fillStyle = look.ink; ctx.fillText(t, x, y); });
    kickerAndYear(ctx, era, i, look, { bottom, kickerColor: '#b3121b' });
    wrapDraw(ctx, 0, (x) => trackBlock(ctx, era, x, look));
    marquee(ctx, era.tracks.join('  ·  ').toUpperCase(), 50, 30, '#e8c98f');
    marquee(ctx, 'LOUD SIDE · QUIET SIDE · 1988', TH - 50, 34, '#d9a35b', { font: 'Anton', weight: 400 });
  },
  uyi1(ctx, era, i, look) {
    // red velvet curtain
    const g = ctx.createLinearGradient(0, 0, 140, 0);
    g.addColorStop(0, '#4a060b'); g.addColorStop(0.35, '#8d111b'); g.addColorStop(0.52, '#b3121b'); g.addColorStop(0.8, '#6a0910'); g.addColorStop(1, '#4a060b');
    ctx.fillStyle = g;
    for (let x = 0; x < TW; x += 140) { ctx.save(); ctx.translate(x, 0); ctx.fillRect(0, 0, 140, TH); ctx.restore(); }
    const v = ctx.createLinearGradient(0, 0, 0, TH);
    v.addColorStop(0, 'rgba(0,0,0,.5)'); v.addColorStop(0.3, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, TW, TH);
    const glow = ctx.createRadialGradient(FRONT, 480, 30, FRONT, 480, 420);
    glow.addColorStop(0, 'rgba(255,190,120,.35)'); glow.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, TW, TH);
    // gold proscenium bands
    for (const y of [104, TH - 104]) { ctx.fillStyle = '#c9a24c'; ctx.fillRect(0, y - 3, TW, 6); ctx.fillStyle = 'rgba(201,162,76,.5)'; ctx.fillRect(0, y + (y < 500 ? 10 : -12), TW, 2); }
    ctx.fillStyle = '#1a0204'; ctx.fillRect(0, 0, TW, 100); ctx.fillRect(0, TH - 100, TW, 100);
    bigNum(ctx, era, look, 512, 0.3, '#f0cf7a'); bigNum(ctx, era, look, 1536, 0.3, '#f0cf7a');
    const lines = titleLines(ctx, era.title, 520, 220);
    const bottom = drawTitle(ctx, lines, FRONT, 230, (t, x, y, s) => {
      const gg = ctx.createLinearGradient(0, y - s * 0.9, 0, y);
      gg.addColorStop(0, '#fff1c4'); gg.addColorStop(0.4, '#e9c36a'); gg.addColorStop(0.6, '#a9772a'); gg.addColorStop(1, '#f3d68b');
      ctx.fillStyle = 'rgba(40,0,0,.6)'; ctx.fillText(t, x, y + 6);
      ctx.fillStyle = gg; ctx.fillText(t, x, y);
    });
    kickerAndYear(ctx, era, i, look, { bottom });
    wrapDraw(ctx, 0, (x) => trackBlock(ctx, era, x, look));
    marquee(ctx, era.tracks.join('  ·  ').toUpperCase(), 52, 28, '#d9b980');
    marquee(ctx, 'ACT ONE · USE YOUR ILLUSION I · 1991', TH - 52, 34, '#f0cf7a', { font: 'Anton', weight: 400 });
  },
  uyi2(ctx, era, i, look) {
    ctx.fillStyle = look.bg; ctx.fillRect(0, 0, TW, TH);
    const fl = ctx.createLinearGradient(0, TH, 0, TH - 380);
    fl.addColorStop(0, 'rgba(240,207,122,.45)'); fl.addColorStop(1, 'rgba(240,207,122,0)');
    ctx.fillStyle = fl; ctx.fillRect(0, 0, TW, TH);
    // curtain edges either side of the track block (at the seam)
    for (const x0 of [300, TW - 360]) {
      const c = ctx.createLinearGradient(x0, 0, x0 + 60, 0);
      c.addColorStop(0, '#3d050a'); c.addColorStop(0.3, '#8d111b'); c.addColorStop(0.6, '#4a060b'); c.addColorStop(1, '#2a0306');
      ctx.fillStyle = c; ctx.fillRect(x0, 100, 60, TH - 200);
    }
    // footlights
    for (let x = 30; x < TW; x += 70) {
      const f = ctx.createRadialGradient(x, TH - 120, 1, x, TH - 120, 16);
      f.addColorStop(0, '#fff3c8'); f.addColorStop(0.35, 'rgba(240,207,122,.7)'); f.addColorStop(1, 'rgba(240,207,122,0)');
      ctx.fillStyle = f; ctx.fillRect(x - 16, TH - 136, 32, 32);
    }
    bigNum(ctx, era, look, 640, 0.18, '#f0cf7a'); bigNum(ctx, era, look, 1408, 0.18, '#f0cf7a');
    const lines = titleLines(ctx, era.title, 520, 220);
    const bottom = drawTitle(ctx, lines, FRONT, 230, (t, x, y) => {
      ctx.save(); ctx.shadowColor = 'rgba(240,207,122,.55)'; ctx.shadowBlur = 30;
      ctx.lineWidth = 5; ctx.strokeStyle = '#f0cf7a'; ctx.strokeText(t, x, y); ctx.restore();
    });
    kickerAndYear(ctx, era, i, look, { bottom, yearColor: '#e9e1d0' });
    wrapDraw(ctx, 0, (x) => trackBlock(ctx, era, x, look, { ink: '#f6e7c1' }));
    ctx.fillStyle = '#c9a24c'; ctx.fillRect(0, 98, TW, 3); ctx.fillRect(0, TH - 92, TW, 3);
    marquee(ctx, era.tracks.join('  ·  ').toUpperCase(), 52, 28, '#a88a4c');
    marquee(ctx, 'ACT TWO · USE YOUR ILLUSION II · 1991', TH - 46, 32, '#f0cf7a', { font: 'Anton', weight: 400 });
  },
  spaghetti(ctx, era, i, look) {
    ctx.fillStyle = look.bg; ctx.fillRect(0, 0, TW, TH);
    ctx.save(); ctx.globalAlpha = 0.06; ctx.fillStyle = '#e9e1d0';
    ctx.beginPath(); ctx.moveTo(1250, 0); ctx.lineTo(1500, 0); ctx.lineTo(1100, TH); ctx.lineTo(850, TH); ctx.fill(); ctx.restore();
    speckle(ctx, 11, '#e9e1d0', 4000, 0.15);
    tape(ctx, 690, 210, 200, 44, -0.14, 'rgba(214,200,160,.6)');
    tape(ctx, 1340, 820, 200, 44, 0.2, 'rgba(214,200,160,.6)');
    bigNum(ctx, era, look, 512, 0.15, '#e9e1d0'); bigNum(ctx, era, look, 1536, 0.15, '#e9e1d0');
    // ransom-letter title: every letter cut from a different page
    const words = ['THE', 'SPAGHETTI', 'INCIDENT?'];
    const r = rng(93);
    const styles = [
      ['#e9e1d0', '#0b0a09', null], ['#b3121b', '#e9e1d0', null], [null, '#e9e1d0', '#e9e1d0'], ['#c8b68f', '#1a1410', null], [null, '#e01e26', null],
    ];
    let y = 250;
    words.forEach((w, wi) => {
      const size = wi === 1 ? 118 : 104;
      ctx.font = `400 ${size}px Anton`;
      const widths = [...w].map((ch) => ctx.measureText(ch).width + 18);
      const total = widths.reduce((a, b) => a + b, 0);
      const scale = Math.min(1, 560 / total);
      let x = FRONT - (total * scale) / 2;
      [...w].forEach((ch, ci) => {
        const [bg, fg, border] = styles[Math.floor(r() * 5)];
        const cw = widths[ci] * scale;
        ctx.save();
        ctx.translate(x + cw / 2, y + size * 0.5);
        ctx.rotate((r() - 0.5) * 0.16);
        ctx.font = `400 ${size * scale * (0.86 + r() * 0.16)}px Anton`;
        if (bg) { ctx.fillStyle = bg; ctx.fillRect(-cw / 2 + 2, -size * 0.55, cw - 4, size * 1.08); }
        if (border) { ctx.strokeStyle = border; ctx.lineWidth = 4; ctx.strokeRect(-cw / 2 + 4, -size * 0.52, cw - 8, size * 1.02); }
        ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(ch, 0, 4);
        ctx.restore();
        x += cw;
      });
      y += size * 1.18;
    });
    kickerAndYear(ctx, era, i, look, { bottom: y - 30 });
    wrapDraw(ctx, 0, (x) => trackBlock(ctx, era, x, look));
    marquee(ctx, era.tracks.join('  ·  ').toUpperCase(), 58, 30, look.dim);
    marquee(ctx, 'PUNK · GLAM · ROCK · COVERS · 1993', TH - 58, 34, '#e01e26', { font: 'Anton', weight: 400 });
  },
  chinese(ctx, era, i, look) {
    const g = ctx.createRadialGradient(FRONT, TH / 2, 40, FRONT, TH / 2, 1100);
    g.addColorStop(0, '#22272a'); g.addColorStop(1, '#070808');
    ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
    ctx.fillStyle = 'rgba(141,147,150,.12)';
    for (let x = 0; x < TW; x += 64) ctx.fillRect(x, 0, 2, TH);
    for (let y = 0; y < TH; y += 64) ctx.fillRect(0, y, TW, 2);
    // rivets
    for (let x = 32; x < TW; x += 64) for (const yy of [120, TH - 150]) {
      ctx.fillStyle = '#5a6063'; ctx.beginPath(); ctx.arc(x, yy, 6, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(x - 2, yy - 2, 2, 0, TAU); ctx.fill();
    }
    // hazard strip
    ctx.save(); ctx.beginPath(); ctx.rect(0, TH - 110, TW, 40); ctx.clip();
    for (let x = -60; x < TW + 60; x += 48) { ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.moveTo(x, TH - 70); ctx.lineTo(x + 24, TH - 70); ctx.lineTo(x + 64, TH - 110); ctx.lineTo(x + 40, TH - 110); ctx.fill(); }
    ctx.restore();
    bigNum(ctx, era, look, 512, 0.2, '#8d9396'); bigNum(ctx, era, look, 1536, 0.2, '#8d9396');
    const lines = titleLines(ctx, era.title, 520, 220);
    const top = 230;
    const bottom = drawTitle(ctx, lines, FRONT, top, (t, x, y) => { ctx.fillStyle = look.ink; ctx.fillText(t, x, y); });
    // scanlines through the title
    ctx.fillStyle = 'rgba(7,8,8,.5)';
    for (let y = top; y < bottom; y += 9) ctx.fillRect(FRONT - 300, y, 600, 3);
    kickerAndYear(ctx, era, i, look, { bottom });
    wrapDraw(ctx, 0, (x) => trackBlock(ctx, era, x, look, { ink: '#b9bebf' }));
    marquee(ctx, era.tracks.join('  ·  ').toUpperCase(), 52, 28, look.dim);
    marquee(ctx, 'BUILT 1998–2007 · RELEASED 2008 ▮▮▮', TH - 34, 28, '#ff3b30');
  },
  singles(ctx, era, i, look) {
    ctx.fillStyle = look.bg; ctx.fillRect(0, 0, TW, TH);
    const glow = ctx.createRadialGradient(FRONT, TH / 2, 20, FRONT, TH / 2, 520);
    glow.addColorStop(0, 'rgba(224,30,38,.28)'); glow.addColorStop(1, 'rgba(224,30,38,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, TW, TH);
    // signal line all the way round
    ctx.save(); ctx.strokeStyle = 'rgba(224,30,38,.6)'; ctx.lineWidth = 3; ctx.beginPath();
    const pts = [[0, 0], [100, 0], [120, -60], [140, 60], [160, -30], [180, 20], [200, 0], [512, 0]];
    for (let k = 0; k < 4; k++) pts.forEach(([px, py], j) => { const x = k * 512 + px; const y = TH / 2 + 300 + py; if (k === 0 && j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke(); ctx.restore();
    bigNum(ctx, era, look, 512, 0.2); bigNum(ctx, era, look, 1536, 0.2);
    const lines = titleLines(ctx, era.title, 500, 200);
    const bottom = drawTitle(ctx, lines, FRONT, 210, (t, x, y) => { ctx.fillStyle = look.ink; ctx.fillText(t, x, y); });
    kickerAndYear(ctx, era, i, look, { bottom: Math.min(bottom, 720) });
    wrapDraw(ctx, 0, (x) => trackBlock(ctx, era, x, look));
    marquee(ctx, era.singles.map((s) => s.title).join('  ·  ').toUpperCase(), 58, 32, look.dim);
    marquee(ctx, 'THE VAULT, REOPENED · 45 RPM · 2021–25', TH - 58, 34, '#e01e26', { font: 'Anton', weight: 400 });
  },
};

function bodyCanvas(era, i, scale) {
  const c = document.createElement('canvas');
  c.width = TW * scale; c.height = TH * scale;
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  (PAINT[era.id] || PAINT.appetite)(ctx, era, i, ERA_LOOK[era.id] || ERA_LOOK.appetite);
  return c;
}

/** The drum's lid: a record with the era's label. */
function capCanvas(era, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const s = size / 512;
  ctx.scale(s, s);
  const look = ERA_LOOK[era.id] || ERA_LOOK.appetite;
  ctx.fillStyle = '#0e0d0c'; ctx.fillRect(0, 0, 512, 512);
  for (let r = 250; r > 96; r -= 3.2) {
    ctx.strokeStyle = r % 2 < 1 ? '#1d1b19' : '#121110';
    ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(256, 256, r, 0, TAU); ctx.stroke();
  }
  const [lbg, lnk] = look.label;
  ctx.fillStyle = lbg; ctx.beginPath(); ctx.arc(256, 256, 92, 0, TAU); ctx.fill();
  ctx.fillStyle = lnk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '500 13px "IBM Plex Mono"'; ctx.fillText(era.label.top.toUpperCase(), 256, 206);
  ctx.font = '400 34px Anton';
  let mid = era.label.mid;
  while (ctx.measureText(mid).width > 150) ctx.font = `400 ${parseInt(ctx.font, 10) - 2}px Anton`;
  ctx.fillText(mid, 256, 258);
  ctx.font = '500 11px "IBM Plex Mono"'; ctx.fillText(era.label.bottom.toUpperCase(), 256, 304);
  ctx.fillStyle = '#0b0a09'; ctx.beginPath(); ctx.arc(256, 256, 7, 0, TAU); ctx.fill();
  return c;
}

// faded mirror under each drum (desktop only)
const REFLECT_VS = /* glsl */`
  varying vec2 vUv; varying float vY;
  void main(){ vUv = uv; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const REFLECT_FS = /* glsl */`
  uniform sampler2D map; uniform float uOpacity; uniform float uHalf; varying vec2 vUv; varying float vY;
  void main(){
    vec4 c = texture2D(map, vUv);
    float f = 1.0 - smoothstep(-uHalf, -uHalf * 0.55, vY); // strongest at the base line, gone a short way down
    float a = uOpacity * f * f;
    gl_FragColor = vec4(c.rgb * a, a);
    #include <colorspace_fragment>
  }`;

/**
 * @param {HTMLElement} host  element the canvas fills (position: relative or absolute)
 * @param {object} opts
 * @param {Array} opts.eras
 * @param {(i:number)=>void} [opts.onPick]   click on a drum
 * @param {(i:number)=>void} [opts.onHover]  hover changes (-1 for none)
 * @param {HTMLElement} [opts.pointerTarget] element that receives pointer input (default: the canvas)
 * @param {()=>({cx:number, cy:number, unit:number})} [opts.layout] where the active drum stands, in CSS px of the host, and px per world unit
 * @param {object} [opts.arc] { step, rx, rz, reach, fit } arc shape, how many neighbours show either side, and how many the default layout fits in
 */
export async function createCylinders(host, opts) {
  const { eras, onPick, onHover } = opts;
  const N = eras.length;
  await Promise.all([
    document.fonts.load('400 100px Anton'),
    document.fonts.load('500 30px "IBM Plex Mono"'),
  ]).catch(() => {});

  const renderer = new THREE.WebGLRenderer({ antialias: !perfLite, alpha: true, powerPreference: 'default' });
  tuneRenderer(renderer);
  probeGpu(renderer);
  const lite = perfLite; // after the probe: it may have flipped the tier
  const arc = { step: 0.62, rx: 3.0, rz: 3.6, reach: lite ? 1.15 : 2.2, ...(opts.arc || {}) };
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? quality.drawCap : 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.className = 'cyl-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(ERA_LOOK[eras[0].id]?.bg || '#0b0a09');
  const fogTarget = fogColor.clone();
  scene.fog = new THREE.Fog(fogColor, 8, 16);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);

  let pmrem = null;
  if (!lite) {
    pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, 0.04).texture;
    scene.environmentIntensity = 0.22; // subtle reflections
    room.dispose?.();
  }

  // ---------- lights: red key, warm fill, rim from behind ----------
  scene.add(new THREE.HemisphereLight(0x4a3c36, 0x080505, 0.8));
  const key = new THREE.SpotLight(0xe01e26, 34, 30, 0.5, 0.7, 1.2);
  key.position.set(-6, 3, 3.5);
  key.target.position.set(0, 0, 0);
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xfff0e0, 2.1);
  fill.position.set(2.5, 1.5, 7);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffe2c4, 3.2);
  rim.position.set(3, 4, -6);
  scene.add(rim);
  const rimRed = new THREE.PointLight(0xe01e26, 30, 12, 1.5);
  rimRed.position.set(-3, 1.5, -3);
  scene.add(rimRed);
  const hoverLight = new THREE.PointLight(0xfff0dd, 0, 5, 1.6);
  scene.add(hoverLight);

  // ---------- drums ----------
  const segs = lite ? 40 : 96;
  const texScale = lite ? 0.5 : 1;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const bodyGeo = new THREE.CylinderGeometry(R, R, H, segs, 1, true);
  const capGeo = new THREE.CircleGeometry(R, segs);
  const rimGeo = new THREE.TorusGeometry(R + 0.012, 0.035, 8, segs);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x1b1918, metalness: 0.85, roughness: 0.32 });
  const reflectGeo = lite ? null : new THREE.CylinderGeometry(R, R, H, 48, 1, true);
  const carousel = new THREE.Group();
  scene.add(carousel);

  const drums = [];
  for (const [i, era] of eras.entries()) {
    await yieldFrame(); // one drum (two canvases + textures) per task, so the build never blocks a scroll frame
    const tex = new THREE.CanvasTexture(bodyCanvas(era, i, texScale));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAniso);
    const capTex = new THREE.CanvasTexture(capCanvas(era, lite ? 256 : 512));
    capTex.colorSpace = THREE.SRGBColorSpace;
    renderer.initTexture(tex); renderer.initTexture(capTex); // upload now, inside this drum's task, not all in the first visible frame
    const mat = new THREE.MeshStandardMaterial({
      map: tex, roughness: 0.58, metalness: 0.08,
      emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0,
    });
    const capMat = new THREE.MeshStandardMaterial({ map: capTex, roughness: 0.35, metalness: 0.2 });

    const group = new THREE.Group(); // placed on the arc
    const spin = new THREE.Group(); // turns around its own axis
    group.add(spin);
    const body = new THREE.Mesh(bodyGeo, mat);
    body.rotation.y = Math.PI; // u = 0.5 (the title) faces +z at rest
    const top = new THREE.Mesh(capGeo, capMat);
    top.rotation.x = -Math.PI / 2; top.position.y = H / 2;
    const bot = new THREE.Mesh(capGeo, capMat);
    bot.rotation.x = Math.PI / 2; bot.position.y = -H / 2;
    const r1 = new THREE.Mesh(rimGeo, rimMat); r1.rotation.x = Math.PI / 2; r1.position.y = H / 2;
    const r2 = r1.clone(); r2.position.y = -H / 2;
    spin.add(body, top, bot, r1, r2);
    for (const m of [body, top, bot, r1, r2]) m.userData.drum = i;

    let reflect = null;
    if (reflectGeo) {
      reflect = new THREE.Mesh(reflectGeo, new THREE.ShaderMaterial({
        uniforms: { map: { value: tex }, uOpacity: { value: 0.16 }, uHalf: { value: H / 2 } },
        vertexShader: REFLECT_VS, fragmentShader: REFLECT_FS, transparent: true, depthWrite: false,
      }));
      reflect.scale.y = -1;
      reflect.rotation.y = Math.PI;
      group.add(reflect);
    }
    carousel.add(group);
    drums.push({
      era, group, spin, body, mat, capMat, tex, capTex, reflect,
      angle: reducedMotion ? 0 : (i * 1.3) % TAU - 0.4, vel: 0, lift: 0, glow: 0,
    });
  }

  // ---------- state ----------
  let disposed = false;
  const state = { lastActive: -1, cur: 0, target: 0, hover: -1, drag: null, visible: true, running: false };

  function place(d, k) {
    const g = d * arc.step;
    const ad = Math.abs(d);
    const x = Math.sin(g) * arc.rx;
    const z = (Math.cos(g) - 1) * arc.rz;
    const show = 1 - smooth(arc.reach - 0.35, arc.reach + 0.25, ad);
    const s = show * (1 - Math.min(ad, 2) * 0.04);
    k.group.position.set(x, k.lift * 0.32, z);
    k.group.scale.setScalar(Math.max(0.0001, s));
    k.group.visible = show > 0.01;
    k.group.rotation.y = -g * 0.35; // turn slightly toward the centre of the arc
    if (k.reflect) {
      k.reflect.position.y = -H - k.lift * 0.64 - 0.06;
      k.reflect.material.uniforms.uOpacity.value = 0.16 * (1 - Math.min(ad, 1.5) * 0.4);
    }
  }

  // ---------- sizing ----------
  let W = 1; let Hh = 1;
  let unitCache = 100; // px per world unit, for drag speed
  const unitPx = () => unitCache;
  function resize() {
    W = Math.max(1, host.clientWidth); Hh = Math.max(1, host.clientHeight);
    renderer.setSize(W, Hh, false);
    camera.aspect = W / Hh;
    const lay = opts.layout ? opts.layout(W, Hh) : null;
    const span = (Math.sin((arc.fit ?? Math.min(arc.reach, 1.6)) * arc.step) * arc.rx + R + 0.2) * 2;
    const unit = lay?.unit || Math.min(Hh / (H + 1.1), W / span);
    const cx = lay?.cx ?? W / 2;
    const cy = lay?.cy ?? Hh / 2;
    const dist = Hh / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * unit);
    camera.position.set(0, dist * 0.1, dist);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(W, Hh, W / 2 - cx, Hh / 2 - cy, W, Hh);
    camera.near = Math.max(0.1, dist - 12); camera.far = dist + 20;
    scene.fog.near = dist + 1.5; scene.fog.far = dist + arc.rz * 2.6;
    camera.updateProjectionMatrix();
    unitCache = unit;
    render();
  }
  const ro = new ResizeObserver(() => resize());
  ro.observe(host);

  // ---------- input ----------
  const target = opts.pointerTarget || canvas;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hitList = drums.map((k) => k.spin);
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return -1;
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(hitList.filter((s, i) => drums[i].group.visible), true)[0];
    return hit ? hit.object.userData.drum : -1;
  }
  const setHover = (i) => {
    if (i === state.hover) return;
    state.hover = i;
    target.style.cursor = i >= 0 ? 'grab' : '';
    onHover?.(i);
    wake();
  };
  const onDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const i = pick(e);
    if (i < 0) return;
    if (e.pointerType === 'mouse') e.preventDefault(); // no text selection while spinning
    const k = drums[i];
    state.drag = { i, id: e.pointerId, x0: e.clientX, y0: e.clientY, lastX: e.clientX, lastT: performance.now(), moved: 0, type: e.pointerType };
    k.vel = 0;
    target.style.cursor = 'grabbing';
    wake();
  };
  const onMove = (e) => {
    const d = state.drag;
    if (!d) {
      if (e.pointerType === 'mouse') setHover(pick(e));
      return;
    }
    if (e.pointerId !== d.id) return;
    const now = performance.now();
    const dx = e.clientX - d.lastX;
    d.moved = Math.max(d.moved, Math.abs(e.clientX - d.x0));
    // on touch, a mostly vertical swipe is a page scroll: let it go
    if (d.type !== 'mouse' && d.moved < 8 && Math.abs(e.clientY - d.y0) > 10) { state.drag = null; return; }
    if (d.moved > 6 && !d.captured) { try { target.setPointerCapture(e.pointerId); } catch { /* not capturable */ } d.captured = true; }
    const k = drums[d.i];
    const da = (dx / (R * 2 * unitPx())) * 1.6;
    k.angle += da;
    const dt = Math.max(8, now - d.lastT) / 1000;
    k.vel = k.vel * 0.5 + (da / dt) * 0.5;
    d.lastX = e.clientX; d.lastT = now;
    wake();
  };
  const onUp = (e) => {
    const d = state.drag;
    if (!d || e.pointerId !== d.id) return;
    state.drag = null;
    target.style.cursor = state.hover >= 0 ? 'grab' : '';
    if (performance.now() - d.lastT > 90) drums[d.i].vel = 0;
    drums[d.i].vel = clamp(drums[d.i].vel, -14, 14);
    if (d.moved < 6) onPick?.(d.i);
  };
  const onLeave = () => { if (!state.drag) setHover(-1); };
  target.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  target.addEventListener('pointerleave', onLeave);

  const adapt = adaptiveResolution({ max: renderer.getPixelRatio(), min: lite ? quality.floor : 1, apply: (pr) => { renderer.setPixelRatio(pr); resize(); } });
  await warmUp(renderer, scene, camera); // shaders compile off the main thread before the first frame
  // ---------- loop ----------
  const io = new IntersectionObserver(([e]) => { state.visible = e.isIntersecting; if (state.visible) wake(); }, { rootMargin: '10% 0px' });
  io.observe(host);
  const sceneId = 'drums' + (host.id || host.className || '');
  registerScene(sceneId, host);
  const onVis = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVis);

  let last = performance.now();
  let raf = 0;
  let idleFrames = 0;
  function wake() {
    if (state.running || disposed) return;
    state.running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  const autoSpin = reducedMotion ? 0 : 0.16;
  function frame(now) {
    raf = 0;
    if (disposed || !state.visible || document.hidden) { state.running = false; return; }
    if (!sceneTurn(sceneId)) { raf = requestAnimationFrame(frame); return; } // lite: another scene has the screen this frame
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let moving = autoSpin > 0;

    const prev = state.cur;
    state.cur = reducedMotion ? state.target : state.cur + (state.target - state.cur) * (1 - Math.exp(-dt * 7));
    if (Math.abs(state.target - state.cur) < 0.0005) state.cur = state.target;
    if (state.cur !== prev) moving = true;

    fogColor.lerp(fogTarget, 1 - Math.exp(-dt * 4));
    const act = Math.round(state.cur);
    if (act !== state.lastActive) {
      // the drum arriving in the centre turns its title to the viewer, then spins on
      state.lastActive = act;
      const k = drums[act];
      if (k && !reducedMotion) { k.facing = k.angle + ((((-k.angle) % TAU) + TAU + Math.PI) % TAU - Math.PI); k.vel = 0; }
    }

    drums.forEach((k, i) => {
      const hov = state.hover === i || state.drag?.i === i;
      const lt = hov ? 1 : 0;
      const nl = reducedMotion ? lt : k.lift + (lt - k.lift) * (1 - Math.exp(-dt * 10));
      if (Math.abs(nl - k.lift) > 0.001) moving = true;
      k.lift = Math.abs(nl - lt) < 0.001 ? lt : nl;
      k.mat.emissiveIntensity = k.lift * 0.32;
      if (k.facing !== undefined && (state.drag?.i === i || Math.abs(k.vel) > 0.5)) k.facing = undefined;
      if (k.facing !== undefined) {
        k.angle += (k.facing - k.angle) * (1 - Math.exp(-dt * 3.5));
        moving = true;
        if (Math.abs(k.facing - k.angle) < 0.01) k.facing = undefined;
      } else if (!state.drag || state.drag.i !== i) {
        k.vel *= Math.exp(-dt * 2.2);
        if (Math.abs(k.vel) > 0.002) moving = true; else k.vel = 0;
        const active = Math.round(state.cur) === i;
        k.angle += (k.vel + autoSpin * (active ? 1.25 : 0.8) * (i % 2 ? -1 : 1)) * dt;
      }
      k.spin.rotation.y = k.angle;
      place(i - state.cur, k);
    });
    if (state.hover >= 0) {
      const g = drums[state.hover].group;
      hoverLight.position.set(g.position.x + 0.6, 0.8, g.position.z + 2.2);
      hoverLight.intensity = 9 * drums[state.hover].lift;
    } else hoverLight.intensity = 0;

    renderer.render(scene, camera);
    if (isPrimary(sceneId)) adapt();
    if (moving || state.drag) idleFrames = 0; else idleFrames += 1;
    if (idleFrames > 30) { state.running = false; return; } // asleep until something changes
    state.running = true;
    raf = requestAnimationFrame(frame);
  }
  function render() {
    drums.forEach((k, i) => { k.spin.rotation.y = k.angle; place(i - state.cur, k); });
    renderer.render(scene, camera);
  }

  const api = {
    canvas,
    /** float era index the carousel should centre (driven from scroll) */
    setProgress(f) { state.target = clamp(f, 0, N - 1); wake(); },
    /** jump straight to an index (no easing) */
    snap(f) { state.target = state.cur = clamp(f, 0, N - 1); fogColor.copy(fogTarget); render(); wake(); },
    setTint(hex) { fogTarget.set(hex); wake(); },
    get active() { return Math.round(state.cur); },
    get hover() { return state.hover; },
    resize,
    /** dev/test: give drum i a spin as if dragged */
    kick(i, v = 6) { drums[i].vel = v; wake(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      target.removeEventListener('pointerdown', onDown);
      target.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      target.style.cursor = '';
      drums.forEach((k) => { k.tex.dispose(); k.capTex.dispose(); k.mat.dispose(); k.capMat.dispose(); k.reflect?.material.dispose(); });
      bodyGeo.dispose(); capGeo.dispose(); rimGeo.dispose(); rimMat.dispose(); reflectGeo?.dispose();
      scene.environment?.dispose(); pmrem?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };

  resize();
  wake();
  return api;
}
