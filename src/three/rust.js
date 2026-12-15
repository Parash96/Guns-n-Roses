// Procedural rusted-chrome maps drawn on a canvas (no image assets shipped).
import * as THREE from 'three';
import { rng } from '../figures/kit.js';

export function rustMaps(size = 512) {
  const r = rng(42);
  const color = document.createElement('canvas');
  const rough = document.createElement('canvas');
  color.width = color.height = rough.width = rough.height = size;
  const c = color.getContext('2d');
  const g = rough.getContext('2d');
  c.fillStyle = '#c9c4bb'; c.fillRect(0, 0, size, size);   // chrome base
  g.fillStyle = '#2a2a2a'; g.fillRect(0, 0, size, size);   // low roughness
  // brushed streaks
  for (let i = 0; i < 260; i++) {
    const y = r() * size, a = 0.04 + r() * 0.06;
    c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(0, y, size, 1);
    g.fillStyle = `rgba(90,90,90,${a})`; g.fillRect(0, y, size, 1);
  }
  // rust blooms
  for (let i = 0; i < 140; i++) {
    const x = r() * size, y = r() * size, rad = 4 + r() ** 3 * 70;
    const hue = 12 + r() * 18;
    const grd = c.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `hsla(${hue},70%,${18 + r() * 14}%,${0.6 + r() * 0.35})`);
    grd.addColorStop(1, `hsla(${hue},60%,20%,0)`);
    c.fillStyle = grd; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
    const grr = g.createRadialGradient(x, y, 0, x, y, rad);
    grr.addColorStop(0, 'rgba(235,235,235,.95)'); grr.addColorStop(1, 'rgba(235,235,235,0)');
    g.fillStyle = grr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  // pitting
  for (let i = 0; i < 3000; i++) {
    const x = r() * size, y = r() * size;
    c.fillStyle = `rgba(40,18,10,${r() * 0.5})`; c.fillRect(x, y, 1.5, 1.5);
  }
  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(rough);
  for (const t of [map, roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.35, 0.35); }
  return { map, roughnessMap };
}
