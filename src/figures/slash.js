// Slash: top hat over a wall of black curls, aviators, leather, a cherry single-cut.
import { baseFigure, curls, topHat, shades, guitar, strapOn, SKIN, mesh, box, mat } from './kit.js';

export function createFigure() {
  const p = baseFigure({ skin: SKIN.tan, shirt: 0x14110f, bare: false, jacket: 0x0e0d0c, pants: 0x15151a, boots: 0x0a0a0a, eyes: false, mouth: true });
  p.headPivot.add(curls(0x0b0807, { seed: 11, count: 120, size: 0.15, drop: 0.75, front: 0.45, faceGap: 0.82 }));
  p.headPivot.add(shades({ style: 'aviator', lens: 0x050505, frame: 0xc8c1b2 }));
  const hat = topHat(0x0a0a0a, 0x5e3f24);
  hat.position.set(0, 0.36, -0.02);
  hat.rotation.set(-0.12, 0, 0.06);
  p.headPivot.add(hat);
  p.torso.add(mesh(box(0.28, 0.3, 0.02, 0.01), mat(0x2a2522), { y: 0.06, z: 0.225 }));
  strapOn(p, guitar({ kind: 'single', color: 0x5a0d0a, top: 0x9c2a14, neck: 0x3a2416 }), { tilt: 0.55 });
  return p.root;
}

/** Guitar lift: neck swings up to the sky, he leans back, then settles. */
export function signatureMove(group, tl) {
  const p = group.userData.parts;
  tl.to(p.instrument.rotation, { z: 1.25, duration: 0.45, ease: 'power3.out' })
    .to(p.body.rotation, { x: -0.22, duration: 0.45, ease: 'power3.out' }, '<')
    .to(p.headPivot.rotation, { x: -0.25, duration: 0.45 }, '<')
    .to(p.armL.rotation, { x: -2.1, duration: 0.45 }, '<')
    .to(p.armR.rotation, { x: -0.9, z: -0.4, duration: 0.08, yoyo: true, repeat: 5 }, '>-0.1')
    .to(p.instrument.rotation, { z: 0.55, duration: 0.7, ease: 'power2.inOut' })
    .to(p.body.rotation, { x: 0, duration: 0.7 }, '<')
    .to(p.headPivot.rotation, { x: 0, duration: 0.7 }, '<')
    .to(p.armL.rotation, { x: -1.1, duration: 0.7 }, '<')
    .to(p.armR.rotation, { x: -0.7, z: -0.15, duration: 0.3 }, '<');
  return tl;
}
