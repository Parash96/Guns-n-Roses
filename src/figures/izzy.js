// Izzy Stradlin: dark straight hair with a fringe, round shades, a scarf, a hollow-body.
import { baseFigure, longHair, shades, scarf, guitar, strapOn, SKIN } from './kit.js';

export function createFigure() {
  const p = baseFigure({ skin: SKIN.light, shirt: 0x2b2420, jacket: 0x1c1a17, pants: 0x101014, boots: 0x0c0c0c });
  p.headPivot.add(longHair(0x120d0a, { length: 0.6, width: 1.0, bangs: true }));
  p.headPivot.add(shades({ style: 'round', lens: 0x101010, frame: 0x222222 }));
  p.body.add(scarf(0x5b1418));
  strapOn(p, guitar({ kind: 'hollow', color: 0x2a1610, top: 0xb5833f, neck: 0x2a1a10 }), { tilt: 0.42 });
  return p.root;
}

/** Cool, unhurried: a slow head nod and a lazy guitar sway. */
export function signatureMove(group, tl) {
  const p = group.userData.parts;
  tl.to(p.headPivot.rotation, { x: 0.22, duration: 0.3, yoyo: true, repeat: 3, ease: 'sine.inOut' })
    .to(p.instrument.rotation, { z: 0.2, duration: 0.6, ease: 'sine.inOut' }, 0)
    .to(p.body.rotation, { y: 0.25, duration: 0.6, ease: 'sine.inOut' }, 0)
    .to(p.armR.rotation, { x: -0.95, duration: 0.15, yoyo: true, repeat: 3 }, 0.3)
    .to(p.instrument.rotation, { z: 0.42, duration: 0.7, ease: 'sine.inOut' }, 1.0)
    .to(p.body.rotation, { y: 0, duration: 0.7, ease: 'sine.inOut' }, 1.0);
  return tl;
}
