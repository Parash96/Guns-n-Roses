// Isaac Carpenter, today: short dark-brown hair pushed up into a quiff, a lean tanned
// face with a wide grin, close-shaved with a little stubble; a black tank top, a navy
// bandana knotted round the neck, gold chains, drumsticks.
import { baseFigure, Hair, scarf, necklace, sticks } from './kit.js';
import * as THREE from 'three';

export function createFigure() {
  const p = baseFigure({
    skin: 0xcf9472, shirt: 0x121212, sleeves: 'none', pants: 0x18181d, boots: 0x0c0c0c,
    build: { waist: 0.21, shoulder: 0.32, depth: 0.15, arm: 0.07 },
    head: { w: 0.84, h: 1.05, jaw: 0.22, chin: 0.3, chinOut: 0.05, cheek: 0.08, flat: 0.22 },
    face: {
      eyeColor: 0x2e1e14, eyeW: 0.18, eyeH: 0.07, hood: 0.55, eyeTilt: -0.04, browColor: 0x1c130e, browY: 0.22, browThick: 0.024, browArch: 0.03,
      noseLen: 0.36, noseW: 0.11, noseOut: 0.04, mouthW: 0.3, upperLip: 0.01, lowerLip: 0.014, smile: 0.7, teeth: true,
    },
    paint: { blush: 0.16, shade: 0.18, stubble: 0.16, stubbleColor: 0x2a1c14 },
  });
  const hair = new Hair(p, { color: 0x1e1510, tip: 0x3a2a1e, rough: 0.55, seed: 51 });
  const H = p.H;
  hair.scalp({ off: 0.05, top: 0.1, sides: 0.35, ridgeAxis: 'x', ridges: 50 });
  // the quiff: short locks rising from the front hairline, swept up and back
  for (let i = 0; i < 40; i++) {
    const a = (hair.r() - 0.5) * 1.7, pS = 0.55 + hair.r() * 0.4;
    const base = H.at(a, pS, 0.03), up = H.at(a * 0.9 + 0.1, pS - 0.28, 0.085 + hair.r() * 0.03), end = H.at(a * 0.7 + 0.35, Math.max(0.15, pS - 0.8), 0.055);
    hair.lock(new THREE.CatmullRomCurve3([base, up, end]).getSpacedPoints(8), { r: 0.04 + hair.r() * 0.015, flat: 0.55, seg: 8, rootT: 0, tipT: 0.8 });
  }
  hair.build();
  p.body.add(scarf(0x1c2a5a, { y: 1.33 }));
  p.body.add(necklace(p, { color: 0xc9a050, drop: 0.2, width: 0.1, r: 0.006 }));
  p.body.add(necklace(p, { color: 0xc9a050, drop: 0.28, width: 0.11, r: 0.005 }));
  p.handL.add(sticks());
  p.handR.add(sticks());
  p.armL.rotation.set(-0.9, 0, 0.3);
  p.armR.rotation.set(-0.9, 0, -0.3);
  return p.root;
}

/** Rimshot: both sticks crash down together, a crouch, then a stick pointed at you. */
export function signatureMove(group, tl) {
  const p = group.userData.parts;
  tl.to([p.armL.rotation, p.armR.rotation], { x: -2.4, duration: 0.25, ease: 'power2.out' })
    .to([p.armL.rotation, p.armR.rotation], { x: -0.6, duration: 0.12, ease: 'power4.in' })
    .to(p.body.position, { y: -0.08, duration: 0.12 }, '<')
    .to(p.body.position, { y: 0, duration: 0.3, ease: 'back.out(2)' })
    .to(p.armR.rotation, { x: -1.55, z: -0.05, duration: 0.3, ease: 'back.out(2)' }, '<')
    .to(p.armR.rotation, { x: -0.9, z: -0.3, duration: 0.4, delay: 0.4 })
    .to(p.armL.rotation, { x: -0.9, duration: 0.4 }, '<');
  return tl;
}
