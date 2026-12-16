// The member ring: figures stand on a circle facing outward, so the front one
// faces the camera and the rest show profiles and backs. It turns on its own,
// spins with drag/swipe/scroll inertia, snaps to a member, and the front member
// grows, gets a name card and plays a signature move.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { loadFigure } from '../figures/loader.js';
import { mergeStatic } from './merge.js';
import { createPost } from './post.js';
import { quality, reducedMotion, lite, tuneRenderer, probeGpu, registerScene, sceneTurn, isPrimary, warmUp, yieldFrame, adaptiveResolution } from '../lib/env.js';

const TAU = Math.PI * 2;
const wrap = (a) => ((a % TAU) + TAU + Math.PI) % TAU - Math.PI; // to [-π, π)

export async function createRing(container, { members, onFront, onOpen }) {
  const N = members.length;
  const step = TAU / N;
  const R = 3.5;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'default' });
  tuneRenderer(renderer);
  probeGpu(renderer);
  renderer.setPixelRatio(quality.pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = quality.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  let shadowTick = false;
  renderer.setClearColor(0x070606, 1);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x070606, 9, 20);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const camHome = new THREE.Vector3(0, 3.0, R + 9.5);
  const look = new THREE.Vector3(0, 1.25, 0);

  // ---------- floor + ring marking ----------
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: 0x0e0c0b, roughness: 0.55, metalness: 0.25 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const groove = new THREE.Mesh(new THREE.RingGeometry(R - 0.02, R + 0.02, 128), new THREE.MeshBasicMaterial({ color: 0x7a0d12, transparent: true, opacity: 0.8 }));
  groove.rotation.x = -Math.PI / 2;
  groove.position.y = 0.005;
  scene.add(groove);
  // a spotlit disc where the front member stands
  const spotDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.35, 48),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; float a = (1.0 - smoothstep(0.0, 1.0, d)) * 0.35; gl_FragColor = vec4(vec3(1.0, 0.85, 0.7) * a, a); }',
    }),
  );
  spotDisc.rotation.x = -Math.PI / 2;
  spotDisc.position.set(0, 0.01, R);
  scene.add(spotDisc);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0x5a4a44, 0x0a0606, 1.1));
  const key = new THREE.SpotLight(0xfff0dd, 150, 30, 0.42, 0.55, 1.5);
  key.position.set(1.5, 9, R + 5);
  key.target.position.set(0, 1, R);
  key.castShadow = quality.shadows;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xffe2c8, 0.9);
  fill.position.set(-4, 4, 8);
  scene.add(fill);
  const rimL = new THREE.PointLight(0xe01e26, 40, 14, 1.6);
  rimL.position.set(-4.5, 3.5, -2);
  const rimR = new THREE.PointLight(0xe01e26, 40, 14, 1.6);
  rimR.position.set(4.5, 3.5, -2);
  scene.add(rimL, rimR);

  // ---------- figures ----------
  const ring = new THREE.Group();
  scene.add(ring);
  // one figure at a time with a yield between, so building nine sculpted figures never
  // freezes the page (it was one ~2 s task)
  const loaded = [];
  for (const m of members) { const f = await loadFigure(m.id); mergeStatic(f.group); loaded.push(f); await yieldFrame(); }
  const slots = loaded.map(({ group, signatureMove }, i) => {
    const holder = new THREE.Group();
    const theta = i * step;
    holder.position.set(Math.sin(theta) * R, 0, Math.cos(theta) * R);
    holder.rotation.y = theta; // face outward from the centre
    holder.add(group);
    group.traverse((o) => { if (o.isMesh) { o.userData.slot = i; o.castShadow = true; } });
    ring.add(holder);
    // remember the rest pose of every animated part so moves can be undone cleanly
    const parts = group.userData.parts || {};
    const rest = Object.entries(parts)
      .filter(([, o]) => o && o.isObject3D && o !== group)
      .map(([, o]) => ({ o, p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone() }));
    return { member: members[i], holder, group, parts, signatureMove, rest, tl: null, phase: i * 1.7 };
  });

  // ---------- state ----------
  const state = { angle: 0, vel: 0, dragging: false, tween: null, front: -1, lastInput: performance.now(), settledAt: performance.now() };
  const frontFromAngle = (a) => (((Math.round(-a / step)) % N) + N) % N;
  const angleFor = (i) => {
    // the target nearest to the current angle
    const base = -i * step;
    return base + Math.round((state.angle - base) / TAU) * TAU;
  };

  function settleOn(i) {
    if (i === state.front) return;
    const prev = slots[state.front];
    if (prev) resetSlot(prev);
    state.front = i;
    onFront?.(slots[i].member, i);
    playMove(slots[i]);
  }
  function resetSlot(s) {
    s.tl?.kill();
    s.tl = null;
    for (const { o, p, r, s: sc } of s.rest) {
      gsap.to(o.position, { x: p.x, y: p.y, z: p.z, duration: 0.35, overwrite: true });
      gsap.to(o.rotation, { x: r.x, y: r.y, z: r.z, duration: 0.35, overwrite: true });
      gsap.to(o.scale, { x: sc.x, y: sc.y, z: sc.z, duration: 0.35, overwrite: true });
    }
  }
  function playMove(s) {
    if (reducedMotion) return;
    s.tl?.kill();
    const tl = gsap.timeline({ delay: 0.15 });
    try { s.signatureMove(s.group, tl); } catch (err) { console.warn('signature move failed', err); }
    s.tl = tl;
  }

  function goTo(i, { duration = 0.9, ease = 'power3.inOut' } = {}) {
    i = ((i % N) + N) % N;
    state.vel = 0;
    state.tween?.kill();
    const target = angleFor(i);
    if (reducedMotion || duration === 0) {
      state.angle = target;
      settleOn(i);
      state.settledAt = performance.now();
      return;
    }
    state.tween = gsap.to(state, {
      angle: target, duration, ease,
      onComplete: () => { state.tween = null; settleOn(i); state.settledAt = performance.now(); },
    });
  }
  const interrupt = () => {
    state.lastInput = performance.now();
    state.tween?.kill();
    state.tween = null;
  };

  // ---------- input: drag / swipe ----------
  const el = renderer.domElement;
  let down = null;
  el.addEventListener('pointerdown', (e) => {
    interrupt();
    down = { x: e.clientX, y: e.clientY, t: performance.now(), lastX: e.clientX, lastT: performance.now(), moved: 0, id: e.pointerId };
    state.dragging = true;
    state.vel = 0;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.lastX;
    down.moved = Math.max(down.moved, Math.hypot(e.clientX - down.x, e.clientY - down.y));
    if (down.moved > 6 && !down.captured) { el.setPointerCapture?.(e.pointerId); down.captured = true; }
    const now = performance.now();
    const dA = (dx / container.clientWidth) * Math.PI * 1.4;
    state.angle += dA;
    const dt = Math.max(1, now - down.lastT) / 1000;
    state.vel = state.vel * 0.6 + (dA / dt) * 0.4;
    down.lastX = e.clientX; down.lastT = now;
    state.lastInput = now;
  });
  const up = (e) => {
    if (!down || e.pointerId !== down.id) return;
    const wasClick = down.moved < 6 && performance.now() - down.t < 500;
    state.dragging = false;
    if (performance.now() - down.lastT > 80) state.vel = 0;
    down = null;
    if (wasClick) handleClick(e);
  };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(e) {
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(ring.children, true).find((h) => h.object.userData.slot !== undefined);
    return hit ? hit.object.userData.slot : -1;
  }
  function handleClick(e) {
    const i = pick(e);
    if (i < 0) return;
    if (i === state.front && !state.tween && Math.abs(state.vel) < 0.2) open();
    else goTo(i);
  }
  el.addEventListener('pointermove', (e) => {
    if (down) return;
    const i = pick(e);
    el.style.cursor = i < 0 ? '' : i === state.front ? 'pointer' : 'pointer';
  });

  // ---------- input: keyboard ----------
  container.addEventListener('keydown', (e) => {
    const cur = state.front < 0 ? frontFromAngle(state.angle) : state.front;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { interrupt(); goTo(cur + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { interrupt(); goTo(cur - 1); e.preventDefault(); }
    else if (e.key === 'Home') { interrupt(); goTo(0); e.preventDefault(); }
    else if (e.key === 'End') { interrupt(); goTo(N - 1); e.preventDefault(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
  });

  // ---------- open: fly in toward the front member ----------
  let opening = false;
  function open() {
    if (opening) return;
    const s = slots[state.front < 0 ? frontFromAngle(state.angle) : state.front];
    opening = true;
    if (!reducedMotion) {
      gsap.to(camHome, { z: R + 2.6, y: 1.9, duration: 1.1, ease: 'power3.in' });
      gsap.to(look, { y: 1.6, duration: 1.1, ease: 'power3.in' });
    }
    onOpen?.(s.member);
    setTimeout(() => { opening = false; }, 2500);
  }

  // ---------- scroll impulse ----------
  function nudge(v) {
    // ignore the drift from focus-scrolling or Lenis settling: only a real scroll spins the ring
    if (Math.abs(v) < 0.04) return;
    interrupt();
    state.vel += v;
    state.vel = THREE.MathUtils.clamp(state.vel, -6, 6);
  }

  // ---------- sizing ----------
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    post.setSize(w, h);
    camera.aspect = w / h;
    const portrait = camera.aspect < 1;
    camera.fov = portrait ? 44 : 30;
    camHome.set(0, portrait ? 3.4 : 3.0, R + (portrait ? 10.5 : 9.5));
    camera.updateProjectionMatrix();
  }
  const post = createPost(renderer, scene, camera, { bloom: quality.bloom, strength: 0.3, radius: 0.4, threshold: 0.95 });
  resize();
  window.addEventListener('resize', resize);
  // the pin spacer takes its new size a moment after `resize` (ScrollTrigger refreshes later): follow the box itself
  new ResizeObserver(resize).observe(container);

  // ---------- loop ----------
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.01 }).observe(container);
  registerScene('ring', container);
  const timer = new THREE.Timer();
  goTo(0, { duration: 0 });
  await warmUp(renderer, scene, camera); // shaders compile off the main thread before the first frame

  function frame() {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const t = timer.getElapsed();
    const now = performance.now();

    if (!state.dragging && !state.tween) {
      if (Math.abs(state.vel) > 0.25) {
        state.angle += state.vel * dt;
        state.vel *= Math.exp(-2.6 * dt);
      } else {
        state.vel = 0;
        // spring to the nearest member
        const i = frontFromAngle(state.angle);
        const target = angleFor(i);
        const d = target - state.angle;
        state.angle += d * (1 - Math.exp(-7 * dt));
        if (Math.abs(d) < 0.004) {
          state.angle = target;
          if (state.front !== i) { settleOn(i); state.settledAt = now; }
          // slow auto-turn after a pause (off for reduced motion)
          if (!reducedMotion && now - state.lastInput > 4500 && now - state.settledAt > 3400) {
            goTo(i + 1, { duration: 2.4, ease: 'power2.inOut' });
          }
        }
      }
    }
    ring.rotation.y = state.angle;

    for (let i = 0; i < N; i++) {
      const s = slots[i];
      const world = wrap(i * step + state.angle);
      const frontness = Math.pow(Math.max(0, Math.cos(world)), 10);
      const sc = 1 + 0.16 * frontness;
      s.holder.scale.setScalar(s.holder.scale.x + (sc - s.holder.scale.x) * 0.15);
      if (!reducedMotion && s.parts.body) {
        s.parts.body.rotation.z = Math.sin(t * 1.2 + s.phase) * 0.035;
        if (s.parts.torso) s.parts.torso.scale.y = 1 + Math.sin(t * 2.1 + s.phase) * 0.018;
        if (s.parts.headPivot && i !== state.front) s.parts.headPivot.rotation.y = Math.sin(t * 0.5 + s.phase) * 0.12;
      }
    }
    camera.position.lerp(camHome, 0.08);
    camera.lookAt(look);
    // the shadow map refreshes every other frame: half the shadow passes, no visible lag at 60 fps
    if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = (shadowTick = !shadowTick);
    post.tick(t);
    post.render();
  }
  const adapt = adaptiveResolution({
    max: renderer.getPixelRatio(), min: quality.floor,
    apply: (pr) => { renderer.setPixelRatio(pr); post.composer?.setPixelRatio(pr); resize(); },
    atFloor: () => post.dropBloom(),
  });
  frame(); // the first frame (bloom passes compile, textures upload) happens in the build, not on arrival
  renderer.setAnimationLoop(() => { if (visible && sceneTurn('ring')) { frame(); if (isPrimary('ring')) adapt(); } });

  return { goTo, nudge, open, get front() { return state.front; } };
}
