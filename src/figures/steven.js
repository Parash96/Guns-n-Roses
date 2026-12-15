// Steven Adler, 1987: a big teased cloud of ash-blond curls with feathered bangs, a
// rounder face, blue eyes, a soft smile; a black leather jacket with a yellow smiley
// badge, tight jeans, drumsticks.
import { baseFigure, Hair, sticks, badges, mesh, mat, sphere } from './kit.js';

export function createFigure() {
  const p = baseFigure({
    skin: 0xdfa585, shirt: 0x121212, jacket: 0x0e0d0c, inner: 0x161414, openW: [0.06, 0.14], pants: 0x2e3a52, boots: 0x0c0c0c,
    build: { waist: 0.23, shoulder: 0.31, depth: 0.15 },
    head: { w: 0.9, h: 1.02, jaw: 0.2, chin: 0.26, chinOut: 0.05, cheek: 0.09, flat: 0.24 },
    face: {
      eyeColor: 0x4a6684, eyeW: 0.19, eyeH: 0.088, hood: 0.4, eyeTilt: -0.06, browColor: 0x6a5230, browY: 0.2, browThick: 0.022,
      noseLen: 0.36, noseW: 0.12, noseOut: 0.038, noseTip: 0.036, mouthW: 0.24, upperLip: 0.014, lowerLip: 0.021, smile: 0.25,
    },
    paint: { blush: 0.2, shade: 0.14 },
  });
  const hair = new Hair(p, { color: 0x5a4228, tip: 0xbca070, rough: 0.7, seed: 5 });
  hair.scalp({ off: 0.09, top: 0.12, back: 0.05 })
    .locks(50, { a0: 0.7, p0: [0.02, 0.5], off: [0.17, 0.26], yEnd: [-0.45, -0.1], r: [0.055, 0.075], flat: 0.4, flare: 0.1, fwd: 0.1, curl: 0.6, curlR: 0.03, curlTurns: 2, seg: 14 })
    .locks(60, { a0: 0.72, p0: [0.1, 0.9], off: [0.1, 0.17], yEnd: [-0.62, -0.35], r: [0.05, 0.07], flat: 0.4, flare: 0.1, fwd: 0.2, curl: 0.6, curlR: 0.03, curlTurns: 2.5, seg: 16 })
    .fringe(11, { spread: 0.72, p0: [0.25, 0.45], fyEnd: [0.18, 0.34], off: 0.08, r: [0.045, 0.06], lift: 0.05, sweep: 0.25, part: true });
  hair.build();
  badges(p.torso, [[0.15, 0.1, 0.19, 0xe6c21a, 0.038]]);
  for (const x of [0.138, 0.162]) p.torso.add(mesh(sphere(0.005, 6, 4), mat(0x111111), { x, y: 0.108, z: 0.197 }));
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
