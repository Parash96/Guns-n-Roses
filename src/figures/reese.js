// Melissa Reese: long hair streaked red, headphones, a synth on a stand.
import { baseFigure, longHair, keyboard, SKIN, mesh, mat, box, HEAD_R } from './kit.js';
import * as THREE from 'three';

export function createFigure() {
  const p = baseFigure({ skin: SKIN.olive, shirt: 0x121212, jacket: 0x1d1d22, pants: 0x0c0c10, boots: 0x0a0a0a, brows: 0x1a1210 });
  p.headPivot.add(longHair(0x18110e, { length: 0.95, width: 1.12, part: true }));
  // red streak
  p.headPivot.add(mesh(box(0.1, 0.8, 0.04, 0.02), mat(0xb3121b, { rough: 0.6 }), { x: 0.36, y: -0.2, z: 0.18, rz: 0.08, ry: 0.6 }));
  // headphones round the neck
  const hp = mat(0x1a1a1a, { rough: 0.3 });
  p.body.add(mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 28, Math.PI), hp, { y: 1.3, z: 0.02, rx: Math.PI / 2 + 0.3, rz: Math.PI }));
  p.body.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 18), hp, { x: 0.22, y: 1.28, z: 0.06, rz: Math.PI / 2 }));
  p.body.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 18), hp, { x: -0.22, y: 1.28, z: 0.06, rz: Math.PI / 2 }));
  p.headPivot.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), mat(0xd0c9bb, { metal: 1, rough: 0.2 }), { x: HEAD_R * 0.98, y: -0.1 }));
  const keys = keyboard({ color: 0x1b1b1b });
  keys.position.set(0, 0.92, 0.62);
  keys.rotation.x = 0.15;
  p.root.add(keys);
  p.armL.rotation.set(-1.0, 0, 0.25);
  p.armR.rotation.set(-1.0, 0, -0.25);
  return p.root;
}

/** Both hands up off the synth, head nodding to the beat. */
export function signatureMove(group, tl) {
  const p = group.userData.parts;
  tl.to([p.armL.rotation, p.armR.rotation], { x: -2.7, duration: 0.35, ease: 'power2.out' })
    .to(p.armL.rotation, { z: 0.5, duration: 0.35 }, '<')
    .to(p.armR.rotation, { z: -0.5, duration: 0.35 }, '<')
    .to(p.headPivot.rotation, { x: 0.2, duration: 0.14, yoyo: true, repeat: 5 })
    .to([p.armL.rotation, p.armR.rotation], { x: -1.0, duration: 0.45, ease: 'power2.inOut' })
    .to(p.armL.rotation, { z: 0.25, duration: 0.45 }, '<')
    .to(p.armR.rotation, { z: -0.25, duration: 0.45 }, '<');
  return tl;
}
