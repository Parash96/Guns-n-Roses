// Melissa Reese, today: silver-lilac hair pulled into a high ponytail with side-swept
// bangs, a heart-shaped face, almond eyes with liner, rose lips; a sleeveless lilac
// mesh top, a synth on a stand.
import { baseFigure, Hair, keyboard, mesh, mat } from './kit.js';
import * as THREE from 'three';

// pulled back from the face: no sideburns, the line runs above the ears to the nape
const PULLED_BACK = [[0, 0.56], [0.6, 0.5], [1.0, 0.34], [1.35, 0.2], [1.6, 0.24], [1.9, 0.02], [2.4, -0.45], [Math.PI, -0.56]];

export function createFigure() {
  const p = baseFigure({
    skin: 0xe0ac8e, shirt: 0x9a6a9a, sleeves: 'none', pants: 0x6a4a6e, boots: 0x0a0a0a,
    build: { waist: 0.19, shoulder: 0.26, depth: 0.14, arm: 0.058, leg: 0.085 },
    head: { w: 0.82, h: 1.02, jaw: 0.3, chin: 0.4, chinOut: 0.04, cheek: 0.07, flat: 0.28 },
    face: {
      eyeColor: 0x2a1a12, eyeW: 0.2, eyeH: 0.078, hood: 0.5, eyeTilt: 0.16, crease: 0, lash: 1.5, browColor: 0x3a3036, browY: 0.22, browThick: 0.016, browArch: 0.05,
      noseLen: 0.3, noseW: 0.1, noseOut: 0.026, noseTip: 0.026, mouthW: 0.2, upperLip: 0.013, lowerLip: 0.02, lipColor: 0xb4566a, smile: 0.1,
    },
    paint: { blush: 0.24, shade: 0.12 },
  });
  const hair = new Hair(p, { color: 0x6c6a84, tip: 0xbcbcd4, rough: 0.4, seed: 41 });
  const H = p.H;
  const G = H.at(Math.PI, 0.55, 0.1); // where the ponytail is tied
  hair.scalp({ off: 0.035, ridgeAxis: 'x', ridges: 56, sides: 0.7, line: PULLED_BACK })
    .combed(18, { spread: 0.8, pStart: 0.9, pEnd: 1.6, off: 0.04, r: 0.03, to: G });
  // the tail: up and back from the tie, then down the back
  for (let i = 0; i < 26; i++) {
    const j = (k) => (hair.r() - 0.5) * k;
    const pts = [
      G.clone().add(new THREE.Vector3(j(0.06), j(0.04), 0)),
      G.clone().add(new THREE.Vector3(j(0.12), 0.07 + j(0.04), -0.09)),
      G.clone().add(new THREE.Vector3(j(0.18), -0.06, -0.2 + j(0.04))),
      new THREE.Vector3(j(0.22), -0.32, -0.36 + j(0.06)),
      new THREE.Vector3(j(0.26), -0.78 + j(0.14), -0.3 + j(0.06)),
    ];
    hair.lock(new THREE.CatmullRomCurve3(pts).getSpacedPoints(14), { r: 0.05 + hair.r() * 0.025, flat: 0.45, seg: 14, rootT: 0.3 });
  }
  // side-swept bangs and two face-framing strands
  hair.fringe(8, { spread: 0.4, center: 0.25, p0: [0.25, 0.45], fyEnd: [0.05, 0.2], off: 0.05, r: [0.04, 0.055], sweep: -0.35, lift: 0.03 });
  for (const s of [1, -1]) hair.lock(hair.path(s * 1.15, { p0: 0.7, off: 0.04, yEnd: -0.42, flare: 0.02, n: 12 }), { r: 0.03, seg: 12 });
  hair.build();
  p.headPivot.add(mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 16), mat(0x111111, { rough: 0.4 }), { x: G.x, y: G.y, z: G.z, rx: 0.9 }));
  // earrings
  for (const s of [1, -1]) {
    const e = H.at(s * Math.PI / 2, Math.PI / 2 + 0.2, 0.01);
    p.headPivot.add(mesh(new THREE.SphereGeometry(0.014, 8, 6), mat(0xd8d0c0, { metal: 1, rough: 0.2 }), { x: e.x, y: e.y, z: e.z }));
  }
  const keys = keyboard({ color: 0x1b1b1b });
  keys.position.set(0, 0.92, 0.62);
  keys.rotation.x = 0.15;
  p.root.add(keys);
  p.armL.rotation.set(-1.0, 0, 0.25);
  p.armR.rotation.set(-1.0, 0, -0.25);
  return p.root;
}

/** Both hands up off the synth, head nodding to the beat. */
export function signatureMove(group, tl) {
  const p = group.userData.parts;
  tl.to([p.armL.rotation, p.armR.rotation], { x: -2.7, duration: 0.35, ease: 'power2.out' })
    .to(p.armL.rotation, { z: 0.5, duration: 0.35 }, '<')
    .to(p.armR.rotation, { z: -0.5, duration: 0.35 }, '<')
    .to(p.headPivot.rotation, { x: 0.2, duration: 0.14, yoyo: true, repeat: 5 })
    .to([p.armL.rotation, p.armR.rotation], { x: -1.0, duration: 0.45, ease: 'power2.inOut' })
    .to(p.armL.rotation, { z: 0.25, duration: 0.45 }, '<')
    .to(p.armR.rotation, { z: -0.25, duration: 0.45 }, '<');
  return tl;
}
