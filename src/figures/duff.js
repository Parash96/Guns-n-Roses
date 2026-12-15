// Duff McKagan: spiky bleached hair, leather and chains, a long-neck bass.
import { baseFigure, spikes, chain, guitar, strapOn, SKIN } from './kit.js';

export function createFigure() {
  const p = baseFigure({ skin: SKIN.fair, shirt: 0x161616, jacket: 0x0b0b0b, pants: 0x0e0e12, boots: 0x0a0a0a, brows: 0xa08a5a });
  p.headPivot.add(spikes(0xe6d9a8, { seed: 21, count: 26, len: 0.28 }));
  p.torso.add(chain());
  strapOn(p, guitar({ kind: 'bass', color: 0xe9e1d0, neck: 0x3a2a1a, scale: 0.95 }), { tilt: 0.38 });
  return p.root;
}

/** Bass punch: crouch, jump, headstock thrust skyward on the landing. */
export function signatureMove(group, tl) {
  const p = group.userData.parts;
  tl.to(p.body.position, { y: -0.12, duration: 0.18, ease: 'power2.in' })
    .to(p.body.position, { y: 0.35, duration: 0.25, ease: 'power2.out' })
    .to(p.instrument.rotation, { z: 1.0, duration: 0.25 }, '<')
    .to(p.legL.rotation, { x: -0.5, duration: 0.25 }, '<')
    .to(p.body.position, { y: 0, duration: 0.22, ease: 'power2.in' })
    .to(p.legL.rotation, { x: 0, duration: 0.22 }, '<')
    .to(p.headPivot.rotation, { x: 0.25, duration: 0.1, yoyo: true, repeat: 3 })
    .to(p.instrument.rotation, { z: 0.38, duration: 0.5, ease: 'power2.inOut' });
  return tl;
}
