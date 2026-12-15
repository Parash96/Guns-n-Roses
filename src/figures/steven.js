// Steven Adler: a cloud of blond curls, a big grin, a sleeveless top, drumsticks.
import { baseFigure, curls, sticks, SKIN, mesh, box, mat, HEAD_R } from './kit.js';

export function createFigure() {
  const p = baseFigure({ skin: SKIN.fair, shirt: 0xb3121b, bare: false, sleeves: SKIN.fair, pants: 0x1d2a44, boots: 0xe9e1d0, brows: 0xb08a4a, mouth: false });
  p.headPivot.add(curls(0xe2c27a, { seed: 5, count: 95, size: 0.14, drop: 0.45, front: 0.3, faceGap: 0.75 }));
  // the grin
  p.headPivot.add(mesh(box(0.2, 0.06, 0.03, 0.025), mat(0xf4efe4), { y: -0.17, z: HEAD_R * 0.9 }));
  p.handL.add(sticks());
  p.handR.add(sticks());
  p.armL.rotation.set(-0.9, 0, 0.3);
  p.armR.rotation.set(-0.9, 0, -0.3);
  return p.root;
}

/** Stick twirl, then a quick air fill. */
export function signatureMove(group, tl) {
  const p = group.userData.parts;
  const stickR = p.handR.children.at(-1);
  tl.to(stickR.rotation, { z: -Math.PI * 4, duration: 0.6, ease: 'power1.inOut' })
    .to(p.armR.rotation, { x: -2.2, duration: 0.3, ease: 'power2.out' }, 0)
    .to(p.armR.rotation, { x: -0.9, duration: 0.3, ease: 'power2.in' }, 0.3)
    .set(stickR.rotation, { z: 0 })
    .to(p.armL.rotation, { x: -1.3, duration: 0.08, yoyo: true, repeat: 5 })
    .to(p.armR.rotation, { x: -1.3, duration: 0.08, yoyo: true, repeat: 5 }, '<0.04')
    .to(p.headPivot.rotation, { x: 0.15, duration: 0.12, yoyo: true, repeat: 3 }, '<');
  return tl;
}
