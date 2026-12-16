// The band name as type, at first paint. The hero's GUNS N' ROSES is rusted-chrome
// 3D letters drawn by WebGL (src/three/stage.js), which takes a moment to warm up;
// until then this DOM title stands exactly where the 3D one will be, then crossfades
// into it (.hero--gl). Without WebGL it simply stays.
//
// Placement: the 3D title's front face, projected with the stage camera's rest pose
// (the same constants as stage.js), and replaced by the stage's own measurement
// (setRect) once it exists.

// the title's world box (front face), from TextGeometry with stage.js's settings
const BOX = {
  wide: { x: 4.663, y0: -0.386, y1: 1.177, z: -1.005, lines: 1 },
  narrow: { x: 2.464, y0: -1.656, y1: 1.457, z: -1.005, lines: 2 },
};
const CAM = [0, 1.7, 11];
const LOOK = [0, 2.3, 0];

function projectRect(aspect) {
  const narrow = aspect < 0.9;
  const b = narrow ? BOX.narrow : BOX.wide;
  const fov = (narrow ? 52 : aspect < 1.4 ? 46 : 38) * Math.PI / 180;
  const f = LOOK.map((v, i) => v - CAM[i]);
  const fl = Math.hypot(...f); f.forEach((v, i) => { f[i] = v / fl; });
  // right = f × up(0,1,0); up' = right × f
  const r = [-f[2], 0, f[0]]; const rl = Math.hypot(...r); r.forEach((v, i) => { r[i] = v / rl; });
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const t = Math.tan(fov / 2);
  let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
  for (const [px, py] of [[-b.x, b.y0], [b.x, b.y0], [-b.x, b.y1], [b.x, b.y1]]) {
    const d = [px - CAM[0], py - CAM[1], b.z - CAM[2]];
    const zc = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
    const nx = (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / (zc * t * aspect);
    const ny = (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / (zc * t);
    const sx = (nx + 1) / 2, sy = (1 - ny) / 2;
    x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
  }
  return { left: x0, top: y0, width: x1 - x0, height: y1 - y0, lines: b.lines };
}

export function initHeroName(hero) {
  const el = hero?.querySelector('[data-hero-name]');
  if (!el) return { setRect() {} };
  const lines = [...el.children];
  const ctx = document.createElement('canvas').getContext('2d');
  let glRect = null;

  function fit() {
    const W = hero.clientWidth, H = hero.clientHeight;
    if (!W || !H) return;
    const rect = glRect || projectRect(W / H);
    const two = rect.lines === 2;
    el.classList.toggle('hero__name--two', two);
    // ink metrics of each line at 100px, in the face the page actually has right now
    const family = getComputedStyle(el).fontFamily;
    ctx.font = `100px ${family}`;
    const texts = (two ? lines.map((s) => s.textContent) : [lines.map((s) => s.textContent).join(' ')]).map((s) => s.toUpperCase());
    const ms = texts.map((s) => ctx.measureText(s));
    const inkW = Math.max(...ms.map((m) => m.actualBoundingBoxLeft + m.actualBoundingBoxRight));
    const fs = 100 * (rect.width * W) / inkW;
    const k = fs / 100;
    const m0 = ms[0];
    // line box of line-height 1: baseline at half-leading + font ascent
    const fa = m0.fontBoundingBoxAscent * k, fd = m0.fontBoundingBoxDescent * k;
    const baseline = (fs - (fa + fd)) / 2 + fa;
    const inkTop = baseline - m0.actualBoundingBoxAscent * k;
    el.style.fontSize = `${fs.toFixed(2)}px`;
    el.style.left = `${((rect.left + rect.width / 2) * W).toFixed(1)}px`;
    el.style.top = `${(rect.top * H - inkTop).toFixed(1)}px`;
    if (two) {
      // the 3D lines sit 1.55 units apart, where one line's ink is ~1.52 units tall:
      // pitch the second line from the measured ink height, not from the em
      const inkH = (m0.actualBoundingBoxAscent + m0.actualBoundingBoxDescent) * k;
      lines[1].style.marginTop = `${(inkH * (1.55 / 1.519) - fs).toFixed(1)}px`;
    } else lines[1].style.marginTop = '';
    el.classList.add('is-placed');
  }
  fit();
  document.fonts?.ready.then(fit);
  window.addEventListener('resize', fit);
  return {
    /** the WebGL title's own screen rect (fractions of the hero) */
    setRect(r) { glRect = r; fit(); },
  };
}
