// Shared toy-figure kit: vinyl-collectible proportions built from primitives.
// Figures face +Z. Their own left hand is on +X.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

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

export function mesh(geo, material, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  return m;
}

export const box = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const sphere = (r, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);
export const cyl = (rt, rb, h, s = 24, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open);
export const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14);

/** Deterministic random so every figure looks the same on every load. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export const SKIN = { light: 0xe8c4a8, fair: 0xf0d2bb, tan: 0xd4a582, olive: 0xc99a78, deep: 0x9a6a4e };
export const HEAD_Y = 1.62;
export const HEAD_R = 0.44;

/**
 * Base body. Returns the root group plus named pivots for animation:
 * body (idle sway), torso, headPivot, head, armL/armR (shoulder pivots),
 * handL/handR (attach points), legL/legR, front (instrument mount).
 */
export function baseFigure({
  skin = SKIN.light, shirt = 0x1a1a1a, pants = 0x1b1c22, boots = 0x111111,
  jacket = null, sleeves = null, bare = false, eyes = true, brows = 0x2a1a12, mouth = true,
} = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // legs + boots
  const legGeo = capsule(0.13, 0.42);
  const legL = new THREE.Group(); legL.position.set(0.16, 0.62, 0);
  const legR = new THREE.Group(); legR.position.set(-0.16, 0.62, 0);
  for (const leg of [legL, legR]) {
    leg.add(mesh(legGeo, mat(pants, { rough: 0.7 }), { y: -0.3 }));
    leg.add(mesh(box(0.26, 0.16, 0.36, 0.06), mat(boots, { rough: 0.35 }), { y: -0.56, z: 0.05 }));
    body.add(leg);
  }

  // torso
  const torso = new THREE.Group();
  torso.position.y = 0.98;
  body.add(torso);
  const torsoColor = bare ? skin : shirt;
  torso.add(mesh(box(0.7, 0.66, 0.44, 0.16), mat(torsoColor, { rough: bare ? 0.5 : 0.65 })));
  // belt
  torso.add(mesh(box(0.72, 0.08, 0.46, 0.03), mat(0x0d0d0d, { rough: 0.3 }), { y: -0.3 }));
  torso.add(mesh(box(0.1, 0.07, 0.04, 0.01), mat(0xb8b2a6, { rough: 0.25, metal: 0.9 }), { y: -0.3, z: 0.235 }));
  if (jacket) {
    const jm = mat(jacket, { rough: 0.32 });
    // open jacket: two front panels, back panel, collar
    torso.add(mesh(box(0.24, 0.68, 0.06, 0.03), jm, { x: 0.25, z: 0.215 }));
    torso.add(mesh(box(0.24, 0.68, 0.06, 0.03), jm, { x: -0.25, z: 0.215 }));
    torso.add(mesh(box(0.74, 0.7, 0.36, 0.14), jm, { z: -0.06 }));
    torso.add(mesh(box(0.2, 0.14, 0.05, 0.02), jm, { x: 0.18, y: 0.28, z: 0.24, rz: 0.5 }));
    torso.add(mesh(box(0.2, 0.14, 0.05, 0.02), jm, { x: -0.18, y: 0.28, z: 0.24, rz: -0.5 }));
  }

  // neck + head
  body.add(mesh(cyl(0.11, 0.12, 0.16), mat(skin), { y: 1.36 }));
  const headPivot = new THREE.Group();
  headPivot.position.y = HEAD_Y;
  body.add(headPivot);
  const head = mesh(sphere(HEAD_R, 40, 30), mat(skin, { rough: 0.55 }), { sy: 1.02 });
  headPivot.add(head);
  // ears
  headPivot.add(mesh(sphere(0.07, 12, 10), mat(skin), { x: HEAD_R * 0.98, y: -0.03, sz: 0.6 }));
  headPivot.add(mesh(sphere(0.07, 12, 10), mat(skin), { x: -HEAD_R * 0.98, y: -0.03, sz: 0.6 }));
  // simple face
  if (eyes) {
    const eyeM = mat(0x0c0a09, { rough: 0.2 });
    headPivot.add(mesh(sphere(0.045, 14, 10), eyeM, { x: 0.15, y: 0.02, z: HEAD_R * 0.93, sz: 0.5 }));
    headPivot.add(mesh(sphere(0.045, 14, 10), eyeM, { x: -0.15, y: 0.02, z: HEAD_R * 0.93, sz: 0.5 }));
    if (brows !== null) {
      headPivot.add(mesh(box(0.12, 0.025, 0.03, 0.01), mat(brows), { x: 0.15, y: 0.11, z: HEAD_R * 0.92, rz: -0.08 }));
      headPivot.add(mesh(box(0.12, 0.025, 0.03, 0.01), mat(brows), { x: -0.15, y: 0.11, z: HEAD_R * 0.92, rz: 0.08 }));
    }
  }
  headPivot.add(mesh(sphere(0.05, 12, 10), mat(skin), { y: -0.06, z: HEAD_R * 0.98, sz: 0.7 })); // nose
  if (mouth) headPivot.add(mesh(box(0.11, 0.022, 0.02, 0.008), mat(0x5a2a22), { y: -0.18, z: HEAD_R * 0.9 }));

  // arms (pivot at shoulder, hanging down -Y)
  const armColor = sleeves ?? (jacket ?? (bare ? skin : shirt));
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(0.43 * side, 1.22, 0);
    pivot.add(mesh(capsule(0.1, 0.34), mat(armColor, { rough: jacket ? 0.32 : 0.6 }), { y: -0.24 }));
    const hand = new THREE.Group();
    hand.position.y = -0.52;
    hand.add(mesh(sphere(0.105, 16, 12), mat(skin)));
    pivot.add(hand);
    pivot.rotation.z = 0.12 * side;
    body.add(pivot);
    return { pivot, hand };
  };
  const L = makeArm(1);
  const R = makeArm(-1);

  // mount point for instruments, in front of the torso
  const front = new THREE.Group();
  front.position.set(0, 0.9, 0.3);
  body.add(front);

  const parts = { root, body, torso, headPivot, head, armL: L.pivot, armR: R.pivot, handL: L.hand, handR: R.hand, legL, legR, front };
  root.userData.parts = parts;
  return parts;
}

/* ---------------- hair ---------------- */

/** Skull cap of hair over the top and back of the head. */
export function hairCap(color, { r = HEAD_R * 1.06, coverFront = 0.32, rough = 0.75 } = {}) {
  // thetaLength limits how far down it goes; phi rotated so the gap is at the face
  const g = new THREE.SphereGeometry(r, 36, 24, Math.PI * (0.5 + coverFront), Math.PI * (2 - coverFront * 2), 0, Math.PI * 0.62);
  return mesh(g, mat(color, { rough }), { y: 0.02 });
}

/** A mass of curls: spheres scattered on a shell around the head, falling to the shoulders. */
export function curls(color, { seed = 3, count = 70, radius = HEAD_R * 1.1, size = 0.13, drop = 0.55, front = 0.25, faceGap = 0.9 } = {}) {
  const g = new THREE.Group();
  const r = rng(seed);
  const geo = sphere(1, 14, 10);
  const m = mat(color, { rough: 0.8 });
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2;           // around Y
    const facing = Math.cos(a);              // +1 = toward the face (+Z)
    if (facing > faceGap && r() > front) continue;
    const yN = r();
    let y = 0.38 - yN * (0.38 + drop);
    if (facing > 0.2 && y < -0.2) y = -0.2 + (y + 0.2) * 0.25; // keep curls off the chest so the guitar shows
    const shell = y > 0 ? Math.sqrt(Math.max(0.02, 1 - (y / (radius + 0.05)) ** 2)) * radius : radius * (1 + yN * 0.15);
    const s = size * (0.7 + r() * 0.6);
    const c = mesh(geo, m, { x: Math.sin(a) * shell, y, z: Math.cos(a) * shell * (facing > 0 ? 0.92 : 1), sx: s, sy: s, sz: s });
    g.add(c);
  }
  g.add(hairCap(color, { coverFront: 0.22, rough: 0.85 }));
  return g;
}

/** Long straight hair: cap plus a curved curtain down the back and sides. */
export function longHair(color, { length = 0.8, width = 1.1, bangs = false, part = false } = {}) {
  const g = new THREE.Group();
  const m = mat(color, { rough: 0.62 });
  g.add(hairCap(color, { coverFront: bangs ? 0.18 : 0.3, rough: 0.62 }));
  const curtain = new THREE.CylinderGeometry(HEAD_R * 1.08, HEAD_R * 1.18 * width, length, 32, 1, true, Math.PI * 0.36, Math.PI * 1.28);
  const c = mesh(curtain, m, { y: -length / 2 + 0.05 });
  c.material = m.clone(); c.material.side = THREE.DoubleSide;
  g.add(c);
  if (bangs) g.add(mesh(box(0.62, 0.14, 0.12, 0.05), m, { y: 0.27, z: HEAD_R * 0.82, rx: -0.35 }));
  if (part) g.add(mesh(box(0.03, 0.02, 0.4, 0.01), mat(0x000000), { y: HEAD_R * 1.05, z: 0.05 }));
  return g;
}

/** Spiky, punky hair. */
export function spikes(color, { seed = 9, count = 22, len = 0.26 } = {}) {
  const g = new THREE.Group();
  const r = rng(seed);
  const m = mat(color, { rough: 0.7 });
  g.add(hairCap(color, { coverFront: 0.34 }));
  const geo = new THREE.ConeGeometry(0.075, 1, 8);
  for (let i = 0; i < count; i++) {
    const theta = r() * Math.PI * 2;
    const phi = 0.15 + r() * 0.9; // from top
    if (Math.cos(theta) > 0.6 && phi > 0.6) continue;
    const dir = new THREE.Vector3(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta));
    const l = len * (0.7 + r() * 0.6);
    const s = mesh(geo, m, { sy: l });
    s.position.copy(dir.clone().multiplyScalar(HEAD_R * 0.98 + l * 0.4));
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    g.add(s);
  }
  return g;
}

/** Slicked-back short hair. */
export function slick(color) {
  const g = new THREE.Group();
  g.add(hairCap(color, { r: HEAD_R * 1.05, coverFront: 0.3, rough: 0.25 }));
  g.add(mesh(box(0.5, 0.12, 0.3, 0.06), mat(color, { rough: 0.25 }), { y: 0.36, z: 0.14, rx: -0.4 }));
  return g;
}

export function beard(color, { full = true } = {}) {
  const g = new THREE.SphereGeometry(HEAD_R * 1.02, 32, 16, Math.PI * 0.68, Math.PI * 0.64, Math.PI * 0.55, Math.PI * 0.32);
  const m = mesh(g, mat(color, { rough: 0.9 }), { y: -0.02 });
  const grp = new THREE.Group();
  grp.add(m);
  if (full) grp.add(mesh(box(0.2, 0.05, 0.06, 0.02), mat(color, { rough: 0.9 }), { y: -0.12, z: HEAD_R * 0.92 }));
  return grp;
}

/* ---------------- headwear + eyewear ---------------- */

export function topHat(color = 0x0c0c0c, band = 0x6b4a2b) {
  const g = new THREE.Group();
  const m = mat(color, { rough: 0.55 });
  g.add(mesh(cyl(0.6, 0.6, 0.04, 40), m, { y: 0 }));
  g.add(mesh(cyl(0.36, 0.34, 0.62, 36), m, { y: 0.31 }));
  g.add(mesh(cyl(0.345, 0.345, 0.09, 36), mat(band, { rough: 0.4 }), { y: 0.08 }));
  // little coin/concho band detail
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(mesh(cyl(0.025, 0.025, 0.012, 10), mat(0xc9c2b4, { rough: 0.2, metal: 1 }), { x: Math.sin(a) * 0.35, y: 0.08, z: Math.cos(a) * 0.35, rx: Math.PI / 2, rz: -a }));
  }
  return g;
}

export function fedora(color = 0x1a1714, band = 0x7a1015) {
  const g = new THREE.Group();
  const m = mat(color, { rough: 0.7 });
  g.add(mesh(cyl(0.6, 0.62, 0.035, 40), m, { sy: 1 }));
  g.add(mesh(cyl(0.3, 0.37, 0.32, 32), m, { y: 0.16 }));
  g.add(mesh(box(0.1, 0.06, 0.5, 0.03), m, { y: 0.32 })); // pinch
  g.add(mesh(cyl(0.372, 0.372, 0.07, 32), mat(band), { y: 0.05 }));
  return g;
}

export function bandana(color = 0xb3121b) {
  const g = new THREE.Group();
  const m = mat(color, { rough: 0.8 });
  g.add(mesh(new THREE.TorusGeometry(HEAD_R * 1.0, 0.07, 10, 40), m, { rx: Math.PI / 2 - 0.15, y: 0.2, sy: 1.08 }));
  // knot + tails at the back
  g.add(mesh(sphere(0.07, 10, 8), m, { y: 0.2, z: -HEAD_R * 1.05 }));
  g.add(mesh(box(0.08, 0.28, 0.03, 0.015), m, { x: 0.05, y: 0.04, z: -HEAD_R * 1.08, rz: 0.2 }));
  g.add(mesh(box(0.08, 0.24, 0.03, 0.015), m, { x: -0.06, y: 0.06, z: -HEAD_R * 1.08, rz: -0.25 }));
  return g;
}

export function cap(color = 0x111111, { backwards = true } = {}) {
  const g = new THREE.Group();
  const m = mat(color, { rough: 0.7 });
  g.add(mesh(new THREE.SphereGeometry(HEAD_R * 1.07, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), m, { y: 0.03 }));
  g.add(mesh(box(0.42, 0.03, 0.3, 0.015), m, { y: 0.14, z: (backwards ? -1 : 1) * 0.5 }));
  return g;
}

/** Sunglasses. style: 'aviator' | 'round' | 'wrap'. */
export function shades({ style = 'aviator', lens = 0x0a0a0a, frame = 0xb9b3a6 } = {}) {
  const g = new THREE.Group();
  const lm = mat(lens, { rough: 0.05, metal: 0.6 });
  const fm = mat(frame, { rough: 0.2, metal: 0.9 });
  const z = HEAD_R * 0.97;
  if (style === 'wrap') {
    g.add(mesh(box(0.56, 0.11, 0.06, 0.04), lm, { y: 0.03, z }));
  } else {
    const r = style === 'round' ? 0.085 : 0.1;
    for (const s of [1, -1]) {
      const l = mesh(cyl(r, r, 0.02, 24), lm, { x: 0.15 * s, y: 0.02, z, rx: Math.PI / 2, sz: style === 'aviator' ? 1.15 : 1 });
      g.add(l);
      g.add(mesh(new THREE.TorusGeometry(r, 0.012, 6, 24), fm, { x: 0.15 * s, y: 0.02, z: z + 0.01, sy: style === 'aviator' ? 1.15 : 1 }));
    }
    g.add(mesh(cyl(0.01, 0.01, 0.1, 6), fm, { y: 0.05, z: z + 0.01, rz: Math.PI / 2 }));
  }
  // arms of the glasses
  for (const s of [1, -1]) g.add(mesh(cyl(0.01, 0.01, 0.38, 6), fm, { x: HEAD_R * 0.86 * s, y: 0.03, z: 0.18, rx: Math.PI / 2 }));
  return g;
}

export function scarf(color = 0x8a1a1f) {
  const g = new THREE.Group();
  const m = mat(color, { rough: 0.85 });
  g.add(mesh(new THREE.TorusGeometry(0.17, 0.065, 10, 24), m, { y: 1.33, rx: Math.PI / 2 }));
  g.add(mesh(box(0.1, 0.36, 0.04, 0.02), m, { x: 0.07, y: 1.14, z: 0.24, rz: 0.08 }));
  g.add(mesh(box(0.09, 0.3, 0.04, 0.02), m, { x: -0.04, y: 1.16, z: 0.25, rz: -0.12 }));
  return g;
}

export function chain() {
  const g = new THREE.Group();
  const m = mat(0xcfc8ba, { rough: 0.2, metal: 1 });
  g.add(mesh(new THREE.TorusGeometry(0.24, 0.012, 6, 32, Math.PI), m, { x: 0.18, y: -0.4, z: 0.2, rz: Math.PI, rx: 0.4 }));
  return g;
}

/* ---------------- instruments ---------------- */

function extrude(shape, depth, color, opts = {}) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 24 });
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
 * kind: 'single' | 'double' | 'hollow' | 'bass'.
 */
export function guitar({ kind = 'single', color = 0x7a1a12, top = null, neck = 0x3a2416, hardware = 0xd8d2c4, scale = 1 } = {}) {
  const g = new THREE.Group();
  const isBass = kind === 'bass';
  const shape = kind === 'single' ? singleCutShape(1) : doubleCutShape(1, kind === 'bass' ? 0.2 : kind === 'hollow' ? 0.04 : 0.12);
  const depth = kind === 'hollow' ? 0.12 : 0.08;
  const bodyMesh = extrude(shape, depth, color, { rough: 0.22 });
  g.add(bodyMesh);
  if (top) {
    const t = extrude(shape, 0.005, top, { rough: 0.15 });
    t.scale.set(0.9, 0.9, 1);
    t.position.z = depth / 2 + 0.018;
    g.add(t);
  }
  const hw = mat(hardware, { rough: 0.2, metal: 1 });
  const zTop = depth / 2 + 0.03;
  if (isBass) {
    g.add(mesh(box(0.08, 0.06, 0.02, 0.01), mat(0x111111), { x: -0.08, y: 0.02, z: zTop }));
    g.add(mesh(box(0.06, 0.2, 0.02, 0.01), mat(0x111111), { x: -0.24, z: zTop }));
  } else {
    g.add(mesh(box(0.07, 0.16, 0.03, 0.01), kind === 'single' ? hw : mat(0x111111), { x: -0.02, z: zTop }));
    g.add(mesh(box(0.07, 0.16, 0.03, 0.01), kind === 'single' ? hw : mat(0x111111), { x: -0.17, z: zTop }));
    g.add(mesh(box(0.03, 0.18, 0.03, 0.01), hw, { x: -0.28, z: zTop }));
  }
  if (kind === 'hollow') {
    for (const sy of [1, -1]) g.add(mesh(box(0.14, 0.025, 0.01, 0.01), mat(0x0a0a0a), { x: -0.12, y: 0.17 * sy, z: depth / 2 + 0.016, rz: 0.3 * sy }));
  }
  // knobs
  for (let i = 0; i < 4; i++) g.add(mesh(cyl(0.022, 0.022, 0.03, 12), mat(0xd9c38a, { rough: 0.3 }), { x: -0.25 - (i % 2) * 0.07, y: -0.2 - Math.floor(i / 2) * 0.06, z: zTop - 0.01, rx: Math.PI / 2 }));
  // neck, fretboard, headstock
  const neckLen = isBass ? 0.95 : 0.66;
  const nm = mat(neck, { rough: 0.5 });
  g.add(mesh(box(neckLen, 0.07, 0.05, 0.02), nm, { x: 0.08 + neckLen / 2, z: 0.02 }));
  g.add(mesh(box(neckLen, 0.072, 0.012, 0.004), mat(0x1b120c, { rough: 0.6 }), { x: 0.08 + neckLen / 2, z: 0.05 }));
  for (let i = 1; i < 12; i++) g.add(mesh(box(0.006, 0.072, 0.016, 0.002), hw, { x: 0.08 + neckLen * (1 - Math.pow(0.86, i)), z: 0.052 }));
  const head = mesh(box(isBass ? 0.26 : 0.2, isBass ? 0.09 : 0.11, 0.04, 0.02), mat(isBass ? color : 0x101010, { rough: 0.3 }), { x: 0.08 + neckLen + 0.11, z: 0.0, rz: isBass ? 0 : 0.05, ry: isBass ? 0 : -0.25 });
  g.add(head);
  // strings as thin lines
  const n = isBass ? 4 : 6;
  for (let i = 0; i < n; i++) {
    const y = (i - (n - 1) / 2) * 0.011;
    g.add(mesh(cyl(0.0025, 0.0025, neckLen + 0.36, 4), hw, { x: -0.1 + (neckLen + 0.36) / 2 - 0.05, y, z: zTop + 0.02, rz: Math.PI / 2 }));
  }
  // strap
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
  // left hand to the neck, right hand over the strings
  parts.armL.rotation.set(-1.1, 0.2, 0.55);
  parts.armR.rotation.set(-0.7, -0.2, -0.15);
  parts.instrument = holder;
  return holder;
}

export function handMic() {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.03, 0.022, 0.24, 14), mat(0x1a1a1a, { rough: 0.3, metal: 0.4 }), { y: -0.06 }));
  g.add(mesh(sphere(0.055, 16, 12), mat(0x9a958c, { rough: 0.35, metal: 0.9 }), { y: 0.09 }));
  return g;
}

export function sticks() {
  const g = new THREE.Group();
  const m = mat(0xd9c39a, { rough: 0.6 });
  g.add(mesh(cyl(0.012, 0.018, 0.5, 8), m, { y: 0.16 }));
  return g;
}

/** A keyboard on an X stand, placed in front of the figure. */
export function keyboard({ color = 0x141414 } = {}) {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 512; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#e9e1d0'; x.fillRect(0, 0, 512, 64);
  const white = 512 / 36;
  x.fillStyle = '#222';
  for (let i = 0; i <= 36; i++) x.fillRect(i * white, 0, 1.5, 64);
  for (let i = 0; i < 36; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) x.fillRect(i * white + white * 0.65, 0, white * 0.7, 38);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  g.add(mesh(box(1.4, 0.09, 0.42, 0.03), mat(color, { rough: 0.35 })));
  const keys = mesh(new THREE.PlaneGeometry(1.25, 0.18), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }), { y: 0.047, z: 0.08, rx: -Math.PI / 2 });
  g.add(keys);
  g.add(mesh(box(0.3, 0.02, 0.06, 0.01), mat(0xb3121b, { emissive: 0xb3121b }), { x: -0.45, y: 0.05, z: -0.13 }));
  const leg = mat(0x2a2a2a, { rough: 0.3, metal: 0.8 });
  g.add(mesh(cyl(0.025, 0.025, 1.0, 8), leg, { x: 0.35, y: -0.45, rz: 0.55 }));
  g.add(mesh(cyl(0.025, 0.025, 1.0, 8), leg, { x: 0.35, y: -0.45, rz: -0.55 }));
  g.add(mesh(cyl(0.025, 0.025, 1.0, 8), leg, { x: -0.35, y: -0.45, rz: 0.55 }));
  g.add(mesh(cyl(0.025, 0.025, 1.0, 8), leg, { x: -0.35, y: -0.45, rz: -0.55 }));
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
