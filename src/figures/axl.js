// Axl Rose, 1987: long straight auburn hair, a navy star-print bandana low over the
// forehead, narrow face, pointed chin, pale skin,
// black leather biker jacket over a dark tee, a hand mic.
import { baseFigure, Hair, bandana, handMic, mesh, box, mat, cyl, badges } from './kit.js';

export function createFigure() {
  const p = baseFigure({
    skin: 0xe2ad8e, shirt: 0x2c3138, jacket: 0x0e0d0c, pants: 0x1c2230, boots: 0x14100c,
    openW: [0.06, 0.14],
    build: { waist: 0.22, shoulder: 0.3, depth: 0.15 },
    head: { w: 0.8, h: 1.08, jaw: 0.3, chin: 0.42, chinOut: 0.07, cheek: 0.07, flat: 0.22 },
    face: {
      eyeColor: 0x557c74, eyeW: 0.18, eyeH: 0.088, hood: 0.4, eyeTilt: 0.02, browColor: 0x5a2814, browY: 0.2, browArch: 0.02, browThick: 0.022,
      noseLen: 0.36, noseW: 0.1, noseOut: 0.04, mouthW: 0.22, upperLip: 0.012, lowerLip: 0.018, smile: -0.12,
    },
    paint: { blush: 0.16, shade: 0.18 },
  });
  // long straight hair from under the bandana, framing the face and over the shoulders
  const hair = new Hair(p, { color: 0x2a0d05, tip: 0x5c2410, rough: 0.5, seed: 4 });
  hair.scalp({ off: 0.04 })
    .curtain({ a0: 0.92, p0: 0.5, off: 0.05, yEnd: -0.95, ragged: 0.1, flare: 0.05, fwd: 0.25, cols: 40, rows: 16 })
    .locks(46, { a0: 0.88, p0: [0.55, 0.9], off: [0.06, 0.085], yEnd: [-1.02, -0.8], r: [0.03, 0.05], flare: 0.07, fwd: 0.25 })
    .locks(10, { a0: 0.8, p0: [0.85, 1.0], off: [0.03, 0.05], yEnd: [-0.95, -0.75], r: [0.03, 0.045], flare: 0.04, fwd: 0.35 });
  hair.build();
  p.headPivot.add(bandana(p, { color: 0x0b1240, pattern: 0xc8c4bc, front: 0.33 }));
  // studded belt, wristband, a button badge on the lapel
  for (let i = -3; i <= 3; i++) p.torso.add(mesh(box(0.03, 0.03, 0.02, 0.01), mat(0xd0c9bb, { rough: 0.2, metal: 1 }), { x: i * 0.065, y: -0.29, z: 0.19 }));
  badges(p.torso, [[0.13, 0.12, 0.2, 0xe9e4da, 0.04]]);
  p.handL.add(mesh(cyl(0.075, 0.075, 0.06, 14), mat(0x111111, { rough: 0.3 }), { y: 0.08 }));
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
