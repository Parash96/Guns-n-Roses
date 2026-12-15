// Shared toy-figure kit: vinyl-collectible proportions built in code.
// Figures face +Z. Their own left hand is on +X.
//
// The head is a sculpted (deformed) sphere with painted-on features. Hair is a
// scalp shell with a natural hairline plus tapered locks. The head, its face and
// its hair each merge into one mesh with vertex colours, so a figure costs only a
// few draw calls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------------- materials + primitives ---------------- */

const matCache = new Map();
/** Cached vinyl-like material. */
export function mat(color, { rough = 0.48, metal = 0, emissive } = {}) {
  const key = `${color}|${rough}|${metal}|${emissive}`;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({
      color, roughness: rough, metalness: metal,
      emissive: emissive ?? 0x000000, emissiveIntensity: emissive ? 0.6 : 0,
    }));
  }
  return matCache.get(key);
}
/** Cached material that takes its colour from the geometry's vertex colours. */
export function vmat({ rough = 0.5, metal = 0, side = THREE.FrontSide } = {}) {
  const key = `v|${rough}|${metal}|${side}`;
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, side }));
  return matCache.get(key);
}

export function mesh(geo, material, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  return m;
}

// shared low-poly geometry, reused by every figure
const geoCache = new Map();
const cached = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };
export const box = (w, h, d, r = 0.06) => cached(`b${w}|${h}|${d}|${r}`, () => (r < 0.006 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, r < 0.025 ? 1 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01))));
export const sphere = (r, w = 20, h = 14) => cached(`s${r}|${w}|${h}`, () => new THREE.SphereGeometry(r, w, h));
export const cyl = (rt, rb, h, s = 20, open = false) => cached(`c${rt}|${rb}|${h}|${s}|${open}`, () => new THREE.CylinderGeometry(rt, rb, h, s, 1, open));
export const capsule = (r, len) => cached(`p${r}|${len}`, () => new THREE.CapsuleGeometry(r, len, 5, 12));

/** Deterministic random so every figure looks the same on every load. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Collects geometries with a flat colour each, then merges them into one vertex-coloured mesh. */
export class Merge {
  constructor() { this.geos = []; }
  /** color: a hex, or null to keep the geometry's own colour attribute. */
  add(geo, color, t = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'color' && color === null)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    const m = t.matrix ?? new THREE.Matrix4().compose(
      new V3(t.x ?? 0, t.y ?? 0, t.z ?? 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0)),
      new V3(t.sx ?? 1, t.sy ?? 1, t.sz ?? 1),
    );
    g.applyMatrix4(m);
    if (color !== null) {
      const c = new THREE.Color(color);
      const n = g.attributes.position.count;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    this.geos.push(g);
    return g;
  }
  build(material) {
    if (!this.geos.length) return null;
    const g = mergeGeometries(this.geos);
    for (const x of this.geos) x.dispose();
    this.geos = [];
    const m = new THREE.Mesh(g, material);
    m.castShadow = true;
    return m;
  }
}

/** Matrix that puts local +Z along normal n at point p (local +X stays roughly horizontal). */
function frameAt(p, n, { roll = 0, scale = 1 } = {}) {
  const z = n.clone().normalize();
  const x = new V3(1, 0, 0).addScaledVector(z, -z.x).normalize();
  const y = new V3().crossVectors(z, x);
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  if (roll) m.multiply(new THREE.Matrix4().makeRotationZ(roll));
  if (scale !== 1) m.multiply(new THREE.Matrix4().makeScale(scale, scale, scale));
  m.setPosition(p);
  return m;
}

/**
 * A tapered tube along a curve: hair locks, brows, lips, lash lines.
 * profile: 'tip' (full at the root, pointed at the end), 'both' (pointed at both ends),
 * 'brow' (thick start, thin end), 'round' (constant).
 * out: a fixed Vector3 for the "thickness" direction, or null for radial from the origin.
 */
export function strand(points, { r = 0.03, flat = 0.5, out = null, profile = 'tip', seg = 10, radial = 5, root = null, tip = null, color = 0xffffff } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const pos = [], col = [], idx = [];
  const P = new V3(), T = new V3(), O = new V3(), B = new V3();
  const cRoot = new THREE.Color(root ?? color), cTip = new THREE.Color(tip ?? root ?? color), c = new THREE.Color();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    curve.getPointAt(t, P);
    curve.getTangentAt(t, T);
    if (out) O.copy(out); else O.set(P.x, P.y * 0.4, P.z);
    O.addScaledVector(T, -O.dot(T));
    if (O.lengthSq() < 1e-8) O.set(0, 0, 1).addScaledVector(T, -T.z);
    O.normalize();
    B.crossVectors(T, O).normalize();
    let k = 1;
    if (profile === 'tip') k = Math.pow(1 - t, 0.85);
    else if (profile === 'both') k = Math.pow(Math.sin(Math.PI * t), 0.55);
    else if (profile === 'brow') k = Math.pow(Math.sin(Math.PI * (0.18 + t * 0.82)), 0.5) * (1.15 - t * 0.5);
    const rw = r * k, rt = r * flat * k;
    c.copy(cRoot).lerp(cTip, smooth(0.15, 1, t));
    for (let j = 0; j < radial; j++) {
      const ph = (j / radial) * Math.PI * 2;
      pos.push(P.x + B.x * Math.cos(ph) * rw + O.x * Math.sin(ph) * rt,
        P.y + B.y * Math.cos(ph) * rw + O.y * Math.sin(ph) * rt,
        P.z + B.z * Math.cos(ph) * rw + O.z * Math.sin(ph) * rt);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < seg; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j, b = i * radial + (j + 1) % radial, cc = a + radial, d = b + radial;
      idx.push(a, cc, b, b, cc, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ---------------- the head ---------------- */

export const SKIN = { light: 0xe8c4a8, fair: 0xf0d2bb, tan: 0xd4a582, olive: 0xc99a78, deep: 0x9a6a4e };
export const HEAD_Y = 1.72;
export const HEAD_R = 0.4;

const HEAD_DEFAULTS = {
  w: 0.86, h: 1.06, d: 0.94, // half-width, half-height, half-depth (× HEAD_R)
  jaw: 0.26,     // how much the jaw narrows toward the bottom
  chin: 0.3,     // extra narrowing at the very bottom (a pointed chin is high, a square jaw low)
  chinOut: 0.06, // how far the chin juts forward
  cheek: 0.06,   // cheekbone width
  brow: 0.05,    // brow-ridge projection
  socket: 0.04,  // eye-socket depth
  flat: 0.22,    // face flatness
};

const dirOf = (a, p, out = new V3()) => out.set(Math.sin(p) * Math.sin(a), Math.cos(p), Math.sin(p) * Math.cos(a));

/** Sculpt a unit-sphere point into the head shape (result in head-local metres). */
function sculpt(x, y, z, o, out) {
  let X = x * o.w, Y = y * o.h, Z = z * o.d;
  const zf = Math.max(0, z);
  if (y < 0) {
    const t = -y;
    const s1 = smooth(0.05, 0.8, t), s2 = smooth(0.6, 1, t);
    X *= (1 - o.jaw * s1) * (1 - o.chin * s2);
    Z *= z < 0 ? 1 - 0.38 * s1 : 1 - o.jaw * 0.35 * s1;
    // chin juts forward at the front bottom
    Z += o.chinOut * smooth(0.55, 0.9, t) * Math.pow(zf, 2) * (1 - smooth(0.9, 1, t) * 0.6);
  } else {
    X *= 1 - 0.07 * y * y; // a little narrower at the temples
  }
  if (z > 0) Z *= 1 - o.flat * Math.pow(zf, 3) * (1 - smooth(0.4, 0.9, Math.abs(y)) * 0.6);
  const ax = Math.abs(x);
  const cb = Math.exp(-(((ax - 0.62) / 0.22) ** 2) - ((y + 0.1) / 0.2) ** 2) * zf;
  X *= 1 + o.cheek * cb;
  Z *= 1 + o.cheek * 0.4 * cb;
  Z += o.brow * Math.exp(-(((y - 0.2) / 0.09) ** 2)) * smooth(0.55, 0.9, zf) * (1 - smooth(0.5, 0.75, ax));
  Z -= o.socket * Math.exp(-(((ax - 0.36) / 0.15) ** 2) - ((y - 0.02) / 0.11) ** 2) * zf;
  return out.set(X, Y, Z).multiplyScalar(HEAD_R);
}

/**
 * Head API used by hair, faces and accessories.
 * at(a, p, off): a point on (or `off` above) the scalp at azimuth a (0 = the face, +π/2 = own left)
 * and polar angle p (0 = crown). surf(fx, fy): the face surface at face coords (−1..1 of the
 * half-width / half-height) and its normal.
 */
function makeHeadApi(o) {
  const FX = HEAD_R * o.w, FY = HEAD_R * o.h;
  const g = new THREE.SphereGeometry(1, 48, 34);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  const geo = mergeVertices(g);
  const pos = geo.attributes.position;
  const unit = new Float32Array(pos.array); // keep the unit-sphere positions for shading
  const tmp = new V3();
  for (let i = 0; i < pos.count; i++) {
    sculpt(pos.getX(i), pos.getY(i), pos.getZ(i), o, tmp);
    pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  geo.computeVertexNormals();
  const probe = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  probe.updateMatrixWorld();
  const ray = new THREE.Raycaster();
  const d = new V3();
  return {
    o, FX, FY, geo, unit,
    at(a, p, off = 0) {
      dirOf(a, p, d);
      return sculpt(d.x, d.y, d.z, o, new V3()).addScaledVector(d, off);
    },
    surf(fx, fy) {
      ray.set(new V3(fx * FX, fy * FY, 2), new V3(0, 0, -1));
      const hit = ray.intersectObject(probe)[0];
      if (!hit) return { p: new V3(fx * FX, fy * FY, FX * 0.5), n: new V3(0, 0, 1) };
      return { p: hit.point.clone(), n: hit.face.normal.clone() };
    },
  };
}

/** Vertex colours for the skin: blush, cheekbone shadow, socket shade, stubble. */
function paintSkin(H, skin, { blush = 0.18, shade = 0.16, stubble = 0, stubbleColor = 0x2a1d16 } = {}) {
  const { geo, unit } = H;
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  const base = new THREE.Color(skin);
  const rose = new THREE.Color(0xd06a5c), dark = base.clone().multiplyScalar(0.72), st = new THREE.Color(stubbleColor);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = unit[i * 3], y = unit[i * 3 + 1], z = unit[i * 3 + 2];
    const ax = Math.abs(x), zf = Math.max(0, z);
    c.copy(base);
    const cheek = Math.exp(-(((ax - 0.5) / 0.2) ** 2) - ((y + 0.22) / 0.16) ** 2) * zf;
    c.lerp(rose, blush * cheek);
    const hollow = Math.exp(-(((ax - 0.62) / 0.16) ** 2) - ((y + 0.42) / 0.14) ** 2) * zf;
    const sock = Math.exp(-(((ax - 0.36) / 0.17) ** 2) - ((y - 0.05) / 0.14) ** 2) * zf;
    const under = smooth(0.75, 1, -y); // under the jaw
    c.lerp(dark, Math.min(1, shade * (hollow * 1.4 + sock * 0.9) + under * 0.35));
    if (stubble > 0) {
      // jawline, chin and upper lip, clear of the cheeks
      const jawZone = smooth(-0.22, -0.48, y) * smooth(0.25, 0.55, zf + 0.15) * (1 - smooth(0.9, 1, -y) * 0.3);
      const lip = Math.exp(-((x / 0.3) ** 2) - ((y + 0.38) / 0.06) ** 2) * zf;
      c.lerp(st, stubble * Math.min(1, jawZone + lip));
    }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/** Almond outline in a 2D eye frame: top/bottom arcs, outer corner on +x. */
function almond(ew, eh, { hood = 0, tilt = 0, n = 22 } = {}) {
  const pts = [];
  const top = eh * (1 - hood * 0.45), bot = eh * 0.72;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = lerp(-ew, ew, t), u = x / ew;
    pts.push(new THREE.Vector2(x, top * Math.pow(Math.max(0, 1 - u * u), 0.75) * (1 - 0.18 * u) + tilt * eh * u));
  }
  for (let i = n - 1; i > 0; i--) {
    const t = i / n, x = lerp(-ew, ew, t), u = x / ew;
    pts.push(new THREE.Vector2(x, -bot * Math.pow(Math.max(0, 1 - u * u), 0.9) + tilt * eh * u));
  }
  return pts;
}

/** Clip a polygon to a convex polygon (Sutherland–Hodgman). */
function clipConvex(subject, clip) {
  let out = subject;
  const cross = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  const ccw = THREE.ShapeUtils.isClockWise(clip) ? -1 : 1;
  for (let i = 0; i < clip.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length];
    const inp = out; out = [];
    for (let j = 0; j < inp.length; j++) {
      const p = inp[j], q = inp[(j + 1) % inp.length];
      const pi = cross(a, b, p) * ccw >= 0, qi = cross(a, b, q) * ccw >= 0;
      if (pi) out.push(p);
      if (pi !== qi) {
        const d1 = cross(a, b, p), d2 = cross(a, b, q);
        out.push(p.clone().lerp(q, d1 / (d1 - d2)));
      }
    }
    if (!out.length) break;
  }
  return out;
}
const circle = (cx, cy, r, n = 20) => Array.from({ length: n }, (_, i) => new THREE.Vector2(cx + Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * r));
const flatShape = (pts) => (pts.length > 2 ? new THREE.ShapeGeometry(new THREE.Shape(pts), 1) : null);

/**
 * Paint the face onto the head: eyes, brows, nose, lips, ears, facial hair.
 * All of it is merged into the head mesh.
 */
function buildFace(M, H, skin, f) {
  const { FX, FY } = H;
  const lipC = f.lipColor ?? new THREE.Color(skin).lerp(new THREE.Color(0x9a3a38), 0.5).getHex();
  const skinDark = new THREE.Color(skin).multiplyScalar(0.8).getHex();
  const eyeX = f.eyeX ?? 0.36, eyeY = f.eyeY ?? 0.02;
  const ew = (f.eyeW ?? 0.19) * FX, eh = (f.eyeH ?? 0.095) * FY;

  // eyes (painted, collectible style), skipped under opaque shades
  if (f.eyes !== false) {
    for (const s of [1, -1]) {
      const { p, n } = H.surf(s * eyeX, eyeY);
      const outline = almond(ew, eh, { hood: f.hood ?? 0.3, tilt: f.eyeTilt ?? 0.08 });
      if (s < 0) for (const v of outline) v.x = -v.x;
      const poly = s < 0 ? outline.slice().reverse() : outline;
      const fr = (off) => frameAt(p.clone().addScaledVector(n, off), n);
      M.add(flatShape(poly), f.eyeWhite ?? 0xeee6da, { matrix: fr(0.006) });
      const ir = Math.min(eh * 0.95, ew * 0.48), ix = -s * ew * 0.06 + (f.look ?? 0) * ew, iy = -eh * 0.05;
      const iris = flatShape(clipConvex(circle(ix, iy, ir), poly));
      if (iris) M.add(iris, f.eyeColor ?? 0x3a2a1e, { matrix: fr(0.0075) });
      const pupil = flatShape(clipConvex(circle(ix, iy, ir * 0.5), poly));
      if (pupil) M.add(pupil, 0x0a0706, { matrix: fr(0.009) });
      const glint = flatShape(clipConvex(circle(ix + ir * 0.35, iy + ir * 0.4, ir * 0.2, 10), poly));
      if (glint) M.add(glint, 0xffffff, { matrix: fr(0.0105) });
      // upper lash line along the top of the almond, heavier at the outer corner
      const top = outline.slice(0, 23).map((v) => new V3(v.x, v.y + eh * 0.04, 0));
      const lash = strand(top.filter((_, i) => i % 3 === 0 || i === 22), { r: eh * 0.2 * (f.lash ?? 1), flat: 0.5, out: new V3(0, 0, 1), profile: 'both', seg: 14, radial: 4 });
      M.add(lash, f.lashColor ?? 0x15100c, { matrix: fr(0.011) });
      // lid crease
      if ((f.crease ?? 0.5) > 0) {
        const cr = outline.slice(3, 20).filter((_, i) => i % 4 === 0).map((v) => new V3(v.x * 0.92, v.y + eh * 0.55, 0));
        M.add(strand(cr, { r: eh * 0.08, flat: 0.4, out: new V3(0, 0, 1), profile: 'both', seg: 8, radial: 4 }), skinDark, { matrix: fr(0.004) });
      }
    }
  }

  // brows
  if (f.brows !== false) {
    const bc = f.browColor ?? 0x2a1a12, by = f.browY ?? 0.2, arch = f.browArch ?? 0.04, ang = f.browAngle ?? 0;
    for (const s of [1, -1]) {
      const pts = [0.13, 0.33, 0.55].map((fx, i) => {
        const fy = by + (i === 1 ? arch : 0) - (i === 0 ? ang : i === 2 ? -ang * 0.5 : 0) - (i === 2 ? 0.03 : 0);
        const { p, n } = H.surf(s * fx * (f.browSpread ?? 1), fy);
        return p.addScaledVector(n, 0.012);
      });
      M.add(strand(pts, { r: (f.browThick ?? 0.026), flat: 0.45, out: new V3(0, 0.15, 1), profile: 'brow', seg: 10, radial: 5 }), bc);
    }
  }

  // nose: bridge, tip, wings
  {
    const nl = f.noseLen ?? 0.34, nw = f.noseW ?? 0.11, proj = f.noseOut ?? 0.035, tipR = f.noseTip ?? 0.03;
    const tipY = 0.06 - nl;
    const bridge = [0.06, -0.04, -0.14, tipY + 0.04].map((fy, i, arr) => {
      const t = i / (arr.length - 1);
      const { p, n } = H.surf(0, fy);
      return p.addScaledVector(n, proj * Math.pow(t, 0.8) + (f.noseHook ?? 0) * Math.sin(Math.PI * t) - 0.004);
    });
    const noseC = new THREE.Color(skin).multiplyScalar(0.94).getHex();
    M.add(strand(bridge, { r: nw * FX * 0.3, flat: 0.9, out: new V3(0, 0, 1), profile: 'round', seg: 8, radial: 8 }), noseC);
    const tip = H.surf(0, tipY);
    const tp = tip.p.clone().addScaledVector(tip.n, proj * 0.92);
    M.add(sphere(1, 14, 10), noseC, { x: tp.x, y: tp.y, z: tp.z, sx: tipR * 1.1, sy: tipR, sz: tipR * 0.9 });
    for (const s of [1, -1]) {
      const wg = H.surf(s * nw * 0.85, tipY + 0.02);
      const wp = wg.p.addScaledVector(wg.n, proj * 0.35);
      M.add(sphere(1, 12, 8), noseC, { x: wp.x, y: wp.y, z: wp.z, sx: tipR * 0.7, sy: tipR * 0.6, sz: tipR * 0.6 });
      const nh = H.surf(s * nw * 0.38, tipY - 0.02);
      const np = nh.p.addScaledVector(nh.n, proj * 0.5);
      M.add(sphere(1, 8, 6), 0x3a2018, { x: np.x, y: np.y - 0.004, z: np.z, sx: tipR * 0.35, sy: tipR * 0.22, sz: tipR * 0.3 });
    }
  }

  // lips
  {
    const my = f.mouthY ?? -0.52, mw = f.mouthW ?? 0.24, smile = f.smile ?? 0, smirk = f.smirk ?? 0;
    const up = f.upperLip ?? 0.012, lo = f.lowerLip ?? 0.017;
    const corner = (s) => my + smile * 0.07 + (s > 0 ? smirk * 0.06 : 0);
    const on = (fx, fy, lift) => { const { p, n } = H.surf(fx, fy); return p.addScaledVector(n, lift); };
    const open = f.teeth ? 0.045 : 0;
    const upper = [
      on(-mw, corner(-1), 0.002), on(-mw * 0.45, my + 0.012 + open * 0.5, 0.008), on(0, my + 0.008 + open * 0.5, 0.009),
      on(mw * 0.45, my + 0.012 + open * 0.5, 0.008), on(mw, corner(1), 0.002),
    ];
    const lower = [
      on(-mw * 0.9, corner(-1) - 0.01, 0.002), on(0, my - 0.035 - open, 0.01 + lo * 0.4), on(mw * 0.9, corner(1) - 0.01, 0.002),
    ];
    if (f.teeth) {
      const tpts = [on(-mw * 0.8, corner(-1) - 0.004, 0.004), on(0, my - open * 0.4, 0.006), on(mw * 0.8, corner(1) - 0.004, 0.004)];
      M.add(strand(tpts, { r: open * FY * 0.85, flat: 0.25, out: new V3(0, 0, 1), profile: 'both', seg: 10, radial: 6 }), 0xf2ece0);
    } else {
      const line = [on(-mw * 1.02, corner(-1), 0.004), on(0, my - 0.002, 0.011), on(mw * 1.02, corner(1), 0.004)];
      M.add(strand(line, { r: 0.006, flat: 0.5, out: new V3(0, 0, 1), profile: 'both', seg: 10, radial: 4 }), 0x4a201a);
    }
    M.add(strand(upper, { r: up, flat: 0.55, out: new V3(0, 0.3, 1), profile: 'both', seg: 12, radial: 6 }), lipC);
    M.add(strand(lower, { r: lo, flat: 0.6, out: new V3(0, -0.2, 1), profile: 'both', seg: 10, radial: 6 }), lipC);
    // chin dimple / lower-lip shadow
    M.add(strand([on(-mw * 0.4, my - 0.13, 0.002), on(0, my - 0.145, 0.004), on(mw * 0.4, my - 0.13, 0.002)], { r: 0.006, flat: 0.4, out: new V3(0, 0, 1), profile: 'both', seg: 6, radial: 4 }), skinDark);

    if (f.moustache) {
      const mc = f.moustache;
      const pts = [on(-mw * 1.15, my - 0.06, 0.008), on(-mw * 0.5, my + 0.07, 0.016), on(0, my + 0.085, 0.018), on(mw * 0.5, my + 0.07, 0.016), on(mw * 1.15, my - 0.06, 0.008)];
      M.add(strand(pts, { r: 0.022, flat: 0.55, out: new V3(0, 0, 1), profile: 'both', seg: 14, radial: 6 }), mc);
    }
    if (f.goatee) {
      const gc = f.goatee;
      const pts = [on(0, my - 0.07, 0.012), on(0, my - 0.22, 0.02), on(0, my - 0.38, 0.016)];
      M.add(strand(pts, { r: 0.05, flat: 0.45, out: new V3(0, 0, 1), profile: 'both', seg: 10, radial: 8 }), gc);
      for (const s of [1, -1]) M.add(strand([on(s * mw * 1.1, my - 0.05, 0.008), on(s * mw * 0.9, my - 0.2, 0.014), on(s * 0.06, my - 0.34, 0.016)], { r: 0.016, flat: 0.5, out: new V3(0, 0, 1), profile: 'both', seg: 8, radial: 5 }), gc);
    }
  }

  // ears
  for (const s of [1, -1]) {
    const p = H.at(s * Math.PI / 2, Math.PI / 2 + 0.06, -0.012);
    M.add(sphere(1, 14, 10), skin, { x: p.x, y: p.y, z: p.z - 0.01, sx: 0.024, sy: 0.06, sz: 0.042, ry: -s * 0.3 });
    M.add(sphere(1, 10, 8), skinDark, { x: p.x + s * 0.012, y: p.y, z: p.z - 0.005, sx: 0.016, sy: 0.042, sz: 0.03, ry: -s * 0.3 });
  }
}

/* ---------------- body ---------------- */

/**
 * A superellipse torso: tapered from the waist to the shoulders, rounded into a neck at the top.
 * openW: half-width of the front opening (for open jackets and vests), as [bottom, top].
 */
function torsoGeo({ waist = 0.25, shoulder = 0.33, depth = 0.17, h = 0.62, openW = null, inflate = 0 } = {}) {
  const U = 36, Vn = 16, nExp = 3.2;
  const pos = [], idx = [];
  const sgnPow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (let j = 0; j <= Vn; j++) {
    const v = j / Vn;
    let y = -h / 2 + v * h;
    let wx = lerp(waist, shoulder, smooth(0.0, 0.85, v)) + inflate, wz = depth * (0.92 + 0.12 * Math.sin(v * Math.PI * 0.9)) + inflate;
    // round off over the shoulders into the neck
    const top = smooth(0.8, 1, v);
    wx = lerp(wx, 0.09 + inflate, Math.pow(top, 2.2));
    wz = lerp(wz, 0.08 + inflate, Math.pow(top, 2.2));
    y += top * 0.04;
    for (let i = 0; i <= U; i++) {
      const u = (i / U) * Math.PI * 2;
      pos.push(wx * sgnPow(Math.sin(u), 2 / nExp), y, wz * sgnPow(Math.cos(u), 2 / nExp));
    }
  }
  const snapped = new Uint8Array(pos.length / 3);
  if (openW) {
    for (let k = 0; k < pos.length / 3; k++) {
      const i = k % (U + 1), x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
      const ow = lerp(openW[0], openW[1], smooth(-h / 2, h / 2, y)) * Math.min(1, (Math.abs(x) + 0.12) / 0.2);
      if (z > 0 && Math.abs(x) < ow) { pos[k * 3] = (i < U / 2 ? 1 : -1) * ow; snapped[k] = 1; }
    }
  }
  for (let j = 0; j < Vn; j++) {
    for (let i = 0; i < U; i++) {
      const a = j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1;
      if (snapped[a] && snapped[b] && snapped[c] && snapped[d]) continue;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Base body. Returns the root group plus named pivots for animation:
 * body (idle sway), torso, headPivot, head, armL/armR (shoulder pivots),
 * handL/handR (attach points), legL/legR, front (instrument mount), and H (the head API).
 *
 * outfit: shirt colour; jacket/vest colour (open at the front, showing `inner`);
 * sleeves: 'long' | 'short' | 'none' (bare arms); sleeveColor overrides.
 * head: shape params (see HEAD_DEFAULTS). face: feature params (see buildFace).
 */
export function baseFigure({
  skin = SKIN.light, shirt = 0x1a1a1a, pants = 0x1b1c22, boots = 0x111111,
  jacket = null, jacketRough = 0.3, vest = null, vestRough = 0.5, inner = null, openW = [0.05, 0.13],
  sleeves = 'long', sleeveColor = null, sleeveRough = 0.65, bare = false,
  build = {}, head = {}, face = {}, paint = {},
} = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const B = { waist: 0.24, shoulder: 0.32, depth: 0.16, leg: 0.095, arm: 0.07, ...build };

  // legs + boots
  const legL = new THREE.Group(); legL.position.set(0.14, 0.64, 0);
  const legR = new THREE.Group(); legR.position.set(-0.14, 0.64, 0);
  for (const leg of [legL, legR]) {
    leg.add(mesh(cyl(B.leg + 0.015, B.leg, 0.5, 14), mat(pants, { rough: 0.72 }), { y: -0.22 }));
    leg.add(mesh(sphere(B.leg + 0.015, 14, 10), mat(pants, { rough: 0.72 }), { y: 0.02 }));
    leg.add(mesh(box(0.2, 0.15, 0.32, 0.06), mat(boots, { rough: 0.35 }), { y: -0.565, z: 0.05 }));
    leg.add(mesh(cyl(B.leg + 0.012, B.leg + 0.02, 0.16, 14), mat(boots, { rough: 0.35 }), { y: -0.45 }));
    body.add(leg);
  }

  // torso
  const torso = new THREE.Group();
  torso.position.y = 0.98;
  body.add(torso);
  const shell = jacket ?? vest;
  const core = shell ? (inner ?? (bare ? skin : shirt)) : (bare ? skin : shirt);
  torso.add(mesh(torsoGeo(B), mat(core, { rough: bare ? 0.5 : 0.72 })));
  if (shell) {
    const sm = mat(shell, { rough: jacket ? jacketRough : vestRough });
    const jg = torsoGeo({ ...B, inflate: 0.022, h: 0.6, openW });
    const jm = mesh(jg, sm, { y: -0.005 });
    jm.material = sm.clone();
    jm.material.side = THREE.DoubleSide;
    torso.add(jm);
    // lapels
    for (const s of [1, -1]) torso.add(mesh(box(0.1, 0.2, 0.025, 0.012), sm, { x: s * 0.11, y: 0.16, z: B.depth + 0.03, rz: s * 0.42, ry: s * 0.25 }));
  }
  // belt
  torso.add(mesh(cyl(B.waist + 0.02, B.waist + 0.02, 0.07, 28), mat(0x0d0d0d, { rough: 0.3 }), { y: -0.29, sz: (B.depth + 0.02) / (B.waist + 0.02) }));
  torso.add(mesh(box(0.08, 0.06, 0.02, 0.008), mat(0xb8b2a6, { rough: 0.25, metal: 0.9 }), { y: -0.29, z: B.depth + 0.025 }));
  // hips (pants)
  torso.add(mesh(cyl(B.waist + 0.005, B.waist - 0.01, 0.14, 24), mat(pants, { rough: 0.72 }), { y: -0.37, sz: (B.depth + 0.01) / (B.waist + 0.005) }));

  // neck + head
  body.add(mesh(cyl(0.075, 0.085, 0.3, 16), mat(skin), { y: 1.42 }));
  const headPivot = new THREE.Group();
  headPivot.position.y = HEAD_Y;
  body.add(headPivot);
  const H = makeHeadApi({ ...HEAD_DEFAULTS, ...head });
  paintSkin(H, skin, paint);
  const M = new Merge();
  M.add(H.geo, null);
  buildFace(M, H, skin, face);
  const headMesh = M.build(vmat({ rough: 0.5 }));
  headPivot.add(headMesh);

  // arms (pivot at the shoulder, hanging down −Y); hands at −0.52
  const sleeveC = sleeveColor ?? (jacket ?? (bare ? skin : shirt));
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set((B.shoulder + 0.06) * side, 1.2, 0);
    const sm = mat(sleeveC, { rough: jacket && !sleeveColor ? jacketRough : sleeveRough });
    const skinM = mat(skin);
    if (sleeves !== 'none') pivot.add(mesh(sphere(B.arm + 0.035, 16, 12), sm, { y: -0.01 }));
    else pivot.add(mesh(sphere(B.arm + 0.02, 16, 12), skinM, { y: -0.02 }));
    const upper = sleeves === 'long' ? sm : (sleeves === 'short' ? sm : skinM);
    pivot.add(mesh(cyl(B.arm + 0.012, B.arm + 0.002, 0.24, 14), upper, { y: -0.13 }));
    if (sleeves === 'short') pivot.add(mesh(cyl(B.arm + 0.003, B.arm - 0.002, 0.12, 14), skinM, { y: -0.2 }));
    pivot.add(mesh(sphere(B.arm + 0.004, 12, 10), sleeves === 'long' ? sm : skinM, { y: -0.26 }));
    pivot.add(mesh(cyl(B.arm, B.arm - 0.012, 0.22, 14), sleeves === 'long' ? sm : skinM, { y: -0.37 }));
    const hand = new THREE.Group();
    hand.position.y = -0.52;
    hand.add(mesh(sphere(0.07, 14, 10), skinM, { y: 0.01, sx: 0.85, sz: 1.05 }));
    hand.add(mesh(sphere(0.03, 10, 8), skinM, { x: 0.045 * side, y: 0.03, z: 0.04 }));
    pivot.add(hand);
    pivot.rotation.z = 0.1 * side;
    body.add(pivot);
    return { pivot, hand };
  };
  const L = makeArm(1);
  const R = makeArm(-1);

  // mount point for instruments, in front of the torso
  const front = new THREE.Group();
  front.position.set(0, 0.9, 0.26);
  body.add(front);

  const parts = { root, body, torso, headPivot, head: headMesh, armL: L.pivot, armR: R.pivot, handL: L.hand, handR: R.hand, legL, legR, front, H, skin, build: B };
  root.userData.parts = parts;
  return parts;
}

/* ---------------- hair ---------------- */

/** Piecewise-linear lookup on [[x, y], ...] sorted by x. */
function table(t, x) {
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) {
    if (x <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]));
  }
  return t[t.length - 1][1];
}
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Hairline as unit-sphere height by |azimuth|: forehead, temples, sideburns,
 * over the ear, down to the nape.
 */
export const HAIRLINE = {
  natural: [[0, 0.56], [0.5, 0.52], [0.85, 0.4], [1.12, 0.14], [1.28, -0.16], [1.42, -0.12], [1.56, 0.2], [1.78, 0.12], [2.05, -0.38], [2.5, -0.6], [Math.PI, -0.64]],
  low: [[0, 0.46], [0.5, 0.42], [0.85, 0.34], [1.12, 0.1], [1.28, -0.2], [1.42, -0.15], [1.56, 0.15], [1.78, 0.08], [2.05, -0.42], [2.5, -0.62], [Math.PI, -0.66]],
};

/** Body clearance in head-local space: the radius long hair must stay outside of at height y. */
function bodyClear(a, y, B) {
  const ax = (B?.shoulder ?? 0.32) + 0.1, az = (B?.depth ?? 0.16) + 0.08;
  const s = smooth(-0.22, -0.5, y);
  if (s <= 0) return 0;
  const sa = Math.sin(a), ca = Math.cos(a);
  const r = 1 / Math.sqrt((sa / ax) ** 2 + (ca / az) ** 2);
  return lerp(0.1, r, s);
}

/**
 * Hair builder for one head: collects shells and locks, then merges them into one mesh.
 * Colours: root (near the scalp) and tip.
 */
export class Hair {
  constructor(p, { color = 0x1a120c, tip = null, rough = 0.62, seed = 7 } = {}) {
    this.p = p; this.H = p.H; this.M = new Merge();
    this.color = color; this.tip = tip ?? color; this.rough = rough;
    this.r = rng(seed);
  }
  /** Colour along the hair at fraction t from root to tip. */
  shade(t) { return new THREE.Color(this.color).lerp(new THREE.Color(this.tip), clamp01(t)).getHex(); }

  /**
   * The scalp shell: covers the whole crown down to the hairline, with no bare band.
   * line: a HAIRLINE table or name; off: thickness; top: extra volume at the crown;
   * back: extra volume at the back; part: azimuth offset of a parting groove (null = none).
   */
  scalp({ line = 'natural', off = 0.045, top = 0, back = 0, edge = 0.012, A = 72, V = 14, lineShift = 0, ridges = 34, ridge = 0.007, ridgeAxis = 'crown', sides = 1 } = {}) {
    const H = this.H, tbl = typeof line === 'string' ? HAIRLINE[line] : line;
    const pos = [], col = [], idx = [];
    const c0 = new THREE.Color(this.color), c1 = new THREE.Color(this.tip), c = new THREE.Color();
    for (let j = 0; j <= V; j++) {
      const v = j / V;
      for (let i = 0; i <= A; i++) {
        const a = (i / A) * Math.PI * 2;
        const yb = Math.max(-0.98, Math.min(0.98, table(tbl, Math.abs(wrapPi(a))) + lineShift));
        const pEnd = Math.acos(yb);
        const p = v * pEnd;
        const backness = Math.max(0, -Math.cos(a));
        const o = lerp(edge, off * lerp(1, sides, smooth(0.25, 0.85, v)), smooth(1, 0.72, v)) + top * Math.pow(1 - v, 2) * (0.6 + 0.4 * Math.cos(a) * 0.5 + 0.4) + back * backness * Math.sin(Math.PI * v);
        const gr = ridgeAxis === 'x'
          ? Math.sin(Math.sin(p) * Math.sin(a) * ridges * 0.5 + Math.cos(a * 3) * 0.6)
          : Math.sin(a * ridges + Math.sin(a * 5) * 1.5 + v * 2) * smooth(0.02, 0.2, v);
        const P = H.at(a, p, o + ridge * gr);
        pos.push(P.x, P.y, P.z);
        c.copy(c0).lerp(c1, 0.35 * v).multiplyScalar(0.86 + 0.14 * gr);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < A; i++) {
      const a = j * (A + 1) + i, b = a + 1, cc = a + A + 1, d = cc + 1;
      idx.push(a, cc, b, b, cc, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.M.add(g, null);
    return this;
  }

  /**
   * Path of hair from the scalp at azimuth a: it follows the head down to its widest point,
   * then falls (clearing the shoulders) to yEnd (head-local metres).
   */
  path(a, { p0 = 0.15, off = 0.05, yEnd = -0.7, pFall = 1.85, flare = 0.08, fwd = 0, wave = 0, waveF = 2.5, curl = 0, curlR = 0.035, curlTurns = 4, phase = 0, n = 16 } = {}) {
    const H = this.H, B = this.p.build;
    const pts = [];
    const k = 6;
    for (let i = 0; i <= k; i++) {
      const p = lerp(p0, pFall, i / k);
      const P = H.at(a, p, off * (0.55 + 0.45 * i / k));
      pts.push(P);
      if (P.y <= yEnd) return this._resample(pts, n, a, { curl, curlR, curlTurns, phase });
    }
    const last = pts[pts.length - 1];
    const r0 = Math.hypot(last.x, last.z), drop = last.y - yEnd;
    const m = Math.max(2, Math.round(drop / 0.08));
    for (let i = 1; i <= m; i++) {
      const t = i / m;
      const y = last.y - drop * t;
      const aa = a - Math.sign(wrapPi(a)) * fwd * t; // swing forward over the shoulders
      let r = r0 + flare * t + wave * Math.sin(t * waveF * Math.PI * 2 + phase);
      r = Math.max(r, bodyClear(aa, y, B));
      pts.push(new V3(Math.sin(aa) * r, y, Math.cos(aa) * r));
    }
    return this._resample(pts, n, a, { curl, curlR, curlTurns, phase });
  }
  _resample(pts, n, a, { curl, curlR, curlTurns, phase }) {
    if (pts.length < 2) return pts;
    const out = new THREE.CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(n);
    if (curl) {
      // ringlet: spiral around the path, growing from the root
      const R = new V3(Math.sin(a), 0, Math.cos(a)), T = new V3(Math.cos(a), 0, -Math.sin(a));
      out.forEach((P, i) => {
        const t = i / n, ang = t * curlTurns * Math.PI * 2 + phase, rr = curlR * smooth(0, 0.25, t) * curl;
        P.addScaledVector(R, Math.cos(ang) * rr).addScaledVector(T, Math.sin(ang) * rr);
      });
    }
    return out;
  }

  /** A tapered lock along a path. */
  lock(pts, { r = 0.04, flat = 0.45, seg = 12, radial = 5, rootT = 0, tipT = 1 } = {}) {
    if (pts.length < 2) return this;
    this.M.add(strand(pts, { r, flat, seg, radial, root: this.shade(rootT), tip: this.shade(tipT) }), null);
    return this;
  }

  /**
   * A smooth hanging sheet of hair over the back and sides, from azimuth a0 (beside the face)
   * round the back to −a0. len(a) gives the end height per column (ragged ends).
   */
  curtain({ a0 = 0.95, p0 = 0.12, off = 0.055, yEnd = -0.75, ragged = 0.08, flare = 0.08, fwd = 0, cols = 40, rows = 14, wave = 0 } = {}) {
    const pos = [], col = [], idx = [];
    const c = new THREE.Color();
    for (let i = 0; i <= cols; i++) {
      const a = a0 + (i / cols) * (Math.PI * 2 - 2 * a0);
      const jag = (i % 2 ? 1 : 0.35) * ragged * (0.5 + this.r());
      const pts = this.path(a, { p0, off, yEnd: yEnd + jag, flare, fwd, wave, phase: i * 0.7, n: rows });
      for (let j = 0; j <= rows; j++) {
        const P = pts[Math.min(j, pts.length - 1)];
        pos.push(P.x, P.y, P.z);
        c.set(this.shade(j / rows));
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const a = i * (rows + 1) + j, b = a + 1, cc = a + rows + 1, d = cc + 1;
      idx.push(a, b, cc, b, d, cc);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.M.add(g, null);
    return this;
  }

  /** Many locks hanging round the head, between azimuths [a0, 2π − a0]. */
  locks(count, { a0 = 0.9, p0 = [0.1, 0.5], off = [0.06, 0.09], yEnd = [-0.75, -0.55], r = [0.035, 0.055], flat = 0.45, flare = 0.1, fwd = 0, wave = 0, curl = 0, curlR = 0.035, curlTurns = 4, seg = 12, radial = 5 } = {}) {
    const rnd = (v) => (Array.isArray(v) ? lerp(v[0], v[1], this.r()) : v);
    for (let i = 0; i < count; i++) {
      const a = a0 + ((i + this.r() * 0.8) / count) * (Math.PI * 2 - 2 * a0);
      const pts = this.path(a, { p0: rnd(p0), off: rnd(off), yEnd: rnd(yEnd), flare, fwd, wave, curl, curlR: curlR * (0.7 + this.r() * 0.6), curlTurns, phase: this.r() * 6.28, n: seg });
      this.lock(pts, { r: rnd(r), flat, seg, radial, rootT: 0.05 });
    }
    return this;
  }

  /**
   * Fringe/bangs: locks from the front of the scalp down over the forehead to fyEnd
   * (face coords: 0.2 ≈ brows, 0 ≈ eyes). spread: half-width in face coords.
   */
  fringe(count, { spread = 0.7, center = 0, p0 = [0.25, 0.45], fyEnd = [0.12, 0.3], off = 0.05, r = [0.04, 0.06], sweep = 0, part = false, flat = 0.4, seg = 10, lift = 0.02 } = {}) {
    const H = this.H;
    const rnd = (v) => (Array.isArray(v) ? lerp(v[0], v[1], this.r()) : v);
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const fx = center + u * spread + (this.r() - 0.5) * 0.08;
      const a = Math.asin(Math.max(-0.95, Math.min(0.95, fx * H.o.w))) * 1.05;
      const yEnd = rnd(fyEnd) * H.FY;
      const pS = rnd(p0);
      const pts = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        const p = lerp(pS, Math.PI / 2 + 0.1, t);
        const aa = a + sweep * t * (part ? Math.sign(fx - center || 1) : 1);
        const P = H.at(aa, p, off + lift * Math.sin(Math.PI * t));
        pts.push(P);
        if (P.y < yEnd) break;
      }
      const last = pts[pts.length - 1];
      if (last.y > yEnd) pts.push(new V3(last.x * 1.01, yEnd, last.z + 0.01));
      this.lock(new THREE.CatmullRomCurve3(pts).getSpacedPoints(seg), { r: rnd(r), flat, seg, radial: 5, rootT: 0.05, tipT: 0.4 });
    }
    return this;
  }

  /** Spikes: short tapered locks standing out from the crown. */
  spikes(count, { len = [0.18, 0.3], r = [0.035, 0.05], pMax = 1.0, up = 0.5, back = 0.25, avoidFront = 0.5, off = 0.03, droop = 0.2, flat = 0.6 } = {}) {
    const H = this.H;
    const rnd = (v) => (Array.isArray(v) ? lerp(v[0], v[1], this.r()) : v);
    for (let i = 0; i < count; i++) {
      const a = this.r() * Math.PI * 2;
      const p = Math.sqrt(this.r()) * pMax;
      const base = H.at(a, p, off);
      const n = dirOf(a, p, new V3());
      if (Math.cos(a) > avoidFront && p > 0.75) continue;
      const d = n.clone().lerp(new V3(0, 1, 0), up).add(new V3(0, 0, -back)).normalize();
      const l = rnd(len);
      const mid = base.clone().addScaledVector(d, l * 0.5).addScaledVector(new V3(0, -1, 0), l * droop * 0.4);
      const end = base.clone().addScaledVector(d, l).addScaledVector(n, l * 0.1).addScaledVector(new V3(0, -1, 0), l * droop);
      this.lock([base.clone().addScaledVector(n, -0.02), mid, end], { r: rnd(r), flat, seg: 7, radial: 5, rootT: 0, tipT: 1 });
    }
    return this;
  }

  /** Curls: low-poly blobs scattered over a shell for volume. */
  blobs(count, { off = [0.06, 0.14], size = [0.07, 0.12], pMax = 2.2, avoidFace = 0.6, yMin = -0.6 } = {}) {
    const H = this.H;
    const rnd = (v) => (Array.isArray(v) ? lerp(v[0], v[1], this.r()) : v);
    const geo = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < count; i++) {
      const a = this.r() * Math.PI * 2;
      const p = Math.acos(1 - this.r() * (1 - Math.cos(pMax)));
      // keep the face clear: below the hairline at the front, no blobs
      if (Math.cos(a) > avoidFace && Math.cos(p) < 0.5) continue;
      const P = H.at(a, p, rnd(off));
      if (P.y < yMin) continue;
      const s = rnd(size);
      this.M.add(geo, this.shade(0.2 + this.r() * 0.5), { x: P.x, y: P.y, z: P.z, sx: s, sy: s * 0.9, sz: s, rx: this.r() * 3, ry: this.r() * 3 });
    }
    return this;
  }

  /** Locks combed back over the top of the head (slicked or pulled into a ponytail). */
  combed(count, { spread = 0.7, pStart = 0.95, pEnd = 2.5, off = 0.05, r = 0.035, to = null, seg = 12 } = {}) {
    const H = this.H;
    for (let i = 0; i < count; i++) {
      const u = (i / Math.max(1, count - 1)) * 2 - 1;
      const pts = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        // great arc in a plane: front hairline -> over the crown -> down the back
        const th = lerp(-pStart, pEnd, t); // negative = in front of the crown
        const a = th < 0 ? u * spread * 0.9 : Math.PI - u * spread * 0.9 * (1 - t * 0.3);
        const P = H.at(a, Math.abs(th), off + 0.015 * Math.sin(Math.PI * t));
        if (to) P.lerp(to, smooth(0.55, 1, t));
        pts.push(P);
      }
      this.lock(pts, { r, flat: 0.35, seg, radial: 5, rootT: 0.1, tipT: 0.5 });
    }
    return this;
  }

  build() {
    const m = this.M.build(vmat({ rough: this.rough, side: THREE.DoubleSide }));
    if (m) this.p.headPivot.add(m);
    return m;
  }
}

/* ---------------- headwear + eyewear ---------------- */

export function topHat(color = 0x0c0c0c, band = 0x6b4a2b) {
  const g = new THREE.Group();
  const m = mat(color, { rough: 0.55 });
  const brim = new THREE.LatheGeometry([new THREE.Vector2(0.28, 0.0), new THREE.Vector2(0.5, 0.0), new THREE.Vector2(0.6, 0.05), new THREE.Vector2(0.61, 0.07), new THREE.Vector2(0.5, 0.03), new THREE.Vector2(0.28, 0.03)], 40);
  g.add(mesh(brim, m));
  g.add(mesh(cyl(0.33, 0.3, 0.6, 32), m, { y: 0.32 }));
  g.add(mesh(cyl(0.334, 0.334, 0.012, 32), m, { y: 0.62 }));
  g.add(mesh(cyl(0.31, 0.305, 0.08, 32), mat(band, { rough: 0.4 }), { y: 0.08 }));
  // coin/concho band
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    g.add(mesh(cyl(0.024, 0.024, 0.01, 10), mat(0xc9c2b4, { rough: 0.2, metal: 1 }), { x: Math.sin(a) * 0.312, y: 0.08, z: Math.cos(a) * 0.312, rx: Math.PI / 2, rz: 0, ry: a }));
  }
  return g;
}

export function fedora(color = 0x1a1714, band = 0x7a1015) {
  const g = new THREE.Group();
  const m = mat(color, { rough: 0.7 });
  g.add(mesh(cyl(0.56, 0.58, 0.03, 40), m));
  g.add(mesh(cyl(0.28, 0.34, 0.3, 32), m, { y: 0.15 }));
  g.add(mesh(box(0.1, 0.06, 0.46, 0.03), m, { y: 0.3 }));
  g.add(mesh(cyl(0.342, 0.342, 0.065, 32), mat(band), { y: 0.05 }));
  return g;
}

/** A bandana wrapped over the crown down to just above the brows, knotted at the back. */
export function bandana(p, { color = 0x27357a, pattern = 0xe9e4da, front = 0.36, off = 0.085 } = {}) {
  const H = p.H;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#' + new THREE.Color(color).getHexString(); x.fillRect(0, 0, 512, 128);
  x.fillStyle = '#' + new THREE.Color(pattern).getHexString();
  x.strokeStyle = x.fillStyle; x.lineWidth = 2.2;
  const r = rng(12);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 10; i++) {
    const cx = i * 51 + (row % 2) * 25 + r() * 10, cy = row * 43 + 20 + r() * 8;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11); x.stroke(); }
    x.beginPath(); x.arc(cx, cy, 3.5, 0, 7); x.fill();
    x.beginPath(); x.arc(cx + 25, cy + 21, 2.4, 0, 7); x.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  const A = 48, V = 12;
  const line = [[0, front], [0.9, front - 0.05], [1.4, 0.24], [2.2, 0.0], [Math.PI, -0.08]];
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= A; i++) {
    const v = j / V, a = (i / A) * Math.PI * 2;
    const pEnd = Math.acos(table(line, Math.abs(wrapPi(a))));
    const P = H.at(a, v * pEnd, off + 0.03 * Math.sin(Math.PI * v) * (1 - Math.cos(a)) * 0.5 - 0.015 * smooth(0.85, 1, v));
    pos.push(P.x, P.y, P.z);
    uv.push(i / A, v);
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < A; i++) {
    const a = j * (A + 1) + i, b = a + 1, cc = a + A + 1, d = cc + 1;
    idx.push(a, cc, b, b, cc, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const grp = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  grp.add(mesh(g, m));
  // a folded rim along the forehead
  const rim = [];
  for (let i = -6; i <= 6; i++) { const a = (i / 6) * 1.5; rim.push(H.at(a, Math.acos(table(line, Math.abs(a))) - 0.04, off + 0.005)); }
  grp.add(mesh(strand(rim, { r: 0.03, flat: 0.6, profile: 'round', seg: 24, radial: 6 }), mat(color, { rough: 0.85 })));
  // knot + tails at the back
  const k = H.at(Math.PI, Math.acos(0.02), off + 0.02);
  grp.add(mesh(sphere(0.06, 10, 8), mat(color, { rough: 0.85 }), { x: k.x, y: k.y, z: k.z }));
  for (const s of [1, -1]) grp.add(mesh(box(0.08, 0.26, 0.025, 0.012), mat(color, { rough: 0.85 }), { x: k.x + s * 0.04, y: k.y - 0.13, z: k.z - 0.03, rz: s * 0.25, rx: 0.2 }));
  return grp;
}

/** Sunglasses fitted to the face. style: 'aviator' | 'round' | 'wrap'. */
export function shades(p, { style = 'aviator', lens = 0x0a0a0a, frame = 0xb9b3a6, fy = 0.03, scale = 1, onHead = false } = {}) {
  const H = p.H;
  const g = new THREE.Group();
  const lm = new THREE.MeshStandardMaterial({ color: lens, roughness: 0.06, metalness: 0.7 });
  const fm = mat(frame, { rough: 0.2, metal: 0.9 });
  const ex = style === 'round' ? 0.36 : 0.38;
  const lensR = (style === 'round' ? 0.16 : 0.26) * H.FX * scale;
  for (const s of [1, -1]) {
    const { p: c, n } = H.surf(s * ex, fy);
    const pos = c.clone().addScaledVector(n, 0.045);
    const shape = new THREE.Shape();
    if (style === 'aviator') {
      // teardrop: flat top, deeper toward the nose
      const pts = [];
      for (let i = 0; i < 24; i++) {
        const t = (i / 24) * Math.PI * 2;
        let x = Math.cos(t) * lensR * 1.12, y = Math.sin(t) * lensR * 0.85;
        if (y > 0) y *= 0.62 * (1 + 0.15 * x / lensR);
        if (y < 0) { const inner = (1 - x / (lensR * 1.12)) * 0.5; y *= 1 + 0.35 * inner; x -= lensR * 0.12 * inner * (-y / lensR); }
        pts.push(new THREE.Vector2(x * s, y));
      }
      shape.setFromPoints(pts);
      g.userData.outline = g.userData.outline || [];
      g.userData.outline[s > 0 ? 0 : 1] = pts;
    } else {
      shape.absarc(0, 0, lensR, 0, Math.PI * 2);
    }
    const lg = new THREE.ShapeGeometry(shape, 16);
    const lmesh = new THREE.Mesh(lg, lm);
    lmesh.applyMatrix4(frameAt(pos, new V3(n.x * 0.4, n.y * 0.4, 1).normalize()));
    lmesh.castShadow = true;
    g.add(lmesh);
    const outline = style === 'aviator' ? g.userData.outline[s > 0 ? 0 : 1] : circle(0, 0, lensR, 24);
    const loop = [...outline, outline[0], outline[1]].map((v) => new V3(v.x, v.y, 0));
    const ring = new THREE.Mesh(strand(loop, { r: 0.008, flat: 1, profile: 'round', seg: 40, radial: 4, out: new V3(0, 0, 1) }), fm);
    ring.applyMatrix4(frameAt(pos.clone().addScaledVector(n, 0.002), new V3(n.x * 0.4, n.y * 0.4, 1).normalize()));
    g.add(ring);
    if (onHead) continue;
    // temple arm back to the ear
    const ear = H.at(s * Math.PI / 2, Math.PI / 2 - 0.12, 0.02);
    const hinge = new V3(s * (ex * H.FX + lensR * 1.1), pos.y + lensR * 0.3, pos.z - 0.01);
    g.add(mesh(strand([hinge, hinge.clone().lerp(ear, 0.5).add(new V3(s * 0.02, 0, 0)), ear], { r: 0.008, flat: 1, profile: 'round', seg: 6, radial: 4 }), fm));
  }
  // bridge
  const b = H.surf(0, fy + 0.08);
  const bp = b.p.addScaledVector(b.n, 0.075);
  g.add(mesh(cyl(0.007, 0.007, 0.12 * scale, 5), fm, { x: bp.x, y: bp.y, z: bp.z, rz: Math.PI / 2 }));
  if (style === 'aviator') g.add(mesh(cyl(0.005, 0.005, 0.1 * scale, 5), fm, { x: bp.x, y: bp.y + lensR * 0.75, z: bp.z - 0.004, rz: Math.PI / 2 }));
  if (onHead) { g.rotation.x = -0.95; g.position.set(0, 0.12, 0.07); g.scale.setScalar(1.08); }
  return g;
}

export function scarf(color = 0x8a1a1f, { y = 1.32 } = {}) {
  const g = new THREE.Group();
  const m = mat(color, { rough: 0.85 });
  g.add(mesh(new THREE.TorusGeometry(0.115, 0.05, 8, 20), m, { y, rx: Math.PI / 2 }));
  g.add(mesh(box(0.08, 0.32, 0.035, 0.016), m, { x: 0.05, y: y - 0.19, z: 0.19, rz: 0.08, rx: -0.15 }));
  g.add(mesh(box(0.075, 0.26, 0.035, 0.016), m, { x: -0.03, y: y - 0.16, z: 0.2, rz: -0.12, rx: -0.12 }));
  return g;
}

/** A necklace chain hanging on the chest. */
export function necklace(p, { color = 0xcfc8ba, drop = 0.2, width = 0.13, r = 0.007, metal = true, beads = false } = {}) {
  const pts = [];
  const zf = p.build?.depth ?? 0.16;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, x = lerp(-width, width, t), sag = Math.sin(Math.PI * t);
    pts.push(new V3(x, 1.3 - sag * drop, 0.05 + sag * (zf + 0.02)));
  }
  const m = metal ? mat(color, { rough: 0.2, metal: 1 }) : mat(color, { rough: 0.6 });
  const g = new THREE.Group();
  g.add(mesh(strand(pts, { r, flat: 1, profile: 'round', seg: 20, radial: 4, out: new V3(0, 0, 1) }), m));
  if (beads) {
    const curve = new THREE.CatmullRomCurve3(pts);
    for (let i = 1; i < 12; i++) { const q = curve.getPointAt(i / 12); g.add(mesh(sphere(r * 2.2, 8, 6), m, { x: q.x, y: q.y, z: q.z + 0.005 })); }
  }
  return g;
}

/** Wallet chain hanging from the belt. */
export function chain() {
  const g = new THREE.Group();
  const m = mat(0xcfc8ba, { rough: 0.2, metal: 1 });
  g.add(mesh(new THREE.TorusGeometry(0.17, 0.01, 5, 24, Math.PI), m, { x: 0.12, y: -0.36, z: 0.14, rz: Math.PI, rx: 0.35, ry: 0.5 }));
  return g;
}

/** Small round pin badges on a jacket. */
export function badges(parent, list) {
  for (const [x, y, z, color, r = 0.03] of list) {
    parent.add(mesh(cyl(r, r, 0.012, 14), mat(color, { rough: 0.3 }), { x, y, z, rx: Math.PI / 2 }));
  }
}

/* ---------------- instruments ---------------- */

function extrude(shape, depth, color, opts = {}) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 16 });
  geo.translate(0, 0, -depth / 2);
  return mesh(geo, mat(color, { rough: 0.25, ...opts }));
}

/** Single-cutaway carved-top guitar silhouette (generic, not a trademark outline). */
function singleCutShape(s = 1) {
  const sh = new THREE.Shape();
  sh.moveTo(0.05 * s, -0.17 * s);
  sh.bezierCurveTo(0.16 * s, -0.3 * s, 0.14 * s, -0.42 * s, -0.02 * s, -0.42 * s);
  sh.bezierCurveTo(-0.22 * s, -0.42 * s, -0.4 * s, -0.36 * s, -0.4 * s, -0.12 * s);
  sh.bezierCurveTo(-0.4 * s, 0.02 * s, -0.33 * s, 0.06 * s, -0.33 * s, 0.14 * s);
  sh.bezierCurveTo(-0.33 * s, 0.3 * s, -0.2 * s, 0.36 * s, -0.05 * s, 0.33 * s);
  sh.bezierCurveTo(0.05 * s, 0.31 * s, 0.1 * s, 0.25 * s, 0.13 * s, 0.17 * s);
  sh.lineTo(0.13 * s, 0.07 * s);
  sh.bezierCurveTo(0.05 * s, 0.1 * s, 0.03 * s, 0.03 * s, 0.07 * s, -0.02 * s);
  sh.bezierCurveTo(0.12 * s, -0.08 * s, 0.1 * s, -0.12 * s, 0.05 * s, -0.17 * s);
  return sh;
}
function doubleCutShape(s = 1, horn = 0.12) {
  const sh = new THREE.Shape();
  sh.moveTo(-0.38 * s, 0);
  sh.bezierCurveTo(-0.38 * s, -0.28 * s, -0.15 * s, -0.36 * s, 0.02 * s, -0.28 * s);
  sh.bezierCurveTo(0.12 * s, -0.24 * s, 0.14 * s, -0.24 * s, (0.2 + horn) * s, -0.2 * s);
  sh.bezierCurveTo(0.16 * s, -0.1 * s, 0.1 * s, -0.08 * s, 0.1 * s, 0);
  sh.bezierCurveTo(0.1 * s, 0.08 * s, 0.16 * s, 0.1 * s, (0.16 + horn * 0.6) * s, 0.22 * s);
  sh.bezierCurveTo(0.1 * s, 0.26 * s, 0.05 * s, 0.26 * s, 0.0 * s, 0.28 * s);
  sh.bezierCurveTo(-0.15 * s, 0.36 * s, -0.38 * s, 0.28 * s, -0.38 * s, 0);
  return sh;
}

/**
 * A guitar laid out along +X (neck) from the body centre, strings facing +Z.
 * kind: 'single' | 'double' | 'hollow' | 'bass'. top: a carved-top colour; burst: its darker edge.
 */
export function guitar({ kind = 'single', color = 0x7a1a12, top = null, burst = null, neck = 0x3a2416, hardware = 0xd8d2c4, guard = null, scale = 1 } = {}) {
  const g = new THREE.Group();
  const isBass = kind === 'bass';
  const shape = kind === 'single' ? singleCutShape(1) : doubleCutShape(1, kind === 'bass' ? 0.2 : kind === 'hollow' ? 0.04 : 0.12);
  const depth = kind === 'hollow' ? 0.12 : 0.08;
  g.add(extrude(shape, depth, color, { rough: 0.22 }));
  if (top) {
    if (burst) {
      const t = extrude(shape, 0.004, burst, { rough: 0.15 });
      t.scale.set(0.97, 0.97, 1); t.position.z = depth / 2 + 0.017;
      g.add(t);
    }
    const t = extrude(shape, 0.004, top, { rough: 0.15 });
    t.scale.set(burst ? 0.78 : 0.9, burst ? 0.78 : 0.9, 1);
    t.position.set(burst ? -0.04 : 0, burst ? -0.02 : 0, depth / 2 + 0.019);
    g.add(t);
  }
  const hw = mat(hardware, { rough: 0.2, metal: 1 });
  const zTop = depth / 2 + 0.03;
  if (guard) g.add(mesh(box(0.2, 0.12, 0.006, 0.03), mat(guard, { rough: 0.3 }), { x: -0.02, y: -0.19, z: zTop - 0.008, rz: 0.4 }));
  if (isBass) {
    g.add(mesh(box(0.08, 0.06, 0.02, 0.01), mat(0x111111), { x: -0.08, y: 0.02, z: zTop }));
    g.add(mesh(box(0.06, 0.2, 0.02, 0.01), mat(0x111111), { x: -0.24, z: zTop }));
  } else {
    g.add(mesh(box(0.07, 0.16, 0.03, 0.01), kind === 'single' ? hw : mat(0x111111), { x: -0.02, z: zTop }));
    g.add(mesh(box(0.07, 0.16, 0.03, 0.01), kind === 'single' ? hw : mat(0x111111), { x: -0.17, z: zTop }));
    g.add(mesh(box(0.03, 0.18, 0.03, 0.01), hw, { x: -0.28, z: zTop }));
  }
  if (kind === 'hollow') {
    for (const sy of [1, -1]) g.add(mesh(box(0.14, 0.025, 0.01, 0.01), mat(0x0a0a0a), { x: -0.12, y: 0.17 * sy, z: depth / 2 + 0.022, rz: 0.3 * sy }));
  }
  for (let i = 0; i < 4; i++) g.add(mesh(cyl(0.022, 0.022, 0.03, 10), mat(0xd9c38a, { rough: 0.3 }), { x: -0.25 - (i % 2) * 0.07, y: -0.2 - Math.floor(i / 2) * 0.06, z: zTop - 0.01, rx: Math.PI / 2 }));
  const neckLen = isBass ? 0.95 : 0.66;
  const nm = mat(neck, { rough: 0.5 });
  g.add(mesh(box(neckLen, 0.07, 0.05, 0.02), nm, { x: 0.08 + neckLen / 2, z: 0.02 }));
  g.add(mesh(box(neckLen, 0.072, 0.012, 0.004), mat(0x1b120c, { rough: 0.6 }), { x: 0.08 + neckLen / 2, z: 0.05 }));
  for (let i = 1; i < 12; i++) g.add(mesh(box(0.006, 0.072, 0.016, 0.002), hw, { x: 0.08 + neckLen * (1 - Math.pow(0.86, i)), z: 0.052 }));
  g.add(mesh(box(isBass ? 0.26 : 0.2, isBass ? 0.09 : 0.11, 0.04, 0.02), mat(isBass ? color : 0x101010, { rough: 0.3 }), { x: 0.08 + neckLen + 0.11, rz: isBass ? 0 : 0.05, ry: isBass ? 0 : -0.25 }));
  const n = isBass ? 4 : 6;
  for (let i = 0; i < n; i++) {
    const y = (i - (n - 1) / 2) * 0.011;
    g.add(mesh(cyl(0.0025, 0.0025, neckLen + 0.36, 3), hw, { x: -0.1 + (neckLen + 0.36) / 2 - 0.05, y, z: zTop + 0.02, rz: Math.PI / 2 }));
  }
  const strap = mesh(new THREE.TorusGeometry(0.5, 0.025, 6, 30, Math.PI * 0.9), mat(0x161210, { rough: 0.8 }), { x: 0.05, y: 0.2, z: -0.18, rz: 0.2, rx: 0.2 });
  strap.scale.set(0.9, 1.1, 1);
  g.add(strap);
  g.scale.setScalar(scale);
  return g;
}

/** Hang a guitar across the body: body low on the right, neck up to the left hand. */
export function strapOn(parts, gtr, { tilt = 0.5 } = {}) {
  const holder = new THREE.Group();
  holder.add(gtr);
  gtr.position.set(-0.08, 0, 0);
  holder.rotation.z = tilt;
  parts.front.add(holder);
  parts.armL.rotation.set(-1.1, 0.2, 0.55);
  parts.armR.rotation.set(-0.7, -0.2, -0.15);
  parts.instrument = holder;
  return holder;
}

export function handMic() {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.028, 0.02, 0.22, 12), mat(0x1a1a1a, { rough: 0.3, metal: 0.4 }), { y: -0.06 }));
  g.add(mesh(sphere(0.05, 14, 10), mat(0x9a958c, { rough: 0.35, metal: 0.9 }), { y: 0.08 }));
  return g;
}

export function sticks() {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.011, 0.017, 0.5, 8), mat(0xd9c39a, { rough: 0.6 }), { y: 0.16 }));
  return g;
}

/** A keyboard on an X stand, placed in front of the figure. */
export function keyboard({ color = 0x141414 } = {}) {
  const g = new THREE.Group();
  const tex = cached('keys-tex', () => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#e9e1d0'; x.fillRect(0, 0, 512, 64);
    const white = 512 / 36;
    x.fillStyle = '#222';
    for (let i = 0; i <= 36; i++) x.fillRect(i * white, 0, 1.5, 64);
    for (let i = 0; i < 36; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) x.fillRect(i * white + white * 0.65, 0, white * 0.7, 38);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  g.add(mesh(box(1.4, 0.09, 0.42, 0.03), mat(color, { rough: 0.35 })));
  g.add(mesh(new THREE.PlaneGeometry(1.25, 0.18), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }), { y: 0.047, z: 0.08, rx: -Math.PI / 2 }));
  g.add(mesh(box(0.3, 0.02, 0.06, 0.01), mat(0xb3121b, { emissive: 0xb3121b }), { x: -0.45, y: 0.05, z: -0.13 }));
  const leg = mat(0x2a2a2a, { rough: 0.3, metal: 0.8 });
  for (const x of [0.35, -0.35]) for (const rz of [0.55, -0.55]) g.add(mesh(cyl(0.025, 0.025, 1.0, 8), leg, { x, y: -0.45, rz }));
  return g;
}

/** Fallback move any figure (or a swapped-in .glb) can do: hop and half-spin. */
export function genericMove(group, tl) {
  const target = group.userData.parts?.body ?? group;
  tl.to(target.position, { y: 0.25, duration: 0.22, ease: 'power2.out' })
    .to(target.rotation, { y: Math.PI * 2, duration: 0.6, ease: 'power2.inOut' }, '<')
    .to(target.position, { y: 0, duration: 0.3, ease: 'bounce.out' })
    .set(target.rotation, { y: 0 });
  return tl;
}
