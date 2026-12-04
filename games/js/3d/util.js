import * as THREE from 'three';

export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function rand(a, b) { return a + Math.random() * (b - a); }
export function approach(v, target, rate, dt) { return v + (target - v) * Math.min(1, rate * dt); }
export function smooth(rate, dt) { return 1 - Math.exp(-rate * dt); }

export function angleDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function std(color, rough, metal, extra) {
  return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough ?? 0.8, metalness: metal ?? 0.1 }, extra || {}));
}

export function mesh(geo, mat, x, y, z, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

export function canvasTexture(w, h, paint, repeatX, repeatY) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (repeatX) t.repeat.set(repeatX, repeatY || repeatX);
  return t;
}

export function noise(g, w, h, colors, n, size) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[i % colors.length];
    const s = rand(size * 0.4, size);
    g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
}
