// Slash, 1987: a top hat over a wall of black ringlets that hide much of the face,
// aviators, a long face with a strong nose and full lips, light-brown skin, almost no
// facial hair; a denim vest with pin badges over a black leather jacket, a white tee,
// a chain, a sunburst single-cut.
import { baseFigure, Hair, topHat, shades, guitar, strapOn, badges, necklace } from './kit.js';

export function createFigure() {
  const p = baseFigure({
    skin: 0xa86a48, shirt: 0xd2ccc0, jacket: 0x3d5878, jacketRough: 0.85, inner: 0xd2ccc0, openW: [0.07, 0.15],
    sleeveColor: 0x0e0d0c, sleeveRough: 0.3, pants: 0x15151a, boots: 0x0a0a0a,
    build: { waist: 0.22, shoulder: 0.3, depth: 0.15 },
    head: { w: 0.77, h: 1.14, jaw: 0.24, chin: 0.3, chinOut: 0.06, cheek: 0.08, flat: 0.2 },
    face: {
      eyes: false, browColor: 0x120c0a, browY: 0.22, browThick: 0.026,
      noseLen: 0.42, noseW: 0.13, noseOut: 0.05, noseHook: 0.008, noseTip: 0.034,
      mouthW: 0.25, upperLip: 0.017, lowerLip: 0.024, smile: -0.06,
    },
    paint: { blush: 0.08, shade: 0.2, stubble: 0.12, stubbleColor: 0x2a1a12 },
  });
  // a big mass of ringlets: blobs for volume, spiral locks for texture, curls over the eyes
  const hair = new Hair(p, { color: 0x080605, tip: 0x1c1410, rough: 0.7, seed: 11 });
  hair.scalp({ line: 'low', off: 0.07, top: 0.05 })
    .blobs(80, { off: [0.06, 0.16], size: [0.055, 0.085], pMax: 2.3, avoidFace: 0.55, yMin: -0.5 })
    .locks(100, { a0: 0.42, p0: [0.25, 1.1], off: [0.08, 0.16], yEnd: [-0.95, -0.55], r: [0.036, 0.05], flat: 0.8, flare: 0.16, fwd: 0.35, curl: 1, curlR: 0.045, curlTurns: 5, seg: 16, radial: 4 })
    .locks(10, { a0: 0.18, p0: [0.45, 0.7], off: [0.06, 0.09], yEnd: [-0.2, 0.0], r: [0.034, 0.044], flat: 0.8, flare: 0.04, curl: 1, curlR: 0.035, curlTurns: 3, seg: 16, radial: 4 });
  hair.build();
  p.headPivot.add(shades(p, { style: 'aviator', lens: 0x060606, frame: 0xc8c1b2, fy: 0.05, scale: 1.2 }));
  const hat = topHat(0x0a0a0a, 0x5e3f24);
  hat.position.set(0, 0.32, -0.02);
  hat.rotation.set(-0.1, 0, 0.06);
  p.headPivot.add(hat);
  // pins on the denim vest, a chain on the tee
  badges(p.torso, [[0.2, 0.14, 0.19, 0x2a7a3a], [0.16, 0.02, 0.2, 0xd8d0c0], [-0.2, 0.12, 0.19, 0xb3121b], [-0.18, 0.0, 0.2, 0xe0c040, 0.025], [0.21, -0.1, 0.19, 0x1a1a1a]]);
  p.body.add(necklace(p, { drop: 0.26, width: 0.1 }));
  strapOn(p, guitar({ kind: 'single', color: 0x2a1208, top: 0xc98a2e, burst: 0x5a1c08, neck: 0x3a2416 }), { tilt: 0.55 });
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
