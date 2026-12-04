import * as THREE from 'three';
import { rand } from './util.js';

function softTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Particles {
  constructor(scene) {
    this.scene = scene;
    this.tex = softTexture();
    this.pool = [];
    this.live = [];
  }

  spawn(o) {
    let s = this.pool.pop();
    if (!s) {
      s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false }));
      this.scene.add(s);
    }
    const blend = o.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    if (s.material.blending !== blend) {
      s.material.blending = blend;
      s.material.needsUpdate = true;
    }
    s.visible = true;
    s.material.color.set(o.color);
    s.position.copy(o.pos);
    s.userData = {
      vel: o.vel ? o.vel.clone() : new THREE.Vector3(),
      life: o.life,
      max: o.life,
      a: o.size,
      b: o.grow ?? o.size * 2,
      alpha: o.alpha ?? 1,
      drag: o.drag ?? 1,
      grav: o.grav ?? 0
    };
    s.scale.setScalar(o.size);
    s.material.opacity = o.alpha ?? 1;
    this.live.push(s);
  }

  update(dt) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const s = this.live[i];
      const u = s.userData;
      u.life -= dt;
      if (u.life <= 0) {
        s.visible = false;
        this.live.splice(i, 1);
        this.pool.push(s);
        continue;
      }
      const k = 1 - u.life / u.max;
      u.vel.multiplyScalar(Math.exp(-u.drag * dt));
      u.vel.y -= u.grav * dt;
      s.position.addScaledVector(u.vel, dt);
      s.scale.setScalar(u.a + (u.b - u.a) * k);
      s.material.opacity = u.alpha * (1 - k);
    }
  }

  puff(pos, color, size, spread, up, life, alpha) {
    this.spawn({
      pos: pos.clone().add(new THREE.Vector3(rand(-spread, spread), rand(0, spread * 0.5), rand(-spread, spread))),
      vel: new THREE.Vector3(rand(-1, 1), up, rand(-1, 1)),
      color, size, grow: size * 3, life, alpha: alpha ?? 0.6, drag: 1.5
    });
  }

  explosion(pos, scale) {
    const s = scale || 1;
    for (let i = 0; i < 14; i++) {
      this.spawn({
        pos, vel: new THREE.Vector3(rand(-1, 1), rand(0.2, 1.2), rand(-1, 1)).multiplyScalar(9 * s),
        color: i % 2 ? 0xffb703 : 0xff6b1a, size: 1.6 * s, grow: 4 * s, life: rand(0.25, 0.5), add: true, drag: 4
      });
    }
    for (let i = 0; i < 14; i++) {
      this.spawn({
        pos, vel: new THREE.Vector3(rand(-1, 1), rand(0.5, 1.5), rand(-1, 1)).multiplyScalar(4 * s),
        color: i % 3 ? 0x3d3a36 : 0x6b625a, size: 2 * s, grow: 7 * s, life: rand(1.2, 2.2), alpha: 0.75, drag: 1.2
      });
    }
    for (let i = 0; i < 10; i++) {
      this.spawn({
        pos, vel: new THREE.Vector3(rand(-1, 1), rand(1, 2), rand(-1, 1)).multiplyScalar(10 * s),
        color: 0xffd27a, size: 0.25 * s, grow: 0.1, life: rand(0.5, 0.9), add: true, drag: 0.5, grav: 22
      });
    }
  }

  dust(pos, color, n, size) {
    for (let i = 0; i < n; i++) this.puff(pos, color, size, size * 0.6, rand(1, 3), rand(0.8, 1.4), 0.45);
  }
}
