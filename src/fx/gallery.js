// Whammy-bar gallery: the flyer tiles are redrawn as WebGL planes that bend,
// wobble and smear with scroll velocity, then settle when scrolling stops.
// The DOM canvases stay in place for layout, phones and reduced motion.
import * as THREE from 'three';
import { gsap } from '../lib/smooth.js';
import { velocityTracker, onScreen } from './lazy.js';
import { quality, lite, tuneRenderer, probeGpu, registerScene, sceneTurn, isPrimary, adaptiveResolution, warmUp, yieldFrame } from '../lib/env.js';

const vert = /* glsl */ `
  uniform float uVel;
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float a = abs(uVel);
    // the whole tile bows against the scroll direction
    p.y += sin(uv.x * 3.14159) * -uVel * 0.12;
    // whammy wobble: a sideways wave that runs down the tile
    p.x += sin(uv.y * 9.0 + uTime * 14.0 + uPhase) * a * 0.035;
    // stretch along the scroll
    p.y *= 1.0 + a * 0.18;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uVel;
  varying vec2 vUv;
  vec3 smear(vec2 uv, float s) {
    vec3 acc = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      float k = float(i) / 7.0;
      acc += texture2D(uTex, clamp(uv + vec2(0.0, s * k), 0.0, 1.0)).rgb;
    }
    return acc / 8.0;
  }
  void main() {
    float s = uVel * 0.16;
    vec2 uv = vUv;
    float r = smear(uv + vec2(0.0, s * 0.35), s).r;
    vec3 g = smear(uv, s);
    float b = smear(uv - vec2(0.0, s * 0.35), s).b;
    vec3 col = vec3(r, g.g, b);
    // a hot red bleed on hard pulls
    col = mix(col, col * vec3(1.25, 0.55, 0.55), clamp(abs(uVel) * 0.6 - 0.15, 0.0, 0.5));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * @param {HTMLElement} section  the gallery section (used for visibility)
 * @param {HTMLCanvasElement[]} tiles  the DOM art canvases, already drawn
 */
export async function createWhammyGallery(section, tiles, { pixelRatio = 1.5 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
  tuneRenderer(renderer);
  probeGpu(renderer);
  pixelRatio = Math.min(pixelRatio, quality.pixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  const el = renderer.domElement;
  el.className = 'whammy__gl';
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const geo = new THREE.PlaneGeometry(1, 1, 24, 32);
  const shared = { uVel: { value: 0 }, uTime: { value: 0 } };

  // textures upload one per task here, not all in the first visible frame
  const planes = [];
  for (const [i, canvas] of tiles.entries()) {
    await yieldFrame();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag,
      uniforms: { uTex: { value: tex }, uVel: shared.uVel, uTime: shared.uTime, uPhase: { value: i * 1.7 } },
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    renderer.initTexture(tex);
    planes.push({ canvas, mesh, tex, mat });
  }

  let W = 0, H = 0;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2; camera.bottom = -H / 2;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  await warmUp(renderer, scene, camera);

  const vis = onScreen(section, '10% 0px');
  registerScene('gallery', section);
  const vel = velocityTracker(9);
  let v = 0;
  let shown = false;
  let t = 0;
  const setShown = (s) => {
    if (s === shown) return;
    shown = s;
    el.style.display = s ? 'block' : 'none';
    section.classList.toggle('is-gl', s); // hides the DOM tiles under the planes
  };
  setShown(false);

  const tick = (_time, deltaMs) => {
    const target = Math.max(-1, Math.min(1, vel() / 2600));
    if (!vis.visible) { setShown(false); v = target; return; }
    if (!sceneTurn('gallery')) return;
    setShown(true);
    const dt = Math.min(deltaMs / 1000, 0.05);
    t += dt;
    // spring toward the live velocity: snappy on the pull, a little overshoot on release
    v += (target - v) * (1 - Math.exp(-dt * 7));
    shared.uVel.value = v;
    shared.uTime.value = t;
    for (const p of planes) {
      const r = p.canvas.getBoundingClientRect();
      const off = r.bottom < -H * 0.2 || r.top > H * 1.2;
      p.mesh.visible = !off;
      if (off) continue;
      p.mesh.position.set(r.left + r.width / 2 - W / 2, H / 2 - (r.top + r.height / 2), 0);
      p.mesh.scale.set(r.width, r.height, 1);
    }
    renderer.render(scene, camera);
    if (isPrimary('gallery')) adapt();
  };
  const adapt = adaptiveResolution({ max: pixelRatio, min: lite ? quality.floor : 1, apply: (pr) => { renderer.setPixelRatio(pr); resize(); } });
  gsap.ticker.add(tick);

  return {
    /** for tests: the current smear amount, -1..1 */
    get velocity() { return v; },
    dispose() {
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', resize);
      vis.disconnect();
      section.classList.remove('is-gl');
      planes.forEach((p) => { p.tex.dispose(); p.mat.dispose(); });
      geo.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    },
  };
}
