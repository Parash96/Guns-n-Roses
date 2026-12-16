// Fewer draw calls for the code-built figures: meshes that share a parent and a material
// are merged into one mesh in that parent's space. Animated parts (anything listed in
// group.userData.parts), meshes with children and skinned/morphed meshes are left alone,
// so every move still works. The ring's nine figures go from ~495 meshes to ~240.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function mergeStatic(root) {
  const keep = new Set(Object.values(root.userData.parts || {}).filter((o) => o && o.isObject3D));
  const groups = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.morphTargetInfluences || keep.has(o) || o.children.length || Array.isArray(o.material)) return;
    const k = `${o.parent.uuid}|${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${o.renderOrder}|${o.visible}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(o);
  });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const names = (g) => Object.keys(g.attributes).sort().join();
    const ref = names(list[0].geometry);
    if (list.some((m) => names(m.geometry) !== ref)) continue;
    const indexed = list.every((m) => m.geometry.index);
    const geos = list.map((m) => {
      m.updateMatrix();
      let g = m.geometry.clone();
      if (!indexed && g.index) g = g.toNonIndexed();
      g.morphAttributes = {};
      return g.applyMatrix4(m.matrix); // into the parent's space
    });
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    const first = list[0];
    const mesh = new THREE.Mesh(merged, first.material);
    mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow;
    mesh.renderOrder = first.renderOrder; mesh.name = first.name;
    mesh.userData = { ...first.userData };
    first.parent.add(mesh);
    list.forEach((m) => m.removeFromParent());
  }
  return root;
}
