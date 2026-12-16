// Post-processing: optional bloom + film grain/vignette. Phones skip the composer entirely.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const GrainShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAmount: { value: 0.07 }, uVignette: { value: 0.9 } },
  vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uAmount; uniform float uVignette; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float n = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 100.0) - 0.5;
      c.rgb += n * uAmount;
      vec2 d = vUv - 0.5;
      c.rgb *= mix(1.0, 1.0 - smoothstep(0.2, 0.85, length(d)), uVignette);
      gl_FragColor = c;
    }`,
};

// Bloom spreads a single NaN/Inf pixel across the frame, so sanitise its input first.
const SanitizeShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: GrainShader.vertexShader,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
      gl_FragColor = clamp(c, 0.0, 64.0);
    }`,
};

export function createPost(renderer, scene, camera, { bloom = true, strength = 0.9, radius = 0.6, threshold = 0.6 } = {}) {
  if (!bloom) {
    return { render: () => renderer.render(scene, camera), setSize() {}, tick() {}, dropBloom() {} };
  }
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const sanitize = new ShaderPass(SanitizeShader);
  composer.addPass(sanitize);
  const size = renderer.getSize(new THREE.Vector2());
  const bloomPass = new UnrealBloomPass(size, strength, radius, threshold);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  const grain = new ShaderPass(GrainShader);
  composer.addPass(grain);
  return {
    composer, bloomPass,
    render: () => composer.render(),
    setSize: (w, h) => composer.setSize(w, h),
    tick: (t) => { grain.uniforms.uTime.value = t; },
    /** weak GPUs: drop the bloom (and its NaN guard), keep the grade, grain and vignette */
    dropBloom() { composer.removePass(bloomPass); composer.removePass(sanitize); },
  };
}
