// Isaac Carpenter: short dark hair, a beard, a black tee, drumsticks.
import { baseFigure, hairCap, beard, sticks, SKIN } from './kit.js';

export function createFigure() {
  const p = baseFigure({ skin: SKIN.light, shirt: 0x141414, sleeves: SKIN.light, pants: 0x1a1a1f, boots: 0x0c0c0c, brows: 0x241812, mouth: false });
  p.headPivot.add(hairCap(0x1f1610, { r: 0.46, coverFront: 0.34 }));
  p.headPivot.add(beard(0x241812));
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
