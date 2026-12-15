// Procedural fan art drawn on 2D canvases: xerox gig flyers, type cards,
// tour posters and ticket stubs. All original: Anton + Plex Mono type,
// halftone, photocopy grit. No logos, photos, cover art or lyrics.

export const INK = '#0b0a09';
export const BLOOD = '#b3121b';
export const HOT = '#e01e26';
export const BONE = '#e9e1d0';
const DISPLAY = 'Anton, Impact, "Arial Narrow", sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

export async function fontsReady() {
  try {
    await Promise.all([
      document.fonts.load(`100px Anton`),
      document.fonts.load(`500 20px "IBM Plex Mono"`),
    ]);
  } catch { /* fall back to system faces */ }
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

/** Draws text as wide as `maxW`, capped at `maxSize`. Returns the size used. */
function fitText(ctx, text, x, y, maxW, maxSize, { font = DISPLAY, align = 'left', stroke = 0 } = {}) {
  ctx.font = `${maxSize}px ${font}`;
  const w = ctx.measureText(text).width;
  const size = Math.min(maxSize, (maxSize * maxW) / Math.max(1, w));
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  if (stroke) { ctx.lineWidth = stroke; ctx.strokeText(text, x, y); } else ctx.fillText(text, x, y);
  return size;
}

function mono(ctx, text, x, y, size, color, { align = 'left', spacing = 0.18 } = {}) {
  ctx.font = `500 ${size}px ${MONO}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${size * spacing}px`;
  ctx.fillText(text.toUpperCase(), x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

/** Halftone disc: dots shrink with distance from the centre. */
function halftone(ctx, cx, cy, r, step, color, rand) {
  ctx.fillStyle = color;
  for (let y = cy - r; y < cy + r; y += step) {
    for (let x = cx - r; x < cx + r; x += step) {
      const ox = ((y / step) | 0) % 2 ? step / 2 : 0;
      const d = Math.hypot(x + ox - cx, y - cy) / r;
      if (d > 1) continue;
      const s = (1 - d) * step * 0.62 * (0.85 + rand() * 0.3);
      if (s < 0.4) continue;
      ctx.beginPath();
      ctx.arc(x + ox, y, s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Photocopy grit: speckle, toner streaks, uneven edges. */
function xerox(ctx, w, h, rand, { ink = INK, amount = 1 } = {}) {
  const n = Math.round(w * h * 0.004 * amount);
  for (let i = 0; i < n; i++) {
    const s = rand() < 0.92 ? 1 + rand() * 1.6 : 2 + rand() * 4;
    ctx.globalAlpha = 0.15 + rand() * 0.55;
    ctx.fillStyle = rand() < 0.7 ? ink : BONE;
    ctx.fillRect(rand() * w, rand() * h, s, s * (0.6 + rand()));
  }
  // toner streaks
  for (let i = 0; i < 5 * amount; i++) {
    ctx.globalAlpha = 0.05 + rand() * 0.08;
    ctx.fillStyle = ink;
    ctx.fillRect(0, rand() * h, w, 1 + rand() * 3);
  }
  ctx.globalAlpha = 1;
  // edge burn
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function stars(ctx, n, w, h, color, rand) {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) star(ctx, rand() * w, rand() * h, 6 + rand() * 14, rand() * Math.PI);
}
function star(ctx, x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.42 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

/** A stylised rose head (our own drawing): spiral petals in two reds. */
export function drawRose(ctx, x, y, r, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = BLOOD;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.moveTo(0, 0);
    ctx.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.6, a - 1.6, a + 1.6);
  }
  ctx.fill();
  ctx.strokeStyle = '#5c060b';
  ctx.lineWidth = Math.max(1, r * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let t = 0; t < 4.2 * Math.PI; t += 0.15) {
    const rr = (t / (4.2 * Math.PI)) * r * 0.78;
    ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr);
  }
  ctx.stroke();
  ctx.fillStyle = HOT;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- gallery
export const galleryTiles = [
  { kind: 'flyer', top: 'Live on', big: 'The Strip', meta: 'West Hollywood · 1985', seed: 11 },
  { kind: 'type', big: '1987', sub: 'The year the debut dropped', seed: 21, invert: true },
  { kind: 'spot', big: 'Troubadour', meta: 'Santa Monica Blvd · Club night', seed: 31 },
  { kind: 'flyer', top: 'Late show', big: 'The Roxy', meta: 'Sunset Blvd · All ages', seed: 41, red: true },
  { kind: 'type', big: 'No Plan B', sub: 'Five kids, one rehearsal room', seed: 51 },
  { kind: 'spot', big: 'Rio 91', meta: 'Rock in Rio II · Maracanã', seed: 61, red: true },
  { kind: 'flyer', top: 'London', big: 'Marquee', meta: 'First UK shows · 1987', seed: 71 },
  { kind: 'type', big: 'Still Loud', sub: 'Four decades on', seed: 81, invert: true },
];

export function drawTile(t, w = 600, h = 800) {
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  const rand = rng(t.seed);
  const pad = w * 0.08;

  if (t.kind === 'flyer') {
    ctx.fillStyle = t.red ? BLOOD : BONE;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = t.red ? INK : BLOOD;
    ctx.fillRect(0, h * 0.58, w, h * 0.42);
    halftone(ctx, w * 0.72, h * 0.32, w * 0.5, 14, t.red ? '#5c060b' : '#c9bfab', rand);
    ctx.fillStyle = INK;
    fitText(ctx, t.top.toUpperCase(), pad, h * 0.2, w * 0.55, h * 0.12);
    ctx.save();
    ctx.translate(pad * 0.7, h * 0.56);
    ctx.rotate(-0.06);
    ctx.fillStyle = INK;
    fitText(ctx, t.big.toUpperCase(), 0, 0, w - pad * 1.6, h * 0.3);
    ctx.restore();
    mono(ctx, t.meta, pad, h * 0.7, w * 0.032, t.red ? BONE : BONE);
    stars(ctx, 4, w, h * 0.2, t.red ? BONE : HOT, rand);
    ctx.fillStyle = t.red ? BONE : BONE;
    ctx.fillRect(pad, h * 0.74, w - pad * 2, 3);
    mono(ctx, 'Doors 9pm', pad, h * 0.81, w * 0.05, t.red ? BONE : BONE, { spacing: 0.06 });
  } else if (t.kind === 'type') {
    const bg = t.invert ? BONE : INK;
    const fg = t.invert ? INK : BONE;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // ghosted repeat
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = fg;
    for (let i = 0; i < 9; i++) fitText(ctx, t.big.toUpperCase(), -w * 0.05, h * 0.12 + i * h * 0.11, w * 1.2, h * 0.14);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(w / 2, h * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = HOT;
    ctx.textBaseline = 'middle';
    fitText(ctx, t.big.toUpperCase(), 0, 0, h * 0.86, w * 0.7, { align: 'center' });
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
    mono(ctx, t.sub, pad, h - pad, w * 0.03, fg);
  } else {
    // spotlight card
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(w / 2, 0, w / 2, h);
    g.addColorStop(0, 'rgba(233,225,208,0.0)');
    g.addColorStop(1, t.red ? 'rgba(224,30,38,0.55)' : 'rgba(233,225,208,0.35)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(w * 0.45, 0); ctx.lineTo(w * 0.55, 0); ctx.lineTo(w * 0.95, h); ctx.lineTo(w * 0.05, h);
    ctx.fill();
    halftone(ctx, w / 2, h * 0.86, w * 0.42, 12, t.red ? HOT : BONE, rand);
    ctx.fillStyle = BONE;
    fitText(ctx, t.big.toUpperCase(), w / 2, h * 0.3, w - pad * 2, h * 0.25, { align: 'center' });
    ctx.strokeStyle = HOT;
    fitText(ctx, t.big.toUpperCase(), w / 2 + 6, h * 0.3 + 6, w - pad * 2, h * 0.25, { align: 'center', stroke: 2 });
    mono(ctx, t.meta, w / 2, h * 0.38, w * 0.03, BONE, { align: 'center' });
  }
  mono(ctx, 'Fan art · unofficial', w - pad * 0.6, pad * 0.75, w * 0.022, t.kind === 'type' && t.invert ? INK : t.red && t.kind === 'flyer' ? INK : BONE, { align: 'right' });
  xerox(ctx, w, h, rand, { amount: 1 });
  return c;
}

// ---------------------------------------------------------------- posters + stubs
export const livePieces = [
  { kind: 'poster', tour: 'Appetite for Destruction Tour', years: '1987 – 1988', cities: ['London', 'New York', 'Los Angeles', 'Tokyo'], seed: 101 },
  { kind: 'stub', venue: 'Alpine Valley', city: 'East Troy, WI', date: '24 May 1991', tour: 'Use Your Illusion Tour · Opening night', seed: 102 },
  { kind: 'poster', tour: 'Use Your Illusion Tour', years: '1991 – 1993', cities: ['East Troy', 'Rio de Janeiro', 'Paris', 'Buenos Aires'], seed: 103, red: true },
  { kind: 'stub', venue: 'The Troubadour', city: 'West Hollywood, CA', date: '1 Apr 2016', tour: 'Not in This Lifetime… · Warm-up show', seed: 104 },
  { kind: 'poster', tour: 'Not in This Lifetime… Tour', years: '2016 – 2019', cities: ['Las Vegas', 'Mexico City', 'Melbourne', 'Lisbon'], seed: 105, bone: true },
];

export function drawPiece(p) {
  return p.kind === 'stub' ? drawStub(p) : drawPoster(p);
}

function drawPoster(p, w = 512, h = 768) {
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  const rand = rng(p.seed);
  const bg = p.red ? BLOOD : p.bone ? BONE : INK;
  const fg = p.bone ? INK : BONE;
  const acc = p.red ? INK : HOT;
  const pad = 34;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // sunburst rays
  ctx.save();
  ctx.translate(w / 2, h * 0.42);
  ctx.fillStyle = p.red ? '#8e0d15' : p.bone ? '#d8ceb9' : '#1b1715';
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, -40); ctx.lineTo(w, 40); ctx.fill();
  }
  ctx.restore();
  halftone(ctx, w / 2, h * 0.42, w * 0.34, 11, acc, rand);
  drawRose(ctx, w / 2, h * 0.42, w * 0.16, rand() * 3);
  ctx.fillStyle = fg;
  mono(ctx, 'Live · on tour', pad, pad + 14, 15, fg);
  mono(ctx, p.years, w - pad, pad + 14, 15, fg, { align: 'right' });
  // tour name, stacked
  const words = p.tour.toUpperCase().split(' ');
  const mid = Math.ceil(words.length / 2);
  const l1 = words.slice(0, mid).join(' ');
  const l2 = words.slice(mid).join(' ');
  ctx.fillStyle = fg;
  fitText(ctx, l1, pad, h * 0.75, w - pad * 2, 90);
  ctx.fillStyle = p.red ? INK : HOT;
  fitText(ctx, l2, pad, h * 0.75 + 74, w - pad * 2, 80);
  ctx.fillStyle = fg;
  ctx.fillRect(pad, h - 78, w - pad * 2, 2);
  mono(ctx, p.cities.join(' · '), pad, h - 52, 14, fg, { spacing: 0.1 });
  mono(ctx, 'Fan-made poster · not official', pad, h - 28, 11, fg, { spacing: 0.12 });
  xerox(ctx, w, h, rand, { ink: p.bone ? INK : '#000', amount: 0.8 });
  return c;
}

function drawStub(p, w = 1024, h = 400) {
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  const rand = rng(p.seed);
  ctx.fillStyle = BONE;
  ctx.fillRect(0, 0, w, h);
  // coloured band + stub
  ctx.fillStyle = BLOOD;
  ctx.fillRect(0, 0, w, 64);
  ctx.fillStyle = '#ddd3bf';
  ctx.fillRect(w * 0.74, 64, w * 0.26, h - 64);
  // perforation
  ctx.fillStyle = INK;
  for (let y = 74; y < h; y += 18) { ctx.beginPath(); ctx.arc(w * 0.74, y, 3.2, 0, Math.PI * 2); ctx.fill(); }
  mono(ctx, 'Admit one · general admission', 32, 42, 20, BONE);
  mono(ctx, 'Fan keepsake', w - 32, 42, 18, BONE, { align: 'right' });
  ctx.fillStyle = INK;
  fitText(ctx, p.venue.toUpperCase(), 32, 196, w * 0.66, 120);
  mono(ctx, p.city, 34, 244, 22, INK);
  ctx.fillStyle = HOT;
  fitText(ctx, p.date.toUpperCase(), 32, 324, w * 0.5, 64);
  mono(ctx, p.tour, 34, h - 30, 16, INK, { spacing: 0.08 });
  // stub side
  ctx.save();
  ctx.translate(w * 0.87, h * 0.58);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = INK;
  fitText(ctx, 'NO. ' + String(1000 + Math.floor(rand() * 8999)), 0, 18, h * 0.62, 64, { align: 'center' });
  ctx.restore();
  mono(ctx, 'Not a real ticket', w * 0.87, h - 30, 12, INK, { align: 'center', spacing: 0.06 });
  xerox(ctx, w, h, rand, { amount: 0.6 });
  return c;
}
