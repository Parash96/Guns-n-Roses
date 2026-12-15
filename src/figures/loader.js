// Loads a member figure. If public/models/<id>.glb exists it is used instead
// of the code-built figure, so a proper model can be dropped in with no code changes.
import * as THREE from 'three';
import { figures } from './index.js';
import { genericMove } from './kit.js';
import availableModels from 'virtual:models'; // ids with public/models/<id>.glb (see vite.config.js)

let gltfLoader;

/**
 * @returns {Promise<{ group: THREE.Group, signatureMove: (g, tl) => tl, source: 'glb'|'code' }>}
 */
export async function loadFigure(id) {
  const mod = figures[id];
  const url = `${import.meta.env.BASE_URL}models/${id}.glb`;
  if (availableModels.includes(id)) {
    if (!gltfLoader) {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      gltfLoader = new GLTFLoader();
    }
    const gltf = await gltfLoader.loadAsync(url);
    const group = new THREE.Group();
    const model = gltf.scene;
    // normalise: feet on the floor, about the same height as the code-built figures
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    model.scale.setScalar(2.3 / (size.y || 1));
    const b2 = new THREE.Box3().setFromObject(model);
    model.position.y -= b2.min.y;
    model.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    const body = new THREE.Group();
    body.add(model);
    group.add(body);
    group.userData.parts = { root: group, body };
    return { group, signatureMove: genericMove, source: 'glb' };
  }
  if (!mod) throw new Error(`Unknown member figure: ${id}`);
  return { group: mod.createFigure(), signatureMove: mod.signatureMove ?? genericMove, source: 'code' };
}
