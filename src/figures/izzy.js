// Izzy Stradlin, 1987: shaggy black hair with a choppy fringe down to the eyes, a long
// narrow pale face, heavy-lidded dark eyes, a long straight nose with a ring, a half
// smirk; black leather jacket over an open white shirt, beads, a scarf, a hollow-body.
import { baseFigure, Hair, scarf, necklace, guitar, strapOn, mesh, mat } from './kit.js';
import * as THREE from 'three';

export function createFigure() {
  const p = baseFigure({
    skin: 0xdcaa8e, shirt: 0xd4cec2, jacket: 0x0f0d0c, inner: 0xd4cec2, openW: [0.07, 0.15], pants: 0x2a3446, boots: 0x0c0c0c,
    build: { waist: 0.21, shoulder: 0.29, depth: 0.14 },
    head: { w: 0.77, h: 1.12, jaw: 0.27, chin: 0.3, chinOut: 0.06, cheek: 0.06, flat: 0.2 },
    face: {
      eyeColor: 0x2a1c14, eyeW: 0.18, eyeH: 0.08, hood: 0.6, eyeTilt: -0.02, browColor: 0x0e0a08, browY: 0.19, browThick: 0.024,
      noseLen: 0.42, noseW: 0.1, noseOut: 0.045, mouthW: 0.22, upperLip: 0.011, lowerLip: 0.016, smirk: 0.55,
    },
    paint: { blush: 0.12, shade: 0.2, stubble: 0.1 },
  });
  const hair = new Hair(p, { color: 0x060504, tip: 0x15100d, rough: 0.5, seed: 8 });
  hair.scalp({ off: 0.055, top: 0.05 })
    .curtain({ a0: 1.05, p0: 0.3, off: 0.06, yEnd: -0.5, ragged: 0.12, flare: 0.1, cols: 36, rows: 12 })
    .locks(44, { a0: 0.8, p0: [0.15, 0.8], off: [0.07, 0.11], yEnd: [-0.62, -0.32], r: [0.035, 0.06], flare: 0.14, fwd: 0.15 })
    .fringe(15, { spread: 0.75, p0: [0.15, 0.45], fyEnd: [-0.04, 0.12], off: 0.06, r: [0.035, 0.055], lift: 0.025 });
  hair.build();
  // nose ring on his right nostril
  const { p: np, n } = p.H.surf(-0.11, -0.3);
  const ring = mesh(new THREE.TorusGeometry(0.018, 0.0045, 5, 14), mat(0xd8d0c0, { rough: 0.2, metal: 1 }), { x: np.x - 0.012, y: np.y - 0.004, z: np.z + 0.035 });
  ring.rotation.set(0.2, 1.2, 0);
  p.headPivot.add(ring);
  p.body.add(necklace(p, { color: 0x5a3a22, drop: 0.2, width: 0.09, r: 0.006, metal: false, beads: true }));
  p.body.add(scarf(0x4a1418, { y: 1.33 }));
  strapOn(p, guitar({ kind: 'hollow', color: 0x2a1610, top: 0xc08a40, burst: 0x4a2410, neck: 0x2a1a10 }), { tilt: 0.42 });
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
