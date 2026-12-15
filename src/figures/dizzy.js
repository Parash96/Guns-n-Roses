// Dizzy Reed: a fedora, long dark hair, shades, a keyboard on a stand.
import { baseFigure, longHair, fedora, shades, keyboard, SKIN } from './kit.js';

export function createFigure() {
  const p = baseFigure({ skin: SKIN.light, shirt: 0x1d1a20, jacket: 0x2a1e1a, pants: 0x101010, boots: 0x0c0c0c });
  p.headPivot.add(longHair(0x15100c, { length: 0.75, width: 1.06 }));
  p.headPivot.add(shades({ style: 'wrap' }));
  const hat = fedora(0x16120f, 0xb3121b);
  hat.position.y = 0.33;
  hat.rotation.z = -0.08;
  p.headPivot.add(hat);
  const keys = keyboard();
  keys.position.set(0, 0.92, 0.62);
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
