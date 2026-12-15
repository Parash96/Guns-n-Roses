// Richard Fortus, today: long black shaggy hair to the shoulders with curtain bangs, a
// long lean face, high cheekbones, light stubble, an easy smile; an open white shirt
// under a black waistcoat, a loose skinny tie, chains, a black double-cut guitar.
import { baseFigure, Hair, necklace, guitar, strapOn, mesh, box, mat } from './kit.js';

export function createFigure() {
  const p = baseFigure({
    skin: 0xcf9878, shirt: 0xd6d0c4, jacket: 0x0e0d0d, jacketRough: 0.55, inner: 0xcf9878, openW: [0.06, 0.15],
    sleeveColor: 0xd6d0c4, pants: 0x101010, boots: 0x0a0a0a,
    build: { waist: 0.2, shoulder: 0.29, depth: 0.14, arm: 0.064 },
    head: { w: 0.77, h: 1.12, jaw: 0.27, chin: 0.36, chinOut: 0.06, cheek: 0.1, flat: 0.2 },
    face: {
      eyeColor: 0x2a1c14, eyeW: 0.18, eyeH: 0.08, hood: 0.5, eyeTilt: 0.02, browColor: 0x120c0a, browY: 0.21, browThick: 0.022,
      noseLen: 0.4, noseW: 0.1, noseOut: 0.045, mouthW: 0.25, upperLip: 0.011, lowerLip: 0.016, smile: 0.3,
    },
    paint: { blush: 0.1, shade: 0.24, stubble: 0.25, stubbleColor: 0x2a1c14 },
  });
  const hair = new Hair(p, { color: 0x060505, tip: 0x15100e, rough: 0.5, seed: 17 });
  hair.scalp({ off: 0.055, top: 0.03 })
    .curtain({ a0: 0.95, p0: 0.3, off: 0.06, yEnd: -0.68, ragged: 0.14, flare: 0.1, fwd: 0.15, cols: 36, rows: 14 })
    .locks(44, { a0: 0.78, p0: [0.2, 0.9], off: [0.07, 0.1], yEnd: [-0.78, -0.45], r: [0.035, 0.055], flare: 0.12, fwd: 0.2 })
    .fringe(13, { spread: 0.8, p0: [0.15, 0.4], fyEnd: [-0.15, 0.1], off: 0.06, r: [0.035, 0.05], lift: 0.02, sweep: 0.3, part: true });
  hair.build();
  // the loose tie and two thin chains on the bare chest
  const tie = mat(0x0a0a0a, { rough: 0.5 });
  p.torso.add(mesh(box(0.035, 0.36, 0.01, 0.005), tie, { x: 0.04, y: 0.08, z: 0.155, rz: 0.06 }));
  p.torso.add(mesh(box(0.035, 0.32, 0.01, 0.005), tie, { x: -0.05, y: 0.1, z: 0.158, rz: -0.08 }));
  p.body.add(necklace(p, { drop: 0.14, width: 0.08, r: 0.005 }));
  p.body.add(necklace(p, { drop: 0.22, width: 0.1, r: 0.005, color: 0x9a8a6a }));
  strapOn(p, guitar({ kind: 'double', color: 0x121212, neck: 0x2a1a10, guard: 0xd8d0c0 }), { tilt: 0.5 });
  return p.root;
}

/** Power stance: feet apart, a big downstroke and a lean in. */
export function signatureMove(group, tl) {
  const p = group.userData.parts;
  tl.to(p.legL.rotation, { z: 0.25, duration: 0.25 })
    .to(p.legR.rotation, { z: -0.25, duration: 0.25 }, '<')
    .to(p.body.position, { y: -0.06, duration: 0.25 }, '<')
    .to(p.armR.rotation, { x: -1.6, z: -0.6, duration: 0.2, ease: 'power2.out' })
    .to(p.armR.rotation, { x: -0.5, z: -0.1, duration: 0.12, ease: 'power4.in' })
    .to(p.body.rotation, { x: 0.18, duration: 0.15 }, '<')
    .to(p.body.rotation, { x: 0, duration: 0.5, delay: 0.2 })
    .to([p.legL.rotation, p.legR.rotation], { z: 0, duration: 0.4 }, '<')
    .to(p.body.position, { y: 0, duration: 0.4 }, '<')
    .to(p.armR.rotation, { x: -0.7, z: -0.15, duration: 0.4 }, '<');
  return tl;
}
