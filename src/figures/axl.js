// Axl Rose: long red hair, a red bandana, white tee under black leather, a hand mic.
import { baseFigure, longHair, bandana, handMic, SKIN, mesh, box, mat } from './kit.js';

export function createFigure() {
  const p = baseFigure({ skin: SKIN.fair, shirt: 0xe9e1d0, jacket: 0x0c0b0a, pants: 0x2a2a30, boots: 0x14100c, brows: 0x8a3a1c });
  p.headPivot.add(longHair(0xa8431c, { length: 0.85, width: 1.08 }));
  p.headPivot.add(bandana(0xb3121b));
  // studded belt detail
  for (let i = -3; i <= 3; i++) p.torso.add(mesh(box(0.035, 0.035, 0.02, 0.01), mat(0xd0c9bb, { rough: 0.2, metal: 1 }), { x: i * 0.09, y: -0.3, z: 0.24 }));
  const mic = handMic();
  mic.rotation.x = -0.4;
  p.handR.add(mic);
  p.armR.rotation.set(-1.25, 0, -0.25); // mic up to the mouth
  p.armL.rotation.set(-0.2, 0, 0.45);
  p.mic = mic;
  return p.root;
}

/** Mic swing: a wide arc out to the side, a sway of the hips, back to the mouth. */
export function signatureMove(group, tl) {
  const p = group.userData.parts;
  tl.to(p.armR.rotation, { x: -0.4, z: -1.5, duration: 0.4, ease: 'power2.out' })
    .to(p.body.rotation, { y: -0.35, duration: 0.4 }, '<')
    .to(p.armR.rotation, { x: -2.4, z: -0.6, duration: 0.35, ease: 'power2.inOut' })
    .to(p.body.rotation, { y: 0.3, duration: 0.35 }, '<')
    .to(p.armL.rotation, { z: 1.3, duration: 0.35 }, '<')
    .to(p.body.position, { x: 0.08, duration: 0.18, yoyo: true, repeat: 3, ease: 'sine.inOut' })
    .to(p.armR.rotation, { x: -1.25, z: -0.25, duration: 0.5, ease: 'back.out(1.6)' })
    .to(p.armL.rotation, { z: 0.45, duration: 0.5 }, '<')
    .to(p.body.rotation, { y: 0, duration: 0.5 }, '<');
  return tl;
}
