// Dizzy Reed, today: dark hair slicked straight back, gold aviators, a moustache and
// goatee going grey, a broad face and a solid build; a black tee under a black leather
// vest, tattooed forearms, a keyboard on a stand.
import { baseFigure, Hair, shades, keyboard, mesh, mat, cyl } from './kit.js';

export function createFigure() {
  const p = baseFigure({
    skin: 0xd59e80, shirt: 0x141414, vest: 0x0c0b0a, vestRough: 0.32, inner: 0x141414, openW: [0.09, 0.15],
    sleeves: 'short', pants: 0x111111, boots: 0x0c0c0c,
    build: { waist: 0.29, shoulder: 0.34, depth: 0.19, arm: 0.078, leg: 0.105 },
    head: { w: 0.92, h: 1.02, jaw: 0.12, chin: 0.2, chinOut: 0.04, cheek: 0.05, flat: 0.24 },
    face: {
      eyes: false, browColor: 0x2a221c, browY: 0.22, browThick: 0.026,
      noseLen: 0.36, noseW: 0.13, noseOut: 0.042, noseTip: 0.04, mouthW: 0.24, upperLip: 0.011, lowerLip: 0.017,
      moustache: 0x4a423c, goatee: 0x4a423c,
    },
    paint: { blush: 0.22, shade: 0.14, stubble: 0.18, stubbleColor: 0x4a423c },
  });
  const hair = new Hair(p, { color: 0x1c1714, tip: 0x3a332e, rough: 0.42, seed: 31 });
  hair.scalp({ off: 0.032, edge: 0.004, lineShift: -0.03, ridgeAxis: 'x', ridges: 60, ridge: 0.005, sides: 0.6 })
    .combed(18, { spread: 0.8, pStart: 0.9, pEnd: 2.3, off: 0.03, r: 0.026 });
  hair.build();
  p.headPivot.add(shades(p, { style: 'aviator', lens: 0x1a1410, frame: 0xc9a65a, fy: 0.04 }));
  // ink on the forearms
  const ink = mat(0x3a4048, { rough: 0.6 });
  for (const arm of [p.armL, p.armR]) arm.add(mesh(cyl(0.079, 0.07, 0.14, 14, true), ink, { y: -0.37 }));
  const keys = keyboard();
  keys.position.set(0, 0.92, 0.66);
  keys.rotation.x = 0.15;
  p.root.add(keys);
  p.armL.rotation.set(-1.0, 0, 0.25);
  p.armR.rotation.set(-1.0, 0, -0.25);
  return p.root;
}

/** Keyboard flourish: a run up the keys and a hand flung high. */
export function signatureMove(group, tl) {
  const p = group.userData.parts;
  tl.to(p.armR.rotation, { z: -0.7, duration: 0.5, ease: 'power1.inOut' })
    .to(p.body.rotation, { y: -0.25, duration: 0.5 }, '<')
    .to(p.armR.rotation, { x: -2.6, z: -0.5, duration: 0.25, ease: 'back.out(2)' })
    .to(p.headPivot.rotation, { x: -0.2, duration: 0.25 }, '<')
    .to(p.armR.rotation, { x: -1.0, z: -0.25, duration: 0.5, delay: 0.25 })
    .to(p.body.rotation, { y: 0, duration: 0.5 }, '<')
    .to(p.headPivot.rotation, { x: 0, duration: 0.5 }, '<');
  return tl;
}
