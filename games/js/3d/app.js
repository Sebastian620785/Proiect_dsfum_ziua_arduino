import * as THREE from 'three';
import { Controls } from './controls.js';
import { Tancuri } from './tancuri.js';
import { Curse3D } from './curse3d.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const controls = new Controls();
const ui = document.getElementById('ui');
const game = params.get('joc') === 'curse' ? new Curse3D(ui) : new Tancuri(ui);
window.game = game;
window.controls = controls;
document.title = game.title + ' · ZiuaPad';
document.getElementById('name').textContent = game.title;
const status = document.getElementById('status');

if (params.has('bot')) {
  game.setBot(1, true);
  if (params.get('bot') === '2') game.setBot(0, true);
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  for (const cam of game.cameras) {
    cam.aspect = innerWidth / 2 / innerHeight;
    cam.updateProjectionMatrix();
  }
}
addEventListener('resize', resize);
resize();

let leaving = false;
async function goMenu() {
  if (leaving) return;
  leaving = true;
  await controls.closeAll();
  location.href = 'index.html';
}

const backLink = document.getElementById('back') || document.querySelector('#topbar a');
if (backLink) {
  backLink.addEventListener('click', e => {
    e.preventDefault();
    goMenu();
  });
}
addEventListener('pagehide', () => {
  controls.closeAll();
});

document.getElementById('connect').addEventListener('click', e => {
  e.currentTarget.blur();
  controls.connect();
});
addEventListener('keydown', e => {
  if (e.code === 'Escape') {
    e.preventDefault();
    goMenu();
  }
  if (e.code === 'KeyB' && game.phase === 'select') game.setBot(1, !game.bot[1]);
});

const skip = Number(params.get('t')) || 0;
for (let i = 0; i < skip * 30; i++) {
  controls.update(1 / 30);
  game.update(1 / 30, controls.players);
}

let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  controls.update(dt);
  game.update(dt, controls.players);
  const w = innerWidth;
  const h = innerHeight;
  renderer.setScissorTest(true);
  game.cameras.forEach((cam, i) => {
    renderer.setViewport(i * w / 2, 0, w / 2, h);
    renderer.setScissor(i * w / 2, 0, w / 2, h);
    renderer.render(game.scene, cam);
  });
  status.textContent = controls.status();
});
