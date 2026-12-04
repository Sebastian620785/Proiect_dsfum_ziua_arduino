import * as THREE from 'three';
import { std, mesh, canvasTexture, noise, rand } from './util.js';

export function sky(scene, top, horizon, fogNear, fogFar) {
  scene.background = canvasTexture(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, top);
    gr.addColorStop(0.75, horizon);
    gr.addColorStop(1, horizon);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  scene.background.wrapS = scene.background.wrapT = THREE.ClampToEdgeWrapping;
  scene.fog = new THREE.Fog(horizon, fogNear, fogFar);
}

export function lights(scene, size, mapSize) {
  const hemi = new THREE.HemisphereLight(0xdcecff, 0x55603f, 1.3);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.8);
  sun.position.set(size * 0.6, size * 1.1, size * 0.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mapSize || 2048, mapSize || 2048);
  const c = sun.shadow.camera;
  c.left = -size;
  c.right = size;
  c.top = size;
  c.bottom = -size;
  c.near = 1;
  c.far = size * 4;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(hemi, sun, sun.target);
  return sun;
}

export function grassTexture(repeat) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#5f8f3a';
    g.fillRect(0, 0, w, h);
    noise(g, w, h, ['#6fa044', '#557f33', '#7aab4c', '#4c7430', '#8a9a4a'], 2600, 6);
  }, repeat);
}

export function dirtTexture(repeat) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#8a7a58';
    g.fillRect(0, 0, w, h);
    noise(g, w, h, ['#9a8963', '#7a6b4b', '#a89a72', '#6f6244', '#7f8a4c'], 3000, 7);
  }, repeat);
}

export function ground(scene, size, texture) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), std(0xffffff, 1, 0, { map: texture }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

const trunkMat = std(0x6b4a2f, 0.9);
const leafMats = [std(0x2f6b3a, 0.85), std(0x3d7d3f, 0.85), std(0x285a33, 0.85)];
const rockMat = std(0x8d8a84, 0.95, 0, { flatShading: true });

export function tree(parent, x, z, s) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  g.rotation.y = rand(0, 6);
  mesh(new THREE.CylinderGeometry(0.25, 0.4, 2.4, 6), trunkMat, 0, 1.2, 0, g);
  const leaf = leafMats[Math.floor(Math.random() * leafMats.length)];
  mesh(new THREE.ConeGeometry(2.2, 3.4, 7), leaf, 0, 3.4, 0, g);
  mesh(new THREE.ConeGeometry(1.7, 2.8, 7), leaf, 0, 4.9, 0, g);
  mesh(new THREE.ConeGeometry(1.1, 2.2, 7), leaf, 0, 6.2, 0, g);
  parent.add(g);
  return g;
}

export function forest(parent, spots) {
  const parts = [
    [new THREE.CylinderGeometry(0.25, 0.4, 2.4, 6), trunkMat, 1.2],
    [new THREE.ConeGeometry(2.2, 3.4, 7), leafMats[0], 3.4],
    [new THREE.ConeGeometry(1.7, 2.8, 7), leafMats[1], 4.9],
    [new THREE.ConeGeometry(1.1, 2.2, 7), leafMats[0], 6.2]
  ];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (const [geo, mat, y] of parts) {
    const inst = new THREE.InstancedMesh(geo, mat, spots.length);
    spots.forEach((p, i) => {
      q.setFromAxisAngle(up, p.r ?? i);
      m.compose(new THREE.Vector3(p.x, y * p.s, p.z), q, new THREE.Vector3(p.s, p.s, p.s));
      inst.setMatrixAt(i, m);
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    parent.add(inst);
  }
}

export function rock(parent, x, z, s) {
  const m = mesh(new THREE.DodecahedronGeometry(s, 0), rockMat, x, s * 0.45, z, parent);
  m.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
  m.scale.y = 0.7;
  return m;
}
