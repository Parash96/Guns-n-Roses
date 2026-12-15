// Duff McKagan, 1987: bleached-blond hair teased up into spikes on top and falling long
// at the sides and back, darker roots; a long face with a square jaw and blue eyes; an
// open denim jacket over a black tee, a chain necklace, a wallet chain, a cream bass.
import { baseFigure, Hair, chain, necklace, guitar, strapOn } from './kit.js';

export function createFigure() {
  const p = baseFigure({
    skin: 0xdfa888, shirt: 0x141414, jacket: 0x4a6684, jacketRough: 0.85, inner: 0x141414, openW: [0.08, 0.15],
    pants: 0x111116, boots: 0x0a0a0a,
    build: { waist: 0.23, shoulder: 0.32, depth: 0.15 },
    head: { w: 0.82, h: 1.1, jaw: 0.14, chin: 0.14, chinOut: 0.05, cheek: 0.06, flat: 0.22 },
    face: {
      eyeColor: 0x4a6a80, eyeW: 0.19, eyeH: 0.085, hood: 0.35, eyeTilt: 0.0, browColor: 0x6a4c26, browY: 0.21, browArch: 0.015, browThick: 0.024,
      noseLen: 0.38, noseW: 0.11, noseOut: 0.04, mouthW: 0.23, upperLip: 0.012, lowerLip: 0.019, smile: -0.04,
    },
    paint: { blush: 0.15, shade: 0.18 },
  });
  const hair = new Hair(p, { color: 0x7a5a2a, tip: 0xd2b46a, rough: 0.6, seed: 21 });
  hair.scalp({ off: 0.09, top: 0.13, back: 0.05 })
    .locks(40, { a0: 0.72, p0: [0.02, 0.45], off: [0.15, 0.24], yEnd: [-0.55, -0.15], r: [0.05, 0.07], flat: 0.4, flare: 0.2, fwd: 0.15, seg: 12 })
    .spikes(12, { len: [0.12, 0.2], r: [0.05, 0.065], pMax: 0.7, up: 0.55, back: 0.1, droop: 0.5, flat: 0.4, avoidFront: 0.9, off: 0.1 })
    .fringe(9, { spread: 0.62, p0: [0.3, 0.5], fyEnd: [0.36, 0.48], off: 0.09, r: [0.05, 0.065], lift: 0.08, sweep: 0.3, part: true })
    .curtain({ a0: 1.0, p0: 0.45, off: 0.07, yEnd: -0.85, ragged: 0.16, flare: 0.12, fwd: 0.2, cols: 36, rows: 14 })
    .locks(46, { a0: 0.85, p0: [0.4, 1.0], off: [0.08, 0.12], yEnd: [-0.95, -0.6], r: [0.035, 0.055], flare: 0.16, fwd: 0.25, wave: 0.012 });
  hair.build();
  p.body.add(necklace(p, { drop: 0.26, width: 0.11, r: 0.008 }));
  p.torso.add(chain());
  strapOn(p, guitar({ kind: 'bass', color: 0xd8d0c0, neck: 0x3a2a1a, guard: 0x1a1a1a, scale: 0.95 }), { tilt: 0.38 });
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
