// Richard Fortus: slicked-back dark hair, a sharp waistcoat, a white double-cut guitar.
import { baseFigure, slick, guitar, strapOn, SKIN, mesh, box, mat } from './kit.js';

export function createFigure() {
  const p = baseFigure({ skin: SKIN.light, shirt: 0x161616, pants: 0x121212, boots: 0x0a0a0a, sleeves: 0x161616 });
  p.headPivot.add(slick(0x1a120c));
  // waistcoat panels
  const vm = mat(0x2b2b30, { rough: 0.55 });
  p.torso.add(mesh(box(0.27, 0.6, 0.04, 0.03), vm, { x: 0.18, y: -0.02, z: 0.215 }));
  p.torso.add(mesh(box(0.27, 0.6, 0.04, 0.03), vm, { x: -0.18, y: -0.02, z: 0.215 }));
  strapOn(p, guitar({ kind: 'double', color: 0xe9e1d0, neck: 0x2a1a10 }), { tilt: 0.5 });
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
