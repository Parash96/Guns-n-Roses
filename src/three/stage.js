// Hero: a smoky stage with a mic stand, sweeping spotlights with light cones,
// drifting embers, and the band name as rusted-chrome 3D letters.
// With opts.photo, the photo of the original five hangs inside the stage between
// its back layer (amps, far embers) and its front layer (title, mic stand, cones).
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createPost } from './post.js';
import { rustMaps } from './rust.js';
import { quality, reducedMotion, lite, tuneRenderer, probeGpu, registerScene, sceneTurn, isPrimary, sceneRatio, warmUp, adaptiveResolution, yieldFrame } from '../lib/env.js';

const RED = new THREE.Color(0xe01e26);

// tileable fbm (5 octaves of value noise, lattice period FBM_PERIOD) baked into a texture
const FBM_PERIOD = 8;
function fbmTexture(size = 256) {
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let v = 0, a = 0.5;
      for (let o = 0; o < 5; o++) {
        const per = FBM_PERIOD << o;
        const x = (i / size) * per, y = (j / size) * per;
        const xi = Math.floor(x), yi = Math.floor(y);
        let fx = x - xi, fy = y - yi;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        const h = (dx, dy) => hash((xi + dx) % per + o * 57, (yi + dy) % per + o * 113);
        v += a * ((h(0, 0) * (1 - fx) + h(1, 0) * fx) * (1 - fy) + (h(0, 1) * (1 - fx) + h(1, 1) * fx) * fy);
        a *= 0.5;
      }
      const k = (j * size + i) * 4;
      data[k] = data[k + 1] = data[k + 2] = Math.round(v * 255); data[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
const WARM = new THREE.Color(0xffd2a0);

export async function createStage(container, opts = {}) {
  const photoMode = !!opts.photo;
  const renderer = new THREE.WebGLRenderer({ antialias: !quality.bloom, powerPreference: 'default' });
  tuneRenderer(renderer);
  probeGpu(renderer); // first scene: reads the GPU from this context; may switch the tier before anything below is configured
  renderer.setPixelRatio(quality.heroPixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = quality.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  let shadowTick = false;
  renderer.setClearColor(0x050404, 1);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  await yieldFrame(); // the build runs in short tasks, so the page stays responsive while it warms up
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b0706, 0.055);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.28;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  const camBase = new THREE.Vector3(0, 1.7, 11);
  const lookAt = new THREE.Vector3(0, 2.3, 0);
  camera.position.copy(camBase);

  // ---------- floor ----------
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: 0x0d0b0a, roughness: 0.38, metalness: 0.4 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  if (opts.photo) {
    // the floor must not hide the photo's lower edge: draw it first, without depth
    floor.material.depthWrite = false;
    floor.renderOrder = -1;
  }
  scene.add(floor);
  // ---------- mic stand ----------
  const chrome = new THREE.MeshStandardMaterial({ color: 0xbdb7ac, metalness: 1, roughness: 0.22 });
  const blackM = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, metalness: 0.4, roughness: 0.4 });
  const stand = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.06, 40), blackM);
  base.position.y = 0.03;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 2.1, 16), chrome);
  pole.position.y = 1.08;
  const clutch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 16), blackM);
  clutch.position.y = 2.1;
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 12), chrome);
  boom.position.set(0.36, 2.38, 0.0);
  boom.rotation.z = -0.95;
  const mic = new THREE.Group();
  const micBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.32, 20), blackM);
  const grille = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 16), chrome);
  grille.position.y = 0.2;
  mic.add(micBody, grille);
  mic.position.set(0.82, 2.66, 0);
  mic.rotation.z = 0.95;
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.8, 2.55, 0), new THREE.Vector3(0.5, 1.6, 0.05), new THREE.Vector3(0.1, 0.25, 0.1), new THREE.Vector3(-0.6, 0.03, 0.9), new THREE.Vector3(-2.2, 0.03, 1.6),
    ]), 60, 0.018, 6),
    blackM,
  );
  stand.add(base, pole, clutch, boom, mic, cable);
  stand.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  stand.position.set(0.2, 0, 1.4);
  if (!photoMode) scene.add(stand); // with the photo, the five take centre stage instead

  // amp stacks in the dark either side (silhouettes)
  const ampM = new THREE.MeshStandardMaterial({ color: 0x0f0d0c, roughness: 0.85 });
  const grillM = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 1 });
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const cab = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.8), ampM);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), grillM);
      face.position.z = 0.41;
      cab.add(shell, face);
      const az = photoMode ? -4.6 : -2.2; // behind the photo in photo mode
      cab.position.set(sx * (4.6 + i * 1.6), 1.15, az);
      cab.castShadow = true;
      scene.add(cab);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.7), ampM);
      head.position.set(sx * (4.6 + i * 1.6), 2.2, az);
      scene.add(head);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3020 }));
      lamp.position.set(sx * (4.6 + i * 1.6) + 0.55, 2.2, az + 0.36);
      scene.add(lamp);
    }
  }

  await yieldFrame();
  // ---------- title ----------
  const font = await new FontLoader().loadAsync(`${import.meta.env.BASE_URL}fonts/anton.typeface.json`);
  const { map, roughnessMap } = rustMaps();
  const titleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughnessMap, metalness: 0.92, roughness: 1, envMapIntensity: 1.4 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x3a1a10, metalness: 0.8, roughness: 0.55, map });
  const title = new THREE.Group();
  scene.add(title);
  function buildTitle(narrow) {
    title.clear();
    const lines = narrow ? ["GUNS N'", 'ROSES'] : ["GUNS N' ROSES"];
    lines.forEach((text, i) => {
      const geo = new TextGeometry(text, {
        font, size: 1.25, depth: 0.32, curveSegments: 6,
        bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.022, bevelSegments: 3,
      });
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      geo.translate(-(bb.max.x + bb.min.x) / 2, 0, -0.16);
      // planar UVs for the rust maps
      const pos = geo.attributes.position, uv = geo.attributes.uv;
      for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) * 0.5 + i, pos.getY(k) * 0.5 + pos.getZ(k) * 0.4);
      const m = new THREE.Mesh(geo, [titleMat, sideMat]);
      m.castShadow = true;
      m.position.y = (lines.length - 1 - i) * 1.55;
      title.add(m);
    });
    // photo mode: the title sits low, across the jackets, so the faces stay clear
    if (photoMode) title.position.set(0, narrow ? -1.62 : -0.35, -1.2); // narrow: under the photo
    else title.position.set(0, narrow ? 2.6 : 3.2, -1.2);
  }

  await yieldFrame();
  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0x2a1c18, 0x050303, 0.6));
  if (photoMode) {
    // a warm footlight so the low-slung title still catches light
    const foot = new THREE.PointLight(0xffc9a0, 28, 14, 1.6);
    foot.position.set(0, -1.6, 3.2);
    scene.add(foot);
  }
  const rim = new THREE.DirectionalLight(0xff4a3a, 0.7);
  rim.position.set(0, 6, -8);
  scene.add(rim);

  const coneMat = (color) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: color }, uTime: { value: 0 }, uIntensity: { value: (lite ? 0.5 : 0.38) * (photoMode ? 0.7 : 1) } },
    vertexShader: /* glsl */`
      varying float vH; varying vec3 vN; varying vec3 vView;
      void main(){
        vH = uv.y; // 1 at the lamp, 0 at the floor
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uTime; uniform float uIntensity;
      varying float vH; varying vec3 vN; varying vec3 vView;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main(){
        float edge = pow(abs(dot(vN, vView)), 2.2);   // soft at the silhouette
        float fall = pow(vH, 1.6) * (1.0 - smoothstep(0.8, 1.0, vH)); // brighter near the lamp, no hot apex
        float dust = 0.85 + 0.15 * sin(vH * 30.0 + uTime * 1.5);
        float a = edge * fall * dust * uIntensity;
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });

  const spots = [];
  const spotDefs = [
    { x: -4.5, color: WARM, speed: 0.33, phase: 0 },
    { x: 0.5, color: RED, speed: 0.21, phase: 2.1 },
    { x: 5, color: WARM.clone().lerp(RED, 0.35), speed: 0.27, phase: 4.2 },
  ];
  for (const d of spotDefs) {
    const light = new THREE.SpotLight(d.color, 120, 22, 0.28, 0.6, 1.6);
    light.position.set(d.x, 9, 1.5);
    light.castShadow = quality.shadows && d === spotDefs[1];
    light.shadow.mapSize.set(1024, 1024);
    scene.add(light, light.target);
    const len = 10;
    const coneGeo = new THREE.CylinderGeometry(0.05, Math.tan(0.28) * len, len, 32, 1, true);
    coneGeo.translate(0, -len / 2, 0);
    const cone = new THREE.Mesh(coneGeo, coneMat(d.color.clone()));
    cone.position.copy(light.position);
    scene.add(cone);
    // lamp housing
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.5, 16), blackM);
    can.position.copy(light.position).add(new THREE.Vector3(0, 0.25, 0));
    scene.add(can);
    spots.push({ ...d, light, cone, len });
  }

  await yieldFrame();
  // ---------- embers ----------
  const N = quality.embers;
  const eg = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 18;
    pos[i * 3 + 1] = Math.random() * 9;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 0.5;
    seed[i] = Math.random();
  }
  eg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  eg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const emberMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */`
      uniform float uTime; uniform float uPR; attribute float aSeed; varying float vLife; varying float vSeed;
      void main(){
        vec3 p = position;
        float speed = 0.25 + aSeed * 0.55;
        float y = mod(p.y + uTime * speed, 9.0);
        vLife = y / 9.0; vSeed = aSeed;
        p.y = y;
        p.x += sin(uTime * (0.4 + aSeed) + aSeed * 40.0) * 0.35 * vLife;
        p.z += cos(uTime * 0.3 + aSeed * 20.0) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (2.0 + aSeed * 5.0) * uPR * (8.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying float vLife; varying float vSeed;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = (1.0 - smoothstep(0.0, 0.5, d)) * (1.0 - vLife) * smoothstep(0.0, 0.08, vLife);
        vec3 c = mix(vec3(1.0, 0.75, 0.35), vec3(0.9, 0.12, 0.08), vLife + vSeed * 0.3);
        gl_FragColor = vec4(c * a * 1.6, a);
      }`,
  });
  const embers = new THREE.Points(eg, emberMat);
  scene.add(embers);

  // ---------- smoke (soft noise sprites) ----------
  // The fbm is baked once into a tileable texture (value noise, the same 5 octaves) and
  // looked up twice per pixel, instead of 10 procedural noise calls per pixel on each of
  // six overlapping planes: same smoke, a fraction of the GPU time.
  const smokeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.22 }, uNoise: { value: fbmTexture() } },
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform float uOpacity; uniform sampler2D uNoise; varying vec2 vUv;
      float fbm(vec2 p){ return texture2D(uNoise, p * ${(1 / FBM_PERIOD).toFixed(4)}).r; }
      void main(){
        vec2 p = vUv * 3.0;
        float n = fbm(p + vec2(uTime * 0.03, -uTime * 0.02) + fbm(p + uTime * 0.05));
        float mask = (1.0 - smoothstep(0.15, 0.5, length(vUv - 0.5)));
        float a = smoothstep(0.35, 0.85, n) * mask * uOpacity;
        gl_FragColor = vec4(vec3(0.55, 0.47, 0.44) * a, a);
      }`,
  });
  const smokes = [];
  const smokeCount = quality.smoke;
  for (let i = 0; i < smokeCount; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), smokeMat);
    s.position.set((i - smokeCount / 2) * 2.5, 1.2 + (i % 3) * 0.9, -2 + (i % 2) * 2.6);
    s.userData.drift = 0.08 + Math.random() * 0.1;
    s.userData.x0 = s.position.x;
    smokes.push(s);
    scene.add(s);
  }

  await yieldFrame();
  // ---------- the photo of the five ----------
  let photo = null;
  if (opts.photo) {
    const { createBandPhoto } = await import('../home/heroPhoto.js');
    photo = createBandPhoto({ src: opts.photo, reducedMotion, mobile: lite });
    camera.add(photo.mesh);
    scene.add(camera);
  }

  await yieldFrame();
  const post = createPost(renderer, scene, camera, { bloom: quality.bloom, strength: 0.6, radius: 0.5, threshold: 0.72 });

  // ---------- sizing ----------
  let narrow = null;
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    post.setSize(w, h);
    camera.aspect = w / h;
    const isNarrow = camera.aspect < 0.9;
    if (isNarrow !== narrow) { narrow = isNarrow; buildTitle(narrow); }
    // keep the title filling the frame width
    camera.fov = isNarrow ? 52 : camera.aspect < 1.4 ? 46 : 38;
    camera.updateProjectionMatrix();
    if (photo) { photo.fit(camera); opts.onPhotoRect?.(photo.rect); }
    opts.onTitleRect?.(titleRect());
  }
  // the chrome title's screen box at the rest pose (fractions of the stage), so the
  // instant DOM title (shown while WebGL warms up) can sit exactly where it will be
  function titleRect() {
    const cam = camera.clone();
    cam.position.copy(camBase);
    cam.lookAt(lookAt);
    cam.updateMatrixWorld();
    title.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(title);
    let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
    for (let i = 0; i < 4; i++) { // the front face
      const v = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, box.max.z).project(cam);
      const x = (v.x + 1) / 2, y = (1 - v.y) / 2;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { left: x0, top: y0, width: x1 - x0, height: y1 - y0, lines: narrow ? 2 : 1 };
  }
  resize();
  window.addEventListener('resize', resize);

  // ---------- interaction ----------
  const pointer = new THREE.Vector2();
  window.addEventListener('pointermove', (e) => {
    pointer.set(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
  });
  let scrollP = 0;
  const setScroll = (p) => { scrollP = p; };

  // ---------- loop ----------
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 }).observe(container);
  registerScene('stage', container);
  // lite: stop drawing once the hero is more than half scrolled away (the loop stays, so scrolling back resumes at once)
  const heroGone = () => sceneRatio('stage') < 0.5;
  const timer = new THREE.Timer();
  const tmp = new THREE.Vector3();
  function frame() {
    timer.update();
    const t = reducedMotion ? 2.0 : timer.getElapsed();
    for (const s of spots) {
      const sway = reducedMotion ? 0 : Math.sin(t * s.speed + s.phase);
      s.light.target.position.set(s.x * 0.25 + sway * 3.2, 0, 1.2 + Math.cos(t * s.speed * 0.8 + s.phase) * 1.5);
      s.light.target.updateMatrixWorld();
      // aim the visible cone at the same target
      tmp.subVectors(s.light.target.position, s.light.position).normalize();
      s.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), tmp);
      s.cone.material.uniforms.uTime.value = t;
      if (!reducedMotion) s.light.intensity = 110 + Math.sin(t * 7 + s.phase) * 6;
    }
    emberMat.uniforms.uTime.value = t;
    smokeMat.uniforms.uTime.value = t;
    for (const s of smokes) {
      s.position.x = s.userData.x0 + Math.sin(t * s.userData.drift) * 1.5;
      s.lookAt(camera.position);
    }
    // camera: mouse parallax + scroll push
    const tx = camBase.x + pointer.x * 0.8;
    const ty = camBase.y - pointer.y * 0.4 + scrollP * 2.2;
    camera.position.x += (tx - camera.position.x) * 0.04;
    camera.position.y += (ty - camera.position.y) * 0.04;
    camera.position.z = camBase.z - scrollP * 2.5;
    camera.lookAt(lookAt.x, lookAt.y + scrollP * 1.2, lookAt.z);
    title.rotation.x = -scrollP * 0.35 + (reducedMotion ? 0 : Math.sin(t * 0.4) * 0.02);
    title.rotation.y = pointer.x * 0.08;
    if (photo) photo.update(t, pointer, scrollP);
    // the shadow map refreshes every other frame: half the shadow passes, no visible lag at 60 fps
    if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = (shadowTick = !shadowTick);
    post.tick(t);
    post.render();
  }
  await warmUp(renderer, scene, camera); // shaders compile off the main thread before the first frame
  const adapt = adaptiveResolution({
    max: renderer.getPixelRatio(), min: quality.floor,
    apply: (pr) => { renderer.setPixelRatio(pr); post.composer?.setPixelRatio(pr); emberMat.uniforms.uPR.value = pr; resize(); },
    atFloor: () => post.dropBloom(),
  });
  renderer.setAnimationLoop(() => { if (visible && (!lite || (!heroGone() && sceneTurn('stage')))) { frame(); if (isPrimary('stage')) adapt(); } });
  frame();

  const photoReady = photo ? photo.ready.then(() => {
    if (reducedMotion) { photo.reveal(1); return; }
    const t0 = performance.now();
    const step = () => { const k = Math.min(1, (performance.now() - t0) / 1400); photo.reveal(k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(step); };
    step();
  }) : Promise.resolve();

  return { renderer, setScroll, photoReady };
}
