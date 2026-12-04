import * as THREE from 'three';
import { Match, PLAYER_COLORS } from './match.js';
import { Particles } from './fx.js';
import { sky, lights, ground, grassTexture, forest } from './world.js';
import { std, mesh, canvasTexture, noise, clamp, rand, approach, smooth, angleDiff } from './util.js';

const LAPS = 2;
const N = 1000;
const ROAD = 7;
const CURB = 8.4;
const WALL = 16;
const TRACK = [
  [0, -90], [70, -95], [120, -70], [128, -20], [95, 10], [110, 55], [75, 95], [10, 85],
  [-35, 100], [-100, 80], [-125, 25], [-90, -5], [-115, -55], [-65, -92]
].map(([x, z]) => new THREE.Vector3(x * 1.5, 0, z * 1.5));

const CARS = [
  { name: 'Fulger', cls: 'Super sport', color: 0xe63946, desc: 'Motor foarte puternic. Accelerează primul, dar alunecă în viraje.', power: 9, aero: 6, grip: 5, weight: 5 },
  { name: 'Săgeata', cls: 'Aerodinamică', color: 0x2f7bff, desc: 'Taie aerul cel mai bine: cea mai mare viteză maximă.', power: 6, aero: 9, grip: 6, weight: 4 },
  { name: 'Tunet', cls: 'Muscle car', color: 0x2d3142, desc: 'Grea și puternică. Pe cine lovește, îl împinge de pe pistă.', power: 8, aero: 4, grip: 6, weight: 9 },
  { name: 'Viespea', cls: 'Ușoară și agilă', color: 0xffbe0b, desc: 'Aderență maximă: ia virajele strâns, fără să frâneze mult.', power: 5, aero: 6, grip: 9, weight: 3 }
];

for (const c of CARS) {
  c.mass = 900 + c.weight * 90;
  c.accel = (c.power * 0.9 + 2.5) * 1300 / c.mass;
  c.vmax = 38 + c.aero * 2.6 + c.power * 1.4;
  c.k = c.accel / (c.vmax * c.vmax);
  c.gripRate = 2.5 + c.grip * 0.55;
  c.steer = 1.25 + c.grip * 0.07;
  let v = 0;
  let t = 0;
  while (v < 27.78 && t < 20) {
    v += (c.accel - c.k * v * v) * 0.01;
    t += 0.01;
  }
  c.stats = { 'Putere': c.power, 'Aerodinamică': c.aero, 'Aderență': c.grip, 'Greutate': c.weight };
  c.extra = 'Viteză maximă ≈ ' + Math.round(c.vmax * 3.6) + ' km/h · 0–100 km/h în ' + t.toFixed(1) + ' s · ' + c.mass + ' kg';
}

function buildCar(def) {
  const paint = new THREE.MeshPhysicalMaterial({ color: def.color, metalness: 0.15, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
  const black = std(0x15171a, 0.6, 0.3);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x1b2b3d, metalness: 0.3, roughness: 0.08, clearcoat: 1 });
  const rim = std(0xc9ccd1, 0.25, 0.9);
  const head = std(0xffffff, 0.2, 0, { emissive: 0xfff2c0, emissiveIntensity: 1.4 });
  const tail = std(0x550000, 0.3, 0, { emissive: 0xff2020, emissiveIntensity: 0.6 });
  const stripe = std(0xffffff, 0.4, 0.1);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  mesh(new THREE.BoxGeometry(2, 0.5, 4.5), paint, 0, 0.55, 0, body);
  mesh(new THREE.BoxGeometry(1.96, 0.3, 1.4), paint, 0, 0.78, 1.45, body).rotation.x = 0.12;
  mesh(new THREE.BoxGeometry(1.96, 0.32, 1.0), paint, 0, 0.82, -1.7, body);
  mesh(new THREE.BoxGeometry(1.7, 0.5, 1.9), glass, 0, 1.05, -0.25, body);
  mesh(new THREE.BoxGeometry(1.5, 0.07, 1.3), paint, 0, 1.32, -0.3, body);
  mesh(new THREE.BoxGeometry(2.06, 0.18, 3.0), black, 0, 0.34, 0, body);
  mesh(new THREE.BoxGeometry(2.1, 0.08, 0.4), black, 0, 0.32, 2.22, body);
  mesh(new THREE.BoxGeometry(0.36, 0.02, 4.0), stripe, 0, 0.95, 0.2, body).castShadow = false;
  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.08, 0.35, 0.12), black, s * 0.6, 1.05, -2.0, body);
    mesh(new THREE.BoxGeometry(0.45, 0.12, 0.06), head, s * 0.65, 0.72, 2.26, body);
    mesh(new THREE.BoxGeometry(0.5, 0.12, 0.06), tail, s * 0.62, 0.76, -2.26, body);
    mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), rim, s * 0.4, 0.38, -2.3, body).rotation.x = Math.PI / 2;
    mesh(new THREE.BoxGeometry(0.15, 0.1, 0.25), black, s * 1.05, 1.0, 0.65, body);
  }
  mesh(new THREE.BoxGeometry(2.05, 0.06, 0.5), paint, 0, 1.25, -2.05, body);

  const wheels = [];
  const steer = [];
  const tire = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 18);
  const hub = new THREE.CylinderGeometry(0.28, 0.28, 0.36, 10);
  for (const [x, z, front] of [[-0.98, 1.4, true], [0.98, 1.4, true], [-0.98, -1.45, false], [0.98, -1.45, false]]) {
    const holder = new THREE.Group();
    holder.position.set(x, 0.42, z);
    root.add(holder);
    const spin = new THREE.Group();
    holder.add(spin);
    mesh(tire, black, 0, 0, 0, spin).rotation.z = Math.PI / 2;
    mesh(hub, rim, 0, 0, 0, spin).rotation.z = Math.PI / 2;
    mesh(new THREE.BoxGeometry(0.38, 0.5, 0.08), rim, 0, 0, 0, spin);
    wheels.push(spin);
    if (front) steer.push(holder);
  }
  const exhaust = new THREE.Object3D();
  exhaust.position.set(0, 0.4, -2.5);
  root.add(exhaust);
  return { root, body, wheels, steer, exhaust, tail };
}

function banner(text, bg, fg, w, h) {
  return canvasTexture(512, 128 * h / w * 4, (g, cw, ch) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = fg;
    let size = Math.floor(ch * 0.6);
    g.font = '900 ' + size + 'px "Segoe UI Black", "Arial Black", sans-serif';
    const tw = g.measureText(text).width;
    if (tw > cw * 0.92) size = Math.floor(size * cw * 0.92 / tw);
    g.font = '900 ' + size + 'px "Segoe UI Black", "Arial Black", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, cw / 2, ch / 2 + 4);
  });
}

function ribbon(pts, normals, a, b, y0, y1, vScale) {
  const pos = [];
  const uv = [];
  const idx = [];
  let dist = 0;
  for (let i = 0; i <= N; i++) {
    const p = pts[i % N];
    const n = normals[i % N];
    if (i > 0) dist += p.distanceTo(pts[i - 1]);
    pos.push(p.x + n.x * a, y0, p.z + n.z * a, p.x + n.x * b, y1, p.z + n.z * b);
    uv.push(0, dist / vScale, 1, dist / vScale);
    if (i < N) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export class Curse3D extends Match {
  constructor(ui) {
    super(ui, CARS, { choose: 'Alege mașina' });
    this.title = 'Curse 3D';
    this.scene = new THREE.Scene();
    sky(this.scene, '#4f86c6', '#f3d9b8', 160, 520);
    lights(this.scene, 210, 4096);
    ground(this.scene, 1400, grassTexture(180));
    this.fx = new Particles(this.scene);
    this.buildTrack();
    this.cameras = [0, 1].map(() => new THREE.PerspectiveCamera(62, 1, 0.1, 900));
    this.cars = [0, 1].map(i => ({ i, model: null, def: null, camPos: new THREE.Vector3(), camLook: new THREE.Vector3(), camInit: false }));
    this.t = 0;
    this.hud = null;
    this.begin();
  }

  buildTrack() {
    const curve = new THREE.CatmullRomCurve3(TRACK, true, 'centripetal');
    this.pts = curve.getSpacedPoints(N).slice(0, N);
    this.tangents = this.pts.map((p, i) => this.pts[(i + 1) % N].clone().sub(this.pts[(i + N - 1) % N]).normalize());
    this.normals = this.tangents.map(t => new THREE.Vector3(t.z, 0, -t.x));

    const asphalt = canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#3d4047';
      g.fillRect(0, 0, w, h);
      noise(g, w, h, ['#464a52', '#363940', '#4d5058', '#2f3237'], 4000, 3);
      g.fillStyle = '#f2f2f2';
      g.fillRect(10, 0, 7, h);
      g.fillRect(w - 17, 0, 7, h);
      g.fillRect(w / 2 - 3, 0, 6, h / 2);
    });
    const road = new THREE.Mesh(ribbon(this.pts, this.normals, ROAD, -ROAD, 0.03, 0.03, 14), std(0xffffff, 0.85, 0.05, { map: asphalt, side: THREE.DoubleSide }));
    road.receiveShadow = true;
    this.scene.add(road);

    const curbTex = canvasTexture(16, 64, (g, w, h) => {
      g.fillStyle = '#e63946';
      g.fillRect(0, 0, w, h / 2);
      g.fillStyle = '#f5f5f5';
      g.fillRect(0, h / 2, w, h / 2);
    });
    const curbMat = std(0xffffff, 0.7, 0, { map: curbTex, side: THREE.DoubleSide });
    for (const [a, b] of [[CURB, ROAD], [-ROAD, -CURB]]) {
      const c = new THREE.Mesh(ribbon(this.pts, this.normals, a, b, 0.05, 0.05, 4), curbMat);
      c.receiveShadow = true;
      this.scene.add(c);
    }

    const railTex = canvasTexture(64, 16, (g, w, h) => {
      g.fillStyle = '#f5f5f5';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f7bff';
      g.fillRect(0, 0, w / 2, h);
    });
    const railMat = std(0xffffff, 0.6, 0.2, { map: railTex, side: THREE.DoubleSide });
    for (const s of [1, -1]) {
      const pos = [];
      const uv = [];
      const idx = [];
      let dist = 0;
      for (let i = 0; i <= N; i++) {
        const p = this.pts[i % N];
        const n = this.normals[i % N];
        if (i > 0) dist += p.distanceTo(this.pts[i - 1]);
        const x = p.x + n.x * (WALL + 1) * s;
        const z = p.z + n.z * (WALL + 1) * s;
        pos.push(x, 0, z, x, 1.1, z);
        uv.push(dist / 6, 0, dist / 6, 1);
        if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const rail = new THREE.Mesh(g, railMat);
      rail.castShadow = true;
      rail.receiveShadow = true;
      this.scene.add(rail);
    }

    const p0 = this.pts[0];
    const yaw0 = Math.atan2(this.tangents[0].x, this.tangents[0].z);
    const start = new THREE.Group();
    start.position.copy(p0);
    start.rotation.y = yaw0;
    this.scene.add(start);
    const checker = canvasTexture(128, 16, (g, w, h) => {
      for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 2; y++) {
          g.fillStyle = (x + y) % 2 ? '#111' : '#fff';
          g.fillRect(x * 8, y * 8, 8, 8);
        }
      }
    });
    const line = new THREE.Mesh(new THREE.PlaneGeometry(ROAD * 2, 1.8), std(0xffffff, 0.8, 0, { map: checker }));
    line.rotation.x = -Math.PI / 2;
    line.position.y = 0.06;
    line.receiveShadow = true;
    start.add(line);
    const post = std(0x2d3142, 0.5, 0.6);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.6, 7.5, 0.6), post, s * (ROAD + 2.5), 3.75, 0, start);
    const sign = mesh(new THREE.BoxGeometry(ROAD * 2 + 6, 1.8, 0.4), std(0xffffff, 0.5, 0, { map: banner('ZIUA ARDUINO · START', '#2d3142', '#ffd23f', 20, 1.8) }), 0, 7.2, 0, start);
    sign.castShadow = true;

    const stand = new THREE.Group();
    const sp = this.pts[30];
    const sn = this.normals[30];
    stand.position.set(sp.x - sn.x * 30, 0, sp.z - sn.z * 30);
    stand.rotation.y = Math.atan2(this.tangents[30].x, this.tangents[30].z) - Math.PI / 2;
    this.scene.add(stand);
    const concrete = std(0xb9bcc2, 0.9);
    for (let k = 0; k < 5; k++) mesh(new THREE.BoxGeometry(36, 1, 2.2), concrete, 0, 0.5 + k, -k * 2.2, stand);
    mesh(new THREE.BoxGeometry(38, 0.3, 13), std(0x2f7bff, 0.6, 0.2), 0, 8.5, -4.5, stand);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.4, 8.5, 0.4), post, s * 18, 4.25, -10, stand);
    const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.8, 0.4), std(0xffffff, 0.8), 220);
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    const palette = [0xe63946, 0xffbe0b, 0x2f7bff, 0x2ec4b6, 0xffffff, 0x8b5cf6, 0xf15bb5];
    for (let k = 0; k < 220; k++) {
      const row = k % 5;
      m.makeTranslation(rand(-17, 17), 1.4 + row, -row * 2.2 + rand(-0.5, 0.3));
      crowd.setMatrixAt(k, m);
      crowd.setColorAt(k, col.setHex(palette[k % palette.length]));
    }
    crowd.castShadow = true;
    stand.add(crowd);
    this.crowd = crowd;

    const ads = ['ZIUA ARDUINO', 'ZiuaPad', 'ESP32 + BLE', 'FACULTATEA DE INFORMATICĂ'];
    const adColors = [['#e63946', '#fff'], ['#ffbe0b', '#1d2b53'], ['#2f7bff', '#fff'], ['#2ec4b6', '#1d2b53']];
    [180, 380, 560, 760].forEach((i, k) => {
      const p = this.pts[i];
      const n = this.normals[i];
      const s = k % 2 ? 1 : -1;
      const b = mesh(new THREE.BoxGeometry(14, 3.2, 0.3), std(0xffffff, 0.6, 0, { map: banner(ads[k], adColors[k][0], adColors[k][1], 14, 3.2) }), p.x + n.x * (WALL + 4) * s, 2.6, p.z + n.z * (WALL + 4) * s, this.scene);
      b.rotation.y = Math.atan2(this.tangents[i].x, this.tangents[i].z) + Math.PI / 2 * s;
    });

    const spots = [];
    let tries = 0;
    while (spots.length < 420 && tries++ < 5000) {
      const x = rand(-330, 330);
      const z = rand(-330, 330);
      let near = 1e9;
      for (let i = 0; i < N; i += 10) near = Math.min(near, Math.hypot(this.pts[i].x - x, this.pts[i].z - z));
      if (near > WALL + 10 && Math.hypot(x - stand.position.x, z - stand.position.z) > 30) spots.push({ x, z, s: rand(1, 2), r: rand(0, 6) });
    }
    forest(this.scene, spots);
    const hillMat = std(0x6f8f62, 1, 0, { flatShading: true });
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2;
      const h = new THREE.Mesh(new THREE.ConeGeometry(rand(70, 120), rand(40, 70), 6), hillMat);
      h.position.set(Math.cos(a) * 470, 12, Math.sin(a) * 470);
      this.scene.add(h);
    }
  }

  onChoose(i, def) {
    const c = this.cars[i];
    if (c.model) this.scene.remove(c.model.root);
    c.def = def;
    c.model = buildCar(def);
    this.scene.add(c.model.root);
    this.place(c);
  }

  place(c) {
    const gi = N - 14 - c.i * 6;
    const p = this.pts[gi];
    const n = this.normals[gi];
    const side = c.i === 0 ? 3.3 : -3.3;
    Object.assign(c, {
      x: p.x + n.x * side, z: p.z + n.z * side, h: Math.atan2(this.tangents[gi].x, this.tangents[gi].z),
      vx: 0, vz: 0, idx: gi, lap: -1, d: side, slip: 0, offroad: false, nitro: 1, nitroT: 0,
      shake: 0, msg: '', msgC: '#fff', msgT: 0, hitT: 0, time: 0, done: false, stuck: 0, unstick: 0, steerVis: 0, smokeT: 0
    });
    c.camH = c.h;
    c.model.root.position.set(c.x, 0, c.z);
    c.model.root.rotation.y = c.h;
  }

  startRound() {
    this.cars.forEach(c => this.place(c));
    this.raceTime = 0;
  }

  resetRound() {
    this.startRound();
  }

  say(c, text, color) {
    c.msg = text;
    c.msgC = color;
    c.msgT = 1.6;
  }

  update(dt, players) {
    const inp = this.inputs(players);
    this.stepPhase(dt, inp);
    this.t += dt;
    const playing = this.phase === 'play';
    if (playing) this.raceTime += dt;
    this.cars.forEach((c, i) => this.updateCar(c, playing && !c.done ? inp[i] : null, dt));
    this.collideCars();
    this.fx.update(dt);
    this.cars.forEach((c, i) => this.updateCamera(c, this.cameras[i], dt));
    if (this.hud && this.phase !== 'select') this.updateHud(inp);
  }

  locate(c) {
    let best = 1e18;
    let bi = c.idx;
    for (let k = -30; k <= 60; k++) {
      const i = (c.idx + k + N) % N;
      const p = this.pts[i];
      const dd = (p.x - c.x) ** 2 + (p.z - c.z) ** 2;
      if (dd < best) {
        best = dd;
        bi = i;
      }
    }
    const prev = c.idx;
    c.idx = bi;
    if (prev > N * 0.8 && bi < N * 0.2) c.lap++;
    else if (prev < N * 0.2 && bi > N * 0.8) c.lap--;
    const p = this.pts[bi];
    const n = this.normals[bi];
    c.d = (c.x - p.x) * n.x + (c.z - p.z) * n.z;
  }

  updateCar(c, inp, dt) {
    const d = c.def;
    const m = c.model;
    c.msgT -= dt;
    c.hitT -= dt;
    c.shake = Math.max(0, c.shake - dt * 2);
    let fx = Math.sin(c.h);
    let fz = Math.cos(c.h);
    let along = c.vx * fx + c.vz * fz;
    let thr = inp ? Math.max(0, inp.y) : 0;
    let brk = inp ? Math.max(0, -inp.y) : 0;
    let steer = inp ? inp.x : 0;
    if (c.unstick > 0) {
      c.unstick -= dt;
      thr = 0;
      brk = 1;
      steer = -steer;
    }

    if (inp && inp.fire && c.nitro >= 1) {
      c.nitroT = 2.2;
      c.nitro = 0;
      this.say(c, 'NITRO!', '#8ecbff');
    }
    c.nitroT = Math.max(0, c.nitroT - dt);
    if (c.nitroT === 0) c.nitro = Math.min(1, c.nitro + dt / 7);
    const boost = c.nitroT > 0;

    let a = thr * d.accel * (boost ? 1.45 : 1);
    if (brk > 0) a -= along > 1 ? brk * 16 : brk * 5;
    c.vx += fx * a * dt;
    c.vz += fz * a * dt;
    const sp = Math.hypot(c.vx, c.vz);
    const damp = d.k * sp * (boost ? 0.85 : 1) + 0.08 + (c.offroad ? 1.4 : 0);
    const f = Math.exp(-damp * dt);
    c.vx *= f;
    c.vz *= f;

    along = c.vx * fx + c.vz * fz;
    const omega = steer * d.steer * clamp(Math.abs(along) / 8, 0, 1) / (1 + Math.abs(along) / 90) * (along < -0.5 ? -1 : 1);
    c.h -= omega * dt;
    fx = Math.sin(c.h);
    fz = Math.cos(c.h);
    along = c.vx * fx + c.vz * fz;
    const lat = c.vx * fz - c.vz * fx;
    const newLat = lat * Math.exp(-d.gripRate * (c.offroad ? 0.5 : 1) * dt);
    c.vx = fx * along + fz * newLat;
    c.vz = fz * along - fx * newLat;
    c.slip = lat;
    c.x += c.vx * dt;
    c.z += c.vz * dt;

    const lapBefore = c.lap;
    this.locate(c);
    if (c.lap > lapBefore && this.phase === 'play') {
      if (c.lap >= LAPS && !c.done) {
        c.done = true;
        c.time = this.raceTime;
        if (this.phase === 'play') this.finish(c.i, 'Timp: ' + this.fmt(c.time) + ' · mașina ' + c.def.name);
      } else if (c.lap === LAPS - 1 && c.lap > 0) {
        this.say(c, 'ULTIMUL TUR!', '#ffd23f');
      }
    }
    c.offroad = Math.abs(c.d) > CURB;
    if (Math.abs(c.d) > WALL) {
      const n = this.normals[c.idx];
      const s = Math.sign(c.d);
      const over = Math.abs(c.d) - WALL;
      c.x -= n.x * s * over;
      c.z -= n.z * s * over;
      const vn = c.vx * n.x + c.vz * n.z;
      if (vn * s > 0) {
        c.vx -= n.x * vn * 1.4;
        c.vz -= n.z * vn * 1.4;
        if (Math.abs(vn) > 6) {
          c.shake = Math.min(1, Math.abs(vn) / 20);
          c.hitT = 0.3;
          this.sparks(new THREE.Vector3(c.x + n.x * s, 0.6, c.z + n.z * s));
        }
      }
      c.vx *= 0.98;
      c.vz *= 0.98;
    }

    if (inp && thr > 0.3 && sp < 1.5) c.stuck += dt;
    else c.stuck = 0;
    if (c.stuck > 1.5) {
      c.unstick = 1;
      c.stuck = 0;
    }

    m.root.position.set(c.x, 0, c.z);
    m.root.rotation.y = c.h;
    m.body.rotation.z = approach(m.body.rotation.z, clamp(lat * 0.012, -0.08, 0.08), 8, dt);
    m.body.rotation.x = approach(m.body.rotation.x, clamp(-(a / 30), -0.04, 0.05), 6, dt);
    c.steerVis = approach(c.steerVis, -steer * 0.45, 10, dt);
    for (const s of m.steer) s.rotation.y = c.steerVis;
    for (const w of m.wheels) w.rotation.x += along * dt / 0.42;
    m.tail.emissiveIntensity = brk > 0.2 ? 3 : 0.6;

    const back = new THREE.Vector3();
    if (boost) {
      m.exhaust.getWorldPosition(back);
      for (let k = 0; k < 2; k++) {
        this.fx.spawn({ pos: back, vel: new THREE.Vector3(-fx * 12 + rand(-1, 1), rand(0, 1), -fz * 12 + rand(-1, 1)), color: k ? 0x6fb7ff : 0xffa64d, size: 0.7, grow: 0.2, life: 0.22, add: true, drag: 3 });
      }
    }
    c.smokeT -= dt;
    if (c.smokeT <= 0 && sp > 8 && (Math.abs(lat) > 4 || c.offroad)) {
      c.smokeT = 0.05;
      m.exhaust.getWorldPosition(back);
      for (const s of [-1, 1]) {
        const p = new THREE.Vector3(back.x + fz * s, 0.3, back.z - fx * s);
        if (c.offroad) this.fx.puff(p, 0x9c8a5e, 0.9, 0.3, 1.5, 1, 0.45);
        else this.fx.puff(p, 0xd9d9d9, 0.8, 0.3, 1, 1.2, 0.35);
      }
    }
  }

  sparks(p) {
    for (let k = 0; k < 10; k++) {
      this.fx.spawn({ pos: p, vel: new THREE.Vector3(rand(-1, 1), rand(0.3, 1), rand(-1, 1)).multiplyScalar(10), color: 0xffd27a, size: 0.25, grow: 0.05, life: 0.4, add: true, grav: 18, drag: 1 });
    }
  }

  collideCars() {
    const [a, b] = this.cars;
    if (!a.def || !b.def) return;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const d = Math.hypot(dx, dz);
    if (d >= 3.4 || d < 1e-3) return;
    const nx = dx / d;
    const nz = dz / d;
    const ma = a.def.mass;
    const mb = b.def.mass;
    const push = 3.4 - d;
    a.x -= nx * push * mb / (ma + mb);
    a.z -= nz * push * mb / (ma + mb);
    b.x += nx * push * ma / (ma + mb);
    b.z += nz * push * ma / (ma + mb);
    const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rv < 0) {
      const j = -1.3 * rv / (1 / ma + 1 / mb);
      a.vx -= j * nx / ma;
      a.vz -= j * nz / ma;
      b.vx += j * nx / mb;
      b.vz += j * nz / mb;
      if (-rv > 3) {
        this.sparks(new THREE.Vector3(a.x + nx * 1.7, 0.7, a.z + nz * 1.7));
        a.shake = b.shake = Math.min(1, -rv / 15);
        a.hitT = b.hitT = 0.3;
      }
    }
  }

  updateCamera(c, cam, dt) {
    const sp = Math.hypot(c.vx, c.vz);
    let pos;
    let look;
    if (this.phase === 'select') {
      const a = this.t * 0.45 + c.i * Math.PI;
      pos = new THREE.Vector3(c.x + Math.sin(a) * 8, 2.4, c.z + Math.cos(a) * 8);
      look = new THREE.Vector3(c.x, -1.6, c.z);
    } else {
      c.camH += angleDiff(c.h, c.camH) * smooth(5, dt);
      const dist = 6.5 + sp * 0.03;
      pos = new THREE.Vector3(c.x - Math.sin(c.camH) * dist, 2.6 + sp * 0.008, c.z - Math.cos(c.camH) * dist);
      look = new THREE.Vector3(c.x + Math.sin(c.camH) * 5, 1.1, c.z + Math.cos(c.camH) * 5);
    }
    if (!c.camInit) {
      c.camPos.copy(pos);
      c.camLook.copy(look);
      c.camInit = true;
    }
    c.camPos.lerp(pos, smooth(this.phase === 'select' ? 3 : 10, dt));
    c.camLook.lerp(look, smooth(12, dt));
    cam.position.copy(c.camPos);
    if (c.shake > 0) cam.position.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(c.shake * 0.25));
    cam.lookAt(c.camLook);
    const fov = this.phase === 'select' ? 55 : clamp(62 + sp * 0.35 + (c.nitroT > 0 ? 8 : 0), 62, 95);
    if (Math.abs(cam.fov - fov) > 0.05) {
      cam.fov = approach(cam.fov, fov, 3, dt);
      cam.updateProjectionMatrix();
    }
  }

  botInput(i) {
    const c = this.cars[i];
    const near = this.pts[(c.idx + 16) % N];
    const far = this.pts[(c.idx + 45) % N];
    const off = angleDiff(Math.atan2(near.x - c.x, near.z - c.z), c.h);
    const off2 = angleDiff(Math.atan2(far.x - c.x, far.z - c.z), c.h);
    const sp = Math.hypot(c.vx, c.vz);
    return {
      x: clamp(-off * 2.4, -1, 1),
      y: Math.abs(off2) > 0.45 && sp > 34 ? -0.5 : 1,
      fire: Math.abs(off2) < 0.08 && c.nitro >= 1
    };
  }

  fmt(t) {
    const m = Math.floor(t / 60);
    const s = (t - m * 60).toFixed(1).padStart(4, '0');
    return m + ':' + s;
  }

  progress(c) {
    return c.lap * N + c.idx;
  }

  buildHud() {
    this.hud = this.halves.map((h, i) => {
      const c = this.cars[i];
      h.innerHTML =
        '<div class="hud" style="--c:' + PLAYER_COLORS[i] + '">' +
        '<div class="hitflash"></div>' +
        '<div class="top"><span class="ptag">' + (this.bot[i] ? 'CALCULATOR' : 'JUCĂTOR ' + (i + 1)) + ' · ' + c.def.name + '</span><span class="lap"></span></div>' +
        '<div class="msg"></div>' +
        '<div class="bottom">' +
        '<div class="bar nitro"><label>Nitro</label><b><i></i></b><em></em></div>' +
        '<div class="src"></div></div>' +
        '<div class="speed"><strong>0</strong><span>km/h</span></div></div>';
      const q = sel => h.querySelector(sel);
      return { flash: q('.hitflash'), lap: q('.lap'), msg: q('.msg'), nitro: q('.nitro i'), nitroV: q('.nitro em'), src: q('.src'), speed: q('.speed strong') };
    });
  }

  updateHud(inp) {
    const lead = this.progress(this.cars[0]) >= this.progress(this.cars[1]) ? 0 : 1;
    this.cars.forEach((c, i) => {
      const h = this.hud[i];
      const lap = clamp(c.lap + 1, 1, LAPS);
      h.lap.textContent = 'Tur ' + lap + ' / ' + LAPS + ' · Locul ' + (lead === i ? 1 : 2) + ' · ' + this.fmt(this.raceTime || 0);
      h.speed.textContent = Math.round(Math.hypot(c.vx, c.vz) * 3.6);
      h.nitro.style.width = (c.nitroT > 0 ? c.nitroT / 2.2 : c.nitro) * 100 + '%';
      h.nitroV.textContent = c.nitroT > 0 ? 'ACTIV' : c.nitro >= 1 ? 'GATA' : Math.round(c.nitro * 100) + '%';
      h.flash.style.opacity = Math.max(0, c.hitT / 0.3) * 0.6;
      h.msg.textContent = c.msgT > 0 ? c.msg : '';
      h.msg.style.color = c.msgC;
      h.msg.style.opacity = clamp(c.msgT * 2, 0, 1);
      h.src.textContent = 'Control: ' + inp[i].source + ' · FOC = nitro';
    });
  }
}
