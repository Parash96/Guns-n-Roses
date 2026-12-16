// Member page: one figure, lit and pinned. It flies in, then turns with the story's scroll progress.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { loadFigure } from '../figures/loader.js';
import { quality, reducedMotion, tuneRenderer, probeGpu, warmUp } from '../lib/env.js';

export async function createFigureScene(container, id) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  tuneRenderer(renderer);
  probeGpu(renderer);
  renderer.setPixelRatio(quality.pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = quality.shadows;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 1.9, 8.2);
  const look = new THREE.Vector3(0, 1.32, 0); // figures stand ~2.3 tall; keep headroom for hats

  scene.add(new THREE.HemisphereLight(0x5a4a44, 0x0a0606, 1.1));
  const key = new THREE.SpotLight(0xfff0dd, 160, 25, 0.5, 0.6, 1.5);
  key.position.set(2, 7, 5);
  key.castShadow = quality.shadows;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffe2c8, 0.8);
  fill.position.set(-4, 3, 6);
  scene.add(fill);
  const rim = new THREE.PointLight(0xe01e26, 50, 12, 1.5);
  rim.position.set(-2.5, 3, -2.5);
  scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.ShadowMaterial({ opacity: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const { group, signatureMove } = await loadFigure(id);
  const pivot = new THREE.Group();
  pivot.add(group);
  scene.add(pivot);

  let scrollTurn = 0;
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 36 : 30;
    camera.position.z = camera.aspect > 1.4 ? 7 : 8.2;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // fly in from the ring: from far back, small and spinning, to the spot
  if (!reducedMotion) {
    pivot.position.set(1.5, 2.5, -9);
    pivot.rotation.y = -Math.PI * 1.5;
    pivot.scale.setScalar(0.4);
    gsap.timeline({ delay: 0.1 })
      .to(pivot.position, { x: 0, y: 0, z: 0, duration: 0.6, ease: 'power3.out' })
      .to(pivot.rotation, { y: 0, duration: 0.65, ease: 'power3.out' }, 0)
      .to(pivot.scale, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(1.4)' }, 0)
      .add(() => signatureMove(group, gsap.timeline()), '-=0.2');
  }

  const timer = new THREE.Timer();
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(container);
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    timer.update();
    const t = timer.getElapsed();
    group.rotation.y += (scrollTurn - group.rotation.y) * 0.08;
    const body = group.userData.parts?.body;
    if (body && !reducedMotion) body.rotation.z = Math.sin(t * 1.2) * 0.03;
    camera.lookAt(look);
    renderer.render(scene, camera);
  });

  return {
    /** progress 0..1 through the story: a slow three-quarter turn and back toward the reader */
    setProgress(p) { scrollTurn = Math.sin(p * Math.PI * 2) * 0.6 - p * 0.3; },
    playMove() { if (!reducedMotion) signatureMove(group, gsap.timeline()); },
  };
}
