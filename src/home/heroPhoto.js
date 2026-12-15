// Hero photo layer: the 1987 publicity photo of the original five (public domain,
// see src/data/credits.js) set into the smoky stage.
//
// The photo hangs on a plane fixed to the camera, between the stage's back layer
// (fog, amps, far embers) and its front layer (chrome title, mic stand, near
// embers, light cones). One fragment shader does the rest:
//   - colour: the photo's own, with a touch of contrast, a neutral vignette and grain;
//   - depth: a soft hand-drawn silhouette mask lifts the five off the red backdrop,
//     so the pointer shifts them a little against it (2.5D parallax), and the
//     backdrop turns half-transparent so the stage lights show through behind;
//   - light: a slow light sweep and a gentle flicker (one or two soft dips a
//     second at most, never a flash), plus film grain;
//   - smoke: a glowing ember and a curl of smoke on the one cigarette that is
//     really in the photo (in Steven Adler's hand, bottom left). Nothing is
//     painted onto anyone.
import * as THREE from 'three';

const PHOTO_W = 1920;
const PHOTO_H = 1440;
// lit end of the cigarette, in photo pixels (checked against the original)
const EMBER_PX = [455, 1428];

// Head-and-shoulder skyline of the five, in photo pixels: everything under this
// line is band, everything above it is backdrop. Blurred, so it only needs to be close.
const SKYLINE = [
  [0, 470], [120, 470], [175, 380], [205, 260], [250, 160], [310, 105], [370, 95], [430, 125], [470, 190], [490, 270],
  [520, 230], [570, 180], [640, 150], [720, 148], [790, 190], [835, 260], [860, 360], [880, 430],
  [905, 300], [915, 220], [945, 175], [1020, 165], [1105, 178], [1130, 230], [1140, 300],
  [1150, 200], [1195, 105], [1270, 55], [1370, 48], [1430, 90], [1460, 170],
  [1490, 140], [1560, 112], [1650, 108], [1760, 148], [1840, 228], [1890, 330], [1910, 470], [1920, 520],
];
// where each member stands (x in photo px) and how far forward (Axl is front and centre)
const DEPTHS = [[330, 0.62], [650, 0.78], [1020, 1.0], [1300, 0.8], [1640, 0.7]];

/** The silhouette as a texture: R = band mask, G = depth. */
function makeMaskTexture() {
  const s = 0.2;
  const c = document.createElement('canvas');
  c.width = PHOTO_W * s; c.height = PHOTO_H * s;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  // depth falls off between members; draw it as soft vertical bands of grey
  const depth = document.createElement('canvas');
  depth.width = c.width; depth.height = c.height;
  const dg = depth.getContext('2d');
  const grad = dg.createLinearGradient(0, 0, c.width, 0);
  DEPTHS.forEach(([x, d]) => { const v = Math.round(d * 255); grad.addColorStop(x / PHOTO_W, `rgb(0,${v},0)`); });
  dg.fillStyle = grad;
  dg.fillRect(0, 0, c.width, c.height);
  // mask: red = 255 under the skyline; green = depth
  g.filter = 'blur(5px)';
  g.beginPath();
  SKYLINE.forEach(([x, y], i) => (i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s)));
  g.lineTo(PHOTO_W * s, PHOTO_H * s); g.lineTo(0, PHOTO_H * s); g.closePath();
  g.fillStyle = '#f00';
  g.fill();
  g.filter = 'none';
  g.globalCompositeOperation = 'lighter';
  g.drawImage(depth, 0, 0); // adds depth into G
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

export function createBandPhoto({ src, reducedMotion = false, mobile = false }) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uMap: { value: null },
      uMask: { value: makeMaskTexture() },
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2() },
      uScroll: { value: 0 },
      uReveal: { value: 0 },
      uEmber: { value: new THREE.Vector2(EMBER_PX[0] / PHOTO_W, 1 - EMBER_PX[1] / PHOTO_H) },
      uAspect: { value: PHOTO_W / PHOTO_H },
      uMotion: { value: reducedMotion ? 0 : 1 },
      uFeather: { value: new THREE.Vector4(0.08, 0.08, 0.06, 0.0) }, // left, right, top, bottom
      uHot: { value: mobile ? 1.0 : 2.6 }, // ember brightness (HDR feeds the bloom on desktop)
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; uniform sampler2D uMask;
      uniform float uTime; uniform vec2 uPointer; uniform float uScroll; uniform float uReveal;
      uniform vec2 uEmber; uniform float uAspect; uniform float uMotion; uniform vec4 uFeather; uniform float uHot;
      varying vec2 vUv;

      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a*noise(p); p *= 2.02; a *= 0.5; } return v; }

      void main(){
        float t = uTime;
        // depth parallax: the band shifts against the backdrop with the pointer
        vec2 m0 = texture2D(uMask, vUv).rg;
        float depth = m0.r * m0.g;
        vec2 uv = vUv - uPointer * vec2(0.010, -0.007) * depth * uMotion;
        // scroll: a slow push-in on the band as the hero leaves
        uv = (uv - vec2(0.53, 0.62)) / (1.0 + uScroll * 0.10) + vec2(0.53, 0.62);
        vec2 m = texture2D(uMask, uv).rg;
        float band = m.r;

        // natural colour: the photo as it is, with a touch of contrast (no colour grade)
        vec3 src = texture2D(uMap, uv).rgb;            // linear (sRGB texture)
        vec3 p = sqrt(src);                             // ~perceptual
        p = clamp((p - 0.5) * 1.06 + 0.5, 0.0, 1.0);
        vec3 col = p * p * 0.78;                        // back to linear, kept under the bloom threshold

        // the backdrop sinks back so the stage shows through
        col *= mix(0.42, 1.0, band);

        // a light sweep across the five every ~9 s, plus a soft flicker
        float cycle = fract(t / 9.0);
        float sweepPos = mix(-0.4, 1.6, smoothstep(0.0, 0.45, cycle));
        float d = (uv.x * 0.85 + (1.0 - uv.y) * 0.35) - sweepPos;
        float sweep = exp(-d * d / 0.012) * smoothstep(0.0, 0.05, cycle) * (1.0 - smoothstep(0.4, 0.45, cycle));
        col += vec3(0.6) * sweep * 0.16 * (0.4 + 0.6 * band) * uMotion;
        float flick = 1.0 - 0.05 * uMotion * smoothstep(0.55, 1.0, noise(vec2(t * 1.6, 3.0)));
        col *= flick;

        // ember: a slow drag every few seconds, glowing hotter, then easing off
        vec2 pe = (uv - uEmber) * vec2(uAspect, 1.0);
        float drag = 0.65 + 0.35 * pow(0.5 + 0.5 * sin(t * 1.1), 3.0) * uMotion + 0.35 * (1.0 - uMotion);
        float core = exp(-dot(pe, pe) / 0.0000065);
        float halo = exp(-dot(pe, pe) / 0.00012);
        vec3 emberCol = vec3(1.0, 0.36, 0.08);

        // smoke: two thin filaments that curl, lean with the air, break up and fade
        float h = uv.y - uEmber.y;
        float sx = (uv.x - uEmber.x) * uAspect;
        float smoke = 0.0;
        for (int k = 0; k < 2; k++) {
          float fk = float(k), ph = fk * 2.3;
          float cx = sin(h * 22.0 - t * 1.6 + ph) * 0.010 * smoothstep(0.0, 0.08, h)
                   + sin(h * 8.0 - t * 0.7 + ph * 1.7) * 0.024 * smoothstep(0.02, 0.2, h)
                   + h * h * (0.5 + fk * 0.5);
          float w = 0.0022 + h * 0.045;
          float f = exp(-pow((sx - cx) / w, 2.0));
          float br = fbm(vec2(sx * 38.0, h * 13.0 - t * 0.9 + fk * 5.0));
          f *= smoothstep(0.30, 0.70, br + 0.3 - h * 0.9);
          smoke += f * (1.0 - smoothstep(0.04, 0.30, h)) * mix(1.0, 0.55, fk);
        }
        smoke = clamp(smoke, 0.0, 1.0) * smoothstep(0.0, 0.004, h);
        col = mix(col, vec3(0.40), smoke * 0.75);

        col += emberCol * (core * 1.4 + halo * 0.25) * drag * uHot;

        // a soft vignette, neutral
        vec2 vd = (vUv - 0.5) * vec2(1.0, 1.15);
        col *= 1.0 - 0.28 * smoothstep(0.25, 0.75, length(vd));

        // grain (stepped at 24 fps so it reads as film)
        float gt = floor(t * 24.0) * uMotion;
        col += (hash(vUv * vec2(1733.0, 977.0) + gt) - 0.5) * 0.06;

        // feather the edges into the stage; the bottom stays hard so the ember shows
        float a = smoothstep(0.0, uFeather.x, vUv.x) * smoothstep(0.0, uFeather.y, 1.0 - vUv.x);
        a *= smoothstep(0.0, uFeather.z, 1.0 - vUv.y) * (uFeather.w > 0.0 ? smoothstep(0.0, uFeather.w, vUv.y) : 1.0);
        a *= mix(0.62, 1.0, band);
        a *= uReveal;
        col *= 1.0 - uScroll * 0.55;
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  const DIST = 13; // from the camera: behind the title (≈12.2) and mic stand, in front of the amps

  const ready = new THREE.TextureLoader().loadAsync(src).then((tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    mat.uniforms.uMap.value = tex;
  });

  /** Fit the photo to the camera frame: full height on landscape, a centred crop on portrait. */
  function fit(camera) {
    const H = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const W = H * camera.aspect;
    const photoAspect = PHOTO_W / PHOTO_H;
    let h, x = 0, y;
    if (camera.aspect >= 1) {
      h = H * 0.97;
      if (h * photoAspect > W * 1.04) h = (W * 1.04) / photoAspect; // a bit of side crop at most
      y = -H / 2 + h / 2;
      mat.uniforms.uFeather.value.set(0.07, 0.07, 0.06, 0.0);
    } else {
      // portrait: high in the frame under the nav, sides cropped, centred on Axl;
      // the title sits below it (see stage.js)
      h = Math.min(H * 0.47, (W * 1.42) / photoAspect);
      x = (0.5 - 0.53) * h * photoAspect;
      y = H / 2 - H * 0.13 - h / 2;
      mat.uniforms.uFeather.value.set(0.0, 0.0, 0.08, 0.1);
    }
    mesh.scale.set(h * photoAspect, h, 1);
    mesh.position.set(x, y, -DIST);
    // where the photo sits on screen, as fractions of the canvas (for the face hotspots)
    const w = h * photoAspect;
    rect.left = (x - w / 2) / W + 0.5; rect.top = 0.5 - (y + h / 2) / H;
    rect.width = w / W; rect.height = h / H;
  }
  const rect = { left: 0, top: 0, width: 1, height: 1 };

  return {
    mesh, ready, fit, rect,
    update(t, pointer, scroll) {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uPointer.value.lerp(pointer, 0.06);
      mat.uniforms.uScroll.value = scroll;
    },
    reveal(v) { mat.uniforms.uReveal.value = v; },
    get revealValue() { return mat.uniforms.uReveal.value; },
  };
}
