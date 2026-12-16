// "Live" wall: tour posters and ticket stubs as bent, cloth-like paper planes.
// They turn to face the cursor, flutter harder when the cursor or the page
// moves fast, and catch a warm light that follows the pointer.
import * as THREE from 'three';
import { gsap } from '../lib/smooth.js';
import { velocityTracker, onScreen } from './lazy.js';
import { drawPiece, livePieces } from './art.js';
import { quality, lite, tuneRenderer, probeGpu, registerScene, sceneTurn, isPrimary, adaptiveResolution, warmUp, yieldFrame } from '../lib/env.js';

const vert = /* glsl */ `
  uniform float uTime, uPhase, uAmp, uBend, uAnchor;
  uniform vec2 uSize;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorld;
  // paper displacement along z for a point on the sheet (in uv space)
  float disp(vec2 uv) {
    // free distance from the pinned edge: top edge for posters, left edge for stubs
    float free = mix(1.0 - uv.y, uv.x, uAnchor);
    float w = sin(uv.x * 5.0 + uv.y * 3.0 + uTime * 2.3 + uPhase) * 0.6
            + sin(uv.y * 7.0 - uTime * 3.1 + uPhase * 1.7) * 0.4;
    float curl = (uv.x - 0.5) * (uv.x - 0.5) * uBend + free * free * uBend * 0.6;
    return curl + w * uAmp * free * free;
  }
  vec3 sheet(vec2 uv) { return vec3((uv - 0.5) * uSize, disp(uv)); }
  void main() {
    vUv = uv;
    vec3 p = sheet(uv);
    vec2 e = vec2(0.01, 0.0);
    vec3 dx = sheet(uv + e.xy) - sheet(uv - e.xy);
    vec3 dy = sheet(uv + e.yx) - sheet(uv - e.yx);
    vNormal = normalize(normalMatrix * normalize(cross(dx, dy)));
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const frag = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec3 uLight;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 base;
    if (gl_FrontFacing) {
      base = texture2D(uTex, vUv).rgb;
    } else {
      n = -n;
      base = vec3(0.78, 0.74, 0.66) * (0.85 + 0.15 * fract(sin(dot(floor(vUv * 180.0), vec2(12.9898, 78.233))) * 43758.5453));
    }
    vec3 L = normalize(uLight - vWorld);
    vec3 V = normalize(cameraPosition - vWorld);
    float diff = max(dot(n, L), 0.0);
    float spec = pow(max(dot(n, normalize(L + V)), 0.0), 28.0) * 0.22;
    float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0);
    vec3 col = base * (0.2 + 0.95 * diff) + vec3(1.0, 0.86, 0.7) * spec + vec3(0.88, 0.12, 0.15) * rim * 0.35;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// layout as fractions of the visible area: x, y, z, base roll
const LAYOUT_WIDE = [
  [-0.34, 0.06, 0.0, -0.07],
  [-0.15, -0.3, 0.9, 0.1],
  [0.0, 0.03, -0.5, 0.03],
  [0.19, 0.35, 0.7, -0.09],
  [0.33, -0.04, 0.2, 0.06],
];
// phones: three posters only, staggered down the column so they don't pile up
const LAYOUT_COMPACT = [
  [-0.17, 0.26, 0.0, -0.06],
  [0.17, 0.0, 0.5, 0.06],
  [-0.12, -0.27, 0.25, -0.04],
];
const LAYOUT_TALL = [
  [-0.22, 0.27, 0.0, -0.07],
  [-0.06, 0.02, 0.9, 0.08],
  [0.22, 0.22, -0.4, 0.05],
  [0.12, -0.36, 0.6, -0.08],
  [-0.2, -0.2, 0.2, 0.05],
];

export async function createLiveWall(container, { reducedMotion = false, mobile = false, compact = false, pixelRatio = 1.5 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
  tuneRenderer(renderer);
  probeGpu(renderer);
  pixelRatio = Math.min(pixelRatio, quality.pixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.set(0, 0, 10);

  const seg = mobile ? 14 : 28;
  const light = new THREE.Vector3(0, 2, 6);
  const specs = compact ? livePieces.filter((p) => p.kind === 'poster') : livePieces;
  // one piece per task (draw its art, upload it), so building the wall never blocks a scroll frame
  const pieces = [];
  for (const [i, spec] of specs.entries()) {
    await yieldFrame();
    const canvas = drawPiece(spec);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const stub = spec.kind === 'stub';
    const size = stub ? new THREE.Vector2(2.5, 2.5 * (canvas.height / canvas.width)) : new THREE.Vector2(1.6, 2.4);
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
      uniforms: {
        uTex: { value: tex }, uTime: { value: 0 }, uPhase: { value: i * 2.1 },
        uAmp: { value: 0.05 }, uBend: { value: stub ? 0.12 : 0.18 }, uAnchor: { value: stub ? 1 : 0 },
        uSize: { value: size }, uLight: { value: light },
      },
    });
    const geo = new THREE.PlaneGeometry(1, 1, seg, seg);
    const mesh = new THREE.Mesh(geo, mat);
    const pivot = new THREE.Group();
    pivot.add(mesh);
    scene.add(pivot);
    renderer.initTexture(tex);
    pieces.push({ mesh, pivot, mat, geo, tex, roll: 0, base: new THREE.Vector3(), amp: 0.05, kick: 0 });
  }

  // ---------- layout ----------
  let W = 1, H = 1;
  function resize() {
    W = container.clientWidth; H = container.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    const viewH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const viewW = viewH * camera.aspect;
    const tall = camera.aspect < 1;
    const layout = compact ? LAYOUT_COMPACT : tall ? LAYOUT_TALL : LAYOUT_WIDE;
    const s = compact
      ? Math.min((viewH * 0.3) / 2.4, (viewW * 0.5) / 1.6)
      : Math.min((viewH * (tall ? 0.36 : 0.46)) / 2.4, (viewW * (tall ? 0.42 : 0.2)) / 1.6);
    pieces.forEach((p, i) => {
      const [x, y, z, roll] = layout[i];
      p.base.set(x * viewW, y * viewH, z);
      p.roll = roll;
      p.pivot.position.copy(p.base);
      p.pivot.scale.setScalar(s);
    });
  }
  resize();
  await warmUp(renderer, scene, camera);
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // ---------- cursor ----------
  const ndc = new THREE.Vector2(0, 0);
  const ndcTarget = new THREE.Vector2(0, 0);
  let pointerSpeed = 0;
  let lastPX = 0, lastPY = 0, lastPT = 0;
  const onMove = (e) => {
    const r = container.getBoundingClientRect();
    ndcTarget.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const t = performance.now();
    if (lastPT) {
      const sp = Math.hypot(e.clientX - lastPX, e.clientY - lastPY) / Math.max(8, t - lastPT);
      pointerSpeed = Math.min(3, Math.max(pointerSpeed, sp));
    }
    lastPX = e.clientX; lastPY = e.clientY; lastPT = t;
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  const ray = new THREE.Raycaster();
  const lookPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -4.5); // z = 4.5, in front of the wall
  const lookPoint = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const tmpM = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  const rollQ = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);

  const vis = onScreen(container, '5% 0px');
  const vel = velocityTracker(8);
  let t = 0;

  function frame(dt) {
    t += dt;
    const sv = Math.max(-1, Math.min(1, vel() / 2200));
    pointerSpeed *= Math.exp(-dt * 2.5);
    ndc.lerp(ndcTarget, 1 - Math.exp(-dt * 6));
    ray.setFromCamera(ndc, camera);
    ray.ray.intersectPlane(lookPlane, lookPoint);
    light.set(lookPoint.x * 0.8, lookPoint.y * 0.8 + 1, 5);

    // where the section sits in the viewport: -1 (below) .. 1 (above)
    const r = container.getBoundingClientRect();
    const prog = THREE.MathUtils.clamp((window.innerHeight / 2 - (r.top + r.height / 2)) / window.innerHeight, -1, 1);

    pieces.forEach((p, i) => {
      // face the cursor point, keep a little of each piece's own roll
      tmpM.lookAt(lookPoint, p.pivot.position, up);
      tmpQ.setFromRotationMatrix(tmpM);
      rollQ.setFromAxisAngle(zAxis, p.roll + sv * 0.25 * (i % 2 ? 1 : -1));
      tmpQ.multiply(rollQ);
      p.pivot.quaternion.slerp(tmpQ, 1 - Math.exp(-dt * 4));
      // scroll: depth parallax and a small lift
      const depth = 0.6 + p.base.z * 0.5;
      p.pivot.position.y = p.base.y + prog * depth * 1.2;
      p.pivot.position.x = p.base.x;
      p.pivot.position.z = p.base.z;
      const targetAmp = 0.05 + pointerSpeed * 0.07 + Math.abs(sv) * 0.25;
      p.amp += (targetAmp - p.amp) * (1 - Math.exp(-dt * 3));
      p.mat.uniforms.uAmp.value = p.amp;
      p.mat.uniforms.uTime.value = t;
    });
    renderer.render(scene, camera);
  }

  let tick = null;
  if (reducedMotion) {
    // a single still frame, facing the viewer
    frame(1);
    pieces.forEach((p) => { p.pivot.quaternion.setFromAxisAngle(zAxis, p.roll); });
    renderer.render(scene, camera);
    const reRender = () => requestAnimationFrame(() => renderer.render(scene, camera));
    ro.disconnect();
    const ro2 = new ResizeObserver(() => { resize(); reRender(); });
    ro2.observe(container);
    return {
      dispose() { ro2.disconnect(); cleanup(); },
    };
  }
  const adapt = adaptiveResolution({ max: renderer.getPixelRatio(), min: lite ? quality.floor : 1, apply: (pr) => { renderer.setPixelRatio(pr); resize(); } });
  tick = (_time, deltaMs) => {
    if (!vis.visible || !sceneTurn('livewall')) return;
    frame(Math.min(deltaMs / 1000, 0.05));
    if (isPrimary('livewall')) adapt();
  };
  registerScene('livewall', container);
  gsap.ticker.add(tick);

  function cleanup() {
    if (tick) gsap.ticker.remove(tick);
    window.removeEventListener('pointermove', onMove);
    ro.disconnect();
    vis.disconnect();
    pieces.forEach((p) => { p.geo.dispose(); p.mat.dispose(); p.tex.dispose(); });
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  }
  return { dispose: cleanup, get pieces() { return pieces; } };
}
