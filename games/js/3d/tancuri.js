import * as THREE from 'three';
import { Match, PLAYER_COLORS } from './match.js';
import { Particles } from './fx.js';
import { sky, lights, ground, grassTexture, dirtTexture, tree, forest, rock } from './world.js';
import { std, mesh, clamp, rand, approach, smooth, angleDiff } from './util.js';

const KILLS = 3;
const LIMIT = 86;
const SPAWNS = [{ x: 0, z: -72, yaw: 0 }, { x: 0, z: 72, yaw: Math.PI }];
const CAMO = [0x6b6f3a, 0x4e5b52];
const BARREL_RADIUS = 14;
const BARREL_DMG = 55;
const BARREL_RESPAWN = 20;

const BARREL_SPOTS = [
  { x: 11.5, z: -42 }, { x: -11.5, z: 42 },
  { x: -22, z: -22 }, { x: 22, z: 22 },
  { x: 24, z: -14 }, { x: -24, z: 14 },
  { x: -49, z: -46 }, { x: 49, z: 46 }
];

const PICKUP_SPOTS = [
  { x: 0, z: -22 }, { x: 0, z: 22 },
  { x: -18, z: 0 }, { x: 18, z: 0 },
  { x: -42, z: -10 }, { x: 42, z: 10 },
  { x: 38, z: -20 }, { x: -38, z: 20 },
  { x: -26, z: -56 }, { x: 26, z: 56 }
];

const PICKUP_TYPES = [
  { id: 'repair', label: 'Reparație', color: 0x38ff7a, hex: '#38ff7a' },
  { id: 'shield', label: 'Scut', color: 0x38e8ff, hex: '#38e8ff' },
  { id: 'turbo', label: 'Turbo', color: 0xffa62b, hex: '#ffb703' },
  { id: 'rapid', label: 'Foc Rapid', color: 0xff4d5a, hex: '#ff595e' }
];

const TANKS = [
  {
    name: 'Lince', cls: 'Tanc ușor', desc: 'Rapid și agil. Lovește des, dar rezistă puțin.',
    speed: 15, turn: 1.7, turretSpeed: 2.4, hp: 100, dmg: 26, reload: 1.5, scale: 0.85, barrel: 3.4,
    stats: { 'Viteză': 9, 'Blindaj': 3, 'Putere de foc': 4, 'Reîncărcare': 9 }
  },
  {
    name: 'Bizon', cls: 'Tanc mediu', desc: 'Echilibrat. Bun la toate.',
    speed: 11, turn: 1.25, turretSpeed: 1.7, hp: 150, dmg: 38, reload: 2.2, scale: 1, barrel: 4,
    stats: { 'Viteză': 6, 'Blindaj': 6, 'Putere de foc': 6, 'Reîncărcare': 6 }
  },
  {
    name: 'Mamut', cls: 'Tanc greu', desc: 'Lent, dar foarte blindat. O lovitură face mult rău.',
    speed: 7.5, turn: 0.85, turretSpeed: 1.05, hp: 230, dmg: 56, reload: 3.2, scale: 1.18, barrel: 4.6,
    stats: { 'Viteză': 3, 'Blindaj': 9, 'Putere de foc': 9, 'Reîncărcare': 3 }
  }
];

const OBSTACLES = [
  { type: 'house', x: -30, z: -22, w: 10, d: 8, h: 5 },
  { type: 'house', x: 42, z: -38, w: 8, d: 11, h: 4.5 },
  { type: 'wall', x: 0, z: -42, w: 18, d: 1.6, h: 2.3 },
  { type: 'wall', x: -56, z: -50, w: 1.6, d: 16, h: 2.3 },
  { type: 'wall', x: 24, z: -10, w: 13, d: 1.6, h: 2.3 },
  { type: 'rock', x: -12, z: -57, r: 3 },
  { type: 'rock', x: 57, z: -12, r: 4 },
  { type: 'rock', x: -62, z: -14, r: 3.5 },
  { type: 'tree', x: -22, z: -72, r: 1.2 },
  { type: 'tree', x: -27, z: -67, r: 1.2 },
  { type: 'tree', x: 34, z: -62, r: 1.2 },
  { type: 'tree', x: 66, z: -60, r: 1.2 },
  { type: 'tree', x: 70, z: -36, r: 1.2 },
  { type: 'tree', x: -45, z: -32, r: 1.2 }
];

function buildTank(def, player) {
  const s = def.scale;
  const main = std(CAMO[player], 0.75, 0.3);
  const mark = std(new THREE.Color(PLAYER_COLORS[player]), 0.55, 0.1);
  const dark = std(0x262624, 0.92, 0.2);
  const metal = std(0x3c3f3b, 0.55, 0.6);
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const body = new THREE.Group();
  body.scale.setScalar(s);
  root.add(body);
  const wheels = [];

  for (const side of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.95, 0.95, 6.3), dark, side * 1.7, 0.52, 0, body);
    mesh(new THREE.BoxGeometry(1.15, 0.1, 6.6), main, side * 1.7, 1.06, 0, body);
    for (let k = 0; k < 6; k++) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 2.2, 0.48, -2.6 + k * 1.04);
      body.add(pivot);
      const w = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 14), metal, 0, 0, 0, pivot);
      w.rotation.z = Math.PI / 2;
      mesh(new THREE.BoxGeometry(0.16, 0.12, 0.5), dark, side * 0.02, 0, 0, pivot);
      wheels.push(pivot);
    }
  }
  mesh(new THREE.BoxGeometry(2.5, 0.75, 5.6), main, 0, 0.95, -0.1, body);
  const glacis = mesh(new THREE.BoxGeometry(2.5, 0.14, 1.5), main, 0, 1.05, 2.85, body);
  glacis.rotation.x = 0.6;
  mesh(new THREE.BoxGeometry(2.7, 0.35, 4.4), main, 0, 1.45, -0.4, body);
  mesh(new THREE.BoxGeometry(2.0, 0.06, 1.4), dark, 0, 1.64, -1.9, body);
  for (const side of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 8), metal, side * 0.8, 1.2, -3.0, body).rotation.x = Math.PI / 2;
    mesh(new THREE.BoxGeometry(0.3, 0.15, 0.15), std(0xfff3c4, 0.3, 0, { emissive: 0x5a5030 }), side * 1.0, 1.35, 2.62, body);
  }

  const turret = new THREE.Group();
  turret.position.set(0, 1.62 * s, -0.3 * s);
  turret.scale.setScalar(s);
  root.add(turret);
  const shell = mesh(new THREE.CylinderGeometry(1.15, 1.4, 0.8, 8), main, 0, 0.4, 0, turret);
  shell.rotation.y = Math.PI / 8;
  const band = mesh(new THREE.CylinderGeometry(1.31, 1.34, 0.18, 8), mark, 0, 0.36, 0, turret);
  band.rotation.y = Math.PI / 8;
  mesh(new THREE.BoxGeometry(1.25, 0.7, 0.6), main, 0, 0.42, 1.25, turret);
  mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.32, 10), main, -0.45, 0.95, -0.3, turret);
  mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 10), dark, -0.45, 1.12, -0.3, turret);
  mesh(new THREE.BoxGeometry(1.8, 0.45, 0.55), main, 0, 0.4, -1.45, turret);
  mesh(new THREE.CylinderGeometry(0.02, 0.025, 2.6, 4), dark, 0.6, 1.9, -1.2, turret);
  const flag = mesh(new THREE.BoxGeometry(0.02, 0.3, 0.45), mark, 0.6, 3.0, -1.42, turret);
  flag.castShadow = false;

  const gun = new THREE.Group();
  gun.position.set(0, 0.45, 1.5);
  turret.add(gun);
  const barrel = mesh(new THREE.CylinderGeometry(0.11, 0.15, def.barrel, 10), metal, 0, 0, def.barrel / 2, gun);
  barrel.rotation.x = Math.PI / 2;
  const brake = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.45, 10), metal, 0, 0, def.barrel, gun);
  brake.rotation.x = Math.PI / 2;
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0, def.barrel + 0.35);
  gun.add(muzzle);

  const shieldGeo = new THREE.SphereGeometry(3.4 * s, 20, 14);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x38e8ff, transparent: true, opacity: 0.26,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  const shield = new THREE.Mesh(shieldGeo, shieldMat);
  shield.position.set(0, 1.55 * s, 0);
  shield.scale.set(0.86, 0.72, 1.18);
  shield.visible = false;
  root.add(shield);

  [main, mark].forEach(m => { m.userData.base = m.color.clone(); });
  return { root, turret, gun, gunZ: 1.5, muzzle, wheels, shield, mats: [main, mark], turretPos: turret.position.clone() };
}

function buildBarrel() {
  const g = new THREE.Group();
  const red = std(0xd62828, 0.45, 0.35, { emissive: 0x2a0505 });
  const dark = std(0x232528, 0.7, 0.5);
  const hazard = std(0xffd23f, 0.45, 0.1, { emissive: 0x423000 });
  const cap = std(0xff595e, 0.3, 0.2, { emissive: 0xff2a2a, emissiveIntensity: 0.9 });
  mesh(new THREE.CylinderGeometry(0.92, 0.92, 2.35, 14), red, 0, 1.18, 0, g);
  mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.12, 14), dark, 0, 0.55, 0, g);
  mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.12, 14), dark, 0, 1.8, 0, g);
  mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.36, 14), hazard, 0, 1.18, 0, g);
  mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.08, 14), dark, 0, 2.36, 0, g);
  mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10), cap, 0, 2.44, 0, g);
  return g;
}

function buildPickupMesh(type) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.4, 24),
    new THREE.MeshBasicMaterial({
      color: type.color, transparent: true, opacity: 0.45,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  group.add(ring);

  const spinner = new THREE.Group();
  spinner.position.y = 1.65;
  group.add(spinner);

  if (type.id === 'repair') {
    const boxMat = std(0x22c55e, 0.3, 0.2, { emissive: 0x16a34a, emissiveIntensity: 0.7, transparent: true, opacity: 0.9 });
    const crossMat = std(0xffffff, 0.2, 0.1, { emissive: 0xc8ffd8, emissiveIntensity: 0.85 });
    mesh(new THREE.BoxGeometry(1.45, 1.45, 1.45), boxMat, 0, 0, 0, spinner);
    mesh(new THREE.BoxGeometry(1.62, 0.4, 0.4), crossMat, 0, 0, 0, spinner);
    mesh(new THREE.BoxGeometry(0.4, 1.62, 0.4), crossMat, 0, 0, 0, spinner);
    mesh(new THREE.BoxGeometry(0.4, 0.4, 1.62), crossMat, 0, 0, 0, spinner);
  } else if (type.id === 'shield') {
    const sphMat = std(0x38e8ff, 0.15, 0.1, { emissive: 0x00b4d8, emissiveIntensity: 0.9, transparent: true, opacity: 0.68 });
    mesh(new THREE.IcosahedronGeometry(0.95, 1), sphMat, 0, 0, 0, spinner);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: 0xd0fbff }));
    spinner.add(core);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.07, 8, 24), new THREE.MeshBasicMaterial({ color: 0x72efdd }));
    halo.rotation.x = Math.PI / 2.6;
    spinner.add(halo);
  } else if (type.id === 'turbo') {
    const diaMat = std(0xff9f1c, 0.25, 0.4, { emissive: 0xff6b00, emissiveIntensity: 0.85 });
    const dia = mesh(new THREE.OctahedronGeometry(0.95, 0), diaMat, 0, 0, 0, spinner);
    dia.scale.set(0.85, 1.3, 0.85);
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.07, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    orbit.rotation.x = Math.PI / 3;
    spinner.add(orbit);
  } else {
    const crateMat = std(0xe63946, 0.35, 0.3, { emissive: 0xb91c1c, emissiveIntensity: 0.8 });
    const brassMat = std(0xffd166, 0.3, 0.7, { emissive: 0x7a5200, emissiveIntensity: 0.5 });
    mesh(new THREE.BoxGeometry(1.7, 1.05, 1.15), crateMat, 0, -0.1, 0, spinner);
    mesh(new THREE.BoxGeometry(1.76, 0.18, 1.2), brassMat, 0, -0.1, 0, spinner);
    for (const ox of [-0.45, 0, 0.45]) {
      mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.58, 8), brassMat, ox, 0.65, 0, spinner);
    }
  }
  return { group, spinner, ring };
}

export class Tancuri extends Match {
  constructor(ui) {
    super(ui, TANKS, { choose: 'Alege tancul' });
    this.title = 'Tancuri';
    this.scene = new THREE.Scene();
    sky(this.scene, '#6c9fd0', '#dfe6e0', 110, 330);
    lights(this.scene, 110, 4096);
    ground(this.scene, 800, grassTexture(120));
    this.fx = new Particles(this.scene);
    this.obstacles = [];
    this.barrels = [];
    this.pickups = [];
    this.shockwaves = [];
    this.pickupTimer = 3;
    this.boomLight = new THREE.PointLight(0xff7722, 0, 55, 1.5);
    this.scene.add(this.boomLight);
    this.buildArena();
    this.cameras = [0, 1].map(() => new THREE.PerspectiveCamera(62, 1, 0.1, 700));
    this.shellGeo = new THREE.SphereGeometry(0.22, 8, 6);
    this.shellMat = new THREE.MeshBasicMaterial({ color: 0xffe08a });
    this.tanks = [0, 1].map(i => {
      const light = new THREE.PointLight(0xffa040, 0, 30, 2);
      this.scene.add(light);
      return { i, model: null, def: null, light, camPos: new THREE.Vector3(), camLook: new THREE.Vector3(), camInit: false };
    });
    this.shells = [];
    this.t = 0;
    this.hud = null;
    this.begin();
  }

  buildArena() {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(LIMIT * 2 + 4, LIMIT * 2 + 4), std(0xffffff, 1, 0, { map: dirtTexture(14) }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.02;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const stone = std(0x9a948a, 0.95);
    const plaster = std(0xd9c9a3, 0.9);
    const roof = std(0x9b3d2e, 0.8);
    const glass = std(0x2b3440, 0.3, 0.4);
    const L = LIMIT + 2;
    for (const [x, z, w, d] of [[0, -L, L * 2 + 4, 2], [0, L, L * 2 + 4, 2], [-L, 0, 2, L * 2], [L, 0, 2, L * 2]]) {
      mesh(new THREE.BoxGeometry(w, 2.6, d), stone, x, 1.3, z, this.scene);
    }

    const all = [];
    for (const o of OBSTACLES) {
      all.push(o);
      all.push(Object.assign({}, o, { x: -o.x, z: -o.z }));
    }
    all.push({ type: 'rock', x: 0, z: 0, r: 5 });
    all.push({ type: 'rock', x: 6, z: 3, r: 2.5 });
    all.push({ type: 'rock', x: -6, z: -3, r: 2.5 });

    for (const o of all) {
      if (o.type === 'house') {
        mesh(new THREE.BoxGeometry(o.w, o.h, o.d), plaster, o.x, o.h / 2, o.z, this.scene);
        const r = mesh(new THREE.ConeGeometry(Math.SQRT1_2, 3, 4), roof, o.x, o.h + 1.5, o.z, this.scene);
        r.rotation.y = Math.PI / 4;
        r.scale.set(o.w + 1, 1, o.d + 1);
        for (const side of [-1, 1]) {
          mesh(new THREE.BoxGeometry(1.2, 1.2, 0.1), glass, o.x + side * o.w * 0.25, o.h * 0.6, o.z + o.d / 2 + 0.03, this.scene);
          mesh(new THREE.BoxGeometry(1.2, 1.2, 0.1), glass, o.x + side * o.w * 0.25, o.h * 0.6, o.z - o.d / 2 - 0.03, this.scene);
        }
        this.obstacles.push({ type: 'box', x: o.x, z: o.z, hw: o.w / 2, hd: o.d / 2, h: o.h + 2 });
      } else if (o.type === 'wall') {
        mesh(new THREE.BoxGeometry(o.w, o.h, o.d), stone, o.x, o.h / 2, o.z, this.scene);
        this.obstacles.push({ type: 'box', x: o.x, z: o.z, hw: o.w / 2, hd: o.d / 2, h: o.h });
      } else if (o.type === 'rock') {
        rock(this.scene, o.x, o.z, o.r);
        this.obstacles.push({ type: 'circle', x: o.x, z: o.z, r: o.r * 0.9, h: o.r * 1.2 });
      } else {
        tree(this.scene, o.x, o.z, rand(0.9, 1.2));
        this.obstacles.push({ type: 'circle', x: o.x, z: o.z, r: o.r, h: 9 });
      }
    }

    const spots = [];
    for (let i = 0; i < 260; i++) {
      const a = rand(0, Math.PI * 2);
      const d = rand(LIMIT + 8, LIMIT + 90);
      spots.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: rand(1, 1.9) });
    }
    forest(this.scene, spots);
    const hillMat = std(0x5d7a55, 1, 0, { flatShading: true });
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2;
      const h = new THREE.Mesh(new THREE.ConeGeometry(rand(40, 70), rand(25, 45), 6), hillMat);
      h.position.set(Math.cos(a) * 290, 8, Math.sin(a) * 290);
      this.scene.add(h);
    }

    for (const sp of BARREL_SPOTS) {
      const bm = buildBarrel();
      bm.position.set(sp.x, 0, sp.z);
      this.scene.add(bm);
      this.barrels.push({ x: sp.x, z: sp.z, mesh: bm, alive: true, respawn: 0, fuse: 0, fuseOwner: null });
    }
  }

  onChoose(i, def) {
    const t = this.tanks[i];
    if (t.model) this.scene.remove(t.model.root);
    t.def = def;
    t.model = buildTank(def, i);
    this.scene.add(t.model.root);
    this.place(t);
  }

  place(t) {
    const sp = SPAWNS[t.i];
    Object.assign(t, {
      x: sp.x, z: sp.z, yaw: sp.yaw, speed: 0, turret: 0, hp: t.def.hp, reload: 1, alive: true, respawn: 0,
      shake: 0, pitch: 0, dustT: 0, msg: '', msgC: '#fff', msgT: 0, hitT: 0, stuck: 0, unstick: 0, flying: null,
      shield: false, turboT: 0, rapidT: 0
    });
    const m = t.model;
    m.mats.forEach(mat => mat.color.copy(mat.userData.base));
    if (m.shield) m.shield.visible = false;
    if (m.turret.parent !== m.root) m.root.add(m.turret);
    m.turret.position.copy(m.turretPos);
    m.turret.rotation.set(0, 0, 0);
    m.root.position.set(t.x, 0, t.z);
    m.root.rotation.set(0, t.yaw, 0);
  }

  startRound() {
    this.tanks.forEach(t => {
      t.kills = 0;
      this.place(t);
    });
    this.shells.forEach(s => this.scene.remove(s.mesh));
    this.shells = [];
    this.pickups.forEach(pk => this.scene.remove(pk.group));
    this.pickups = [];
    this.pickupTimer = 3;
    this.shockwaves.forEach(sw => {
      this.scene.remove(sw.mesh);
      sw.mesh.geometry.dispose();
      sw.mesh.material.dispose();
    });
    this.shockwaves = [];
    this.barrels.forEach(b => {
      b.alive = true;
      b.respawn = 0;
      b.fuse = 0;
      b.fuseOwner = null;
      b.mesh.visible = true;
    });
  }

  resetRound() {
    this.startRound();
  }

  say(t, text, color) {
    t.msg = text;
    t.msgC = color;
    t.msgT = 1.6;
  }

  update(dt, players) {
    const inp = this.inputs(players);
    this.stepPhase(dt, inp);
    this.t += dt;
    this.boomLight.intensity = Math.max(0, this.boomLight.intensity - dt * 750);
    const playing = this.phase === 'play';
    this.tanks.forEach((t, i) => this.updateTank(t, playing ? inp[i] : null, dt));
    this.updateShells(dt);
    this.updateBarrels(dt);
    this.updatePickups(dt);
    this.updateShockwaves(dt);
    this.collideTanks();
    this.fx.update(dt);
    this.tanks.forEach((t, i) => this.updateCamera(t, this.cameras[i], dt));
    if (this.hud && this.phase !== 'select') this.updateHud(inp);
  }

  updateTank(t, inp, dt) {
    const d = t.def;
    const m = t.model;
    t.reload = Math.max(0, t.reload - dt);
    t.shake = Math.max(0, t.shake - dt * 2);
    t.msgT -= dt;
    t.hitT -= dt;
    t.turboT = Math.max(0, t.turboT - dt);
    t.rapidT = Math.max(0, t.rapidT - dt);
    t.light.intensity = Math.max(0, t.light.intensity - dt * 400);
    if (m.shield) {
      m.shield.visible = t.alive && t.shield;
      if (m.shield.visible) {
        m.shield.rotation.y += dt * 1.2;
        m.shield.material.opacity = 0.22 + Math.sin(this.t * 6) * 0.08;
      }
    }

    if (!t.alive) {
      t.respawn -= dt;
      const p = new THREE.Vector3(t.x, 2.2 * d.scale, t.z);
      if (Math.random() < dt * 14) this.fx.puff(p, 0x2a2622, 1.4, 0.8, 4, 3, 0.75);
      if (Math.random() < dt * 8) this.fx.spawn({ pos: p, vel: new THREE.Vector3(rand(-1, 1), 3, rand(-1, 1)), color: 0xff7b1a, size: 1.4, grow: 0.3, life: 0.5, add: true });
      if (t.flying) {
        const tu = m.turret;
        tu.position.addScaledVector(t.flying.vel, dt);
        t.flying.vel.y -= 22 * dt;
        tu.rotation.x += t.flying.spin * dt;
        tu.rotation.z += t.flying.spin * 0.6 * dt;
        if (tu.position.y < 0.7) {
          tu.position.y = 0.7;
          t.flying = null;
          this.fx.dust(tu.position, 0x9a8a68, 6, 1.2);
        }
      }
      if (t.respawn <= 0 && this.phase === 'play') {
        this.place(t);
        this.say(t, 'Înapoi în luptă!', '#ffffff');
      }
      return;
    }

    const x = inp ? inp.x : 0;
    const y = inp ? inp.y : 0;
    const px = t.x;
    const pz = t.z;
    const speedMult = t.turboT > 0 ? 1.45 : 1;
    t.speed = approach(t.speed, y * d.speed * speedMult, y === 0 ? 3 : 1.4, dt);
    t.yaw -= x * d.turn * speedMult * dt;
    const fx = Math.sin(t.yaw);
    const fz = Math.cos(t.yaw);
    t.x += fx * t.speed * dt;
    t.z += fz * t.speed * dt;
    this.collideStatic(t);

    const moved = Math.hypot(t.x - px, t.z - pz) / Math.max(dt, 1e-4);
    if (Math.abs(y) > 0.3 && moved < 1.2) t.stuck += dt;
    else t.stuck = 0;
    if (t.stuck > 1.2) {
      t.unstick = 1.3;
      t.stuck = 0;
    }
    t.unstick = Math.max(0, t.unstick - dt);

    const e = this.tanks[1 - t.i];
    let want = 0;
    if (e.alive) {
      const off = angleDiff(Math.atan2(e.x - t.x, e.z - t.z), t.yaw);
      if (Math.abs(off) < 0.7) want = off;
    }
    const step = d.turretSpeed * dt;
    t.turret += clamp(angleDiff(want, t.turret), -step, step);

    if (inp && inp.fire && t.reload <= 0) this.fire(t);

    t.pitch = approach(t.pitch, 0, 6, dt);
    m.root.position.set(t.x, 0, t.z);
    m.root.rotation.y = t.yaw;
    m.root.rotation.x = t.pitch;
    m.turret.rotation.y = t.turret;
    m.gun.position.z = approach(m.gun.position.z, m.gunZ, 7, dt);
    for (const w of m.wheels) w.rotation.x += t.speed * dt / 0.42;

    if (Math.abs(t.speed) > 2) {
      t.dustT -= dt;
      if (t.dustT <= 0) {
        t.dustT = t.turboT > 0 ? 0.045 : 0.07;
        const back = -Math.sign(t.speed) * 3 * d.scale;
        for (const side of [-1, 1]) {
          const p = new THREE.Vector3(t.x + fx * back + fz * side * 1.7 * d.scale, 0.3, t.z + fz * back - fx * side * 1.7 * d.scale);
          if (t.turboT > 0) {
            this.fx.spawn({ pos: p, vel: new THREE.Vector3(-fx * 4 + rand(-1, 1), rand(0.5, 1.5), -fz * 4 + rand(-1, 1)), color: 0xffa62b, size: 0.9, grow: 0.2, life: 0.25, add: true });
          } else {
            this.fx.puff(p, 0xb5a27a, 0.8, 0.4, 1.2, 1.2, 0.35);
          }
        }
      }
    }
  }

  fire(t) {
    const d = t.def;
    const m = t.model;
    t.reload = t.rapidT > 0 ? d.reload * 0.5 : d.reload;
    const p = new THREE.Vector3();
    m.muzzle.getWorldPosition(p);
    const a = t.yaw + t.turret;
    const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)).normalize();
    const shell = new THREE.Mesh(this.shellGeo, this.shellMat);
    shell.position.copy(p);
    this.scene.add(shell);
    this.shells.push({ mesh: shell, vel: dir.clone().multiplyScalar(95), owner: t.i, dmg: d.dmg, life: 3 });

    m.gun.position.z = m.gunZ - 0.7;
    t.pitch = -0.05;
    t.shake = 0.55;
    t.light.position.copy(p);
    t.light.intensity = 120;
    for (let k = 0; k < 8; k++) {
      this.fx.spawn({ pos: p, vel: dir.clone().multiplyScalar(rand(4, 14)).add(new THREE.Vector3(rand(-2, 2), rand(-1, 2), rand(-2, 2))), color: k % 2 ? 0xffd166 : 0xff8c2a, size: 1.1, grow: 2.2, life: 0.18, add: true, drag: 6 });
    }
    for (let k = 0; k < 7; k++) {
      this.fx.spawn({ pos: p, vel: dir.clone().multiplyScalar(rand(2, 7)).add(new THREE.Vector3(rand(-2, 2), rand(0, 2), rand(-2, 2))), color: 0xbdb6aa, size: 1.2, grow: 5, life: rand(1, 1.8), alpha: 0.5, drag: 2 });
    }
    this.fx.dust(new THREE.Vector3(t.x + dir.x * 3, 0.2, t.z + dir.z * 3), 0xb5a27a, 5, 1.4);
  }

  updateShells(dt) {
    for (let k = this.shells.length - 1; k >= 0; k--) {
      const s = this.shells[k];
      s.life -= dt;
      s.vel.y -= 1.2 * dt;
      let hit = false;
      for (let j = 0; j < 4 && !hit; j++) {
        s.mesh.position.addScaledVector(s.vel, dt / 4);
        hit = this.shellHit(s);
      }
      this.fx.spawn({ pos: s.mesh.position, color: 0xffc46b, size: 0.45, grow: 0.1, life: 0.12, add: true });
      if (hit || s.life <= 0) {
        this.scene.remove(s.mesh);
        this.shells.splice(k, 1);
      }
    }
  }

  shellHit(s) {
    const p = s.mesh.position;
    const e = this.tanks[1 - s.owner];
    if (e.alive) {
      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const c = Math.cos(e.yaw);
      const sn = Math.sin(e.yaw);
      const lz = dx * sn + dz * c;
      const lx = dx * c - dz * sn;
      const k = e.def.scale;
      if (Math.abs(lx) < 2 * k && Math.abs(lz) < 3.2 * k && p.y < 2.8 * k) {
        this.hitTank(e, s, p);
        return true;
      }
    }
    for (const b of this.barrels) {
      if (b.alive && Math.hypot(p.x - b.x, p.z - b.z) < 1.5 && p.y < 2.8) {
        this.detonateBarrel(b, s.owner);
        return true;
      }
    }
    if (p.y <= 0.05) {
      this.fx.explosion(p, 0.6);
      this.fx.dust(p, 0x8f7d5a, 8, 1.6);
      return true;
    }
    for (const o of this.obstacles) {
      const inside = o.type === 'box'
        ? Math.abs(p.x - o.x) < o.hw && Math.abs(p.z - o.z) < o.hd && p.y < o.h
        : Math.hypot(p.x - o.x, p.z - o.z) < o.r && p.y < o.h;
      if (inside) {
        this.fx.explosion(p, 0.7);
        return true;
      }
    }
    if ((Math.abs(p.x) > LIMIT + 1 || Math.abs(p.z) > LIMIT + 1) && p.y < 2.6) {
      this.fx.explosion(p, 0.7);
      return true;
    }
    return false;
  }

  hitTank(e, shell, p) {
    const shooter = this.tanks[shell.owner];
    if (e.shield) {
      this.breakShield(e, 'SCUTUL A BLOCAT LOVITURA!');
      this.say(shooter, 'BLOCAT DE SCUT!', '#38e8ff');
      return;
    }
    const vx = shell.vel.x;
    const vz = shell.vel.z;
    const len = Math.hypot(vx, vz);
    const dot = -(vx * Math.sin(e.yaw) + vz * Math.cos(e.yaw)) / len;
    let mult = 1;
    let where = 'LATERAL';
    if (dot > 0.6) {
      mult = 0.6;
      where = 'ÎN FAȚĂ';
    } else if (dot < -0.6) {
      mult = 1.5;
      where = 'ÎN SPATE';
    }
    if (dot > 0.6 && Math.random() < 0.18) {
      for (let k = 0; k < 12; k++) {
        this.fx.spawn({ pos: p, vel: new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1)).multiplyScalar(14), color: 0xfff1a8, size: 0.3, grow: 0.1, life: 0.4, add: true, grav: 20, drag: 1 });
      }
      this.say(shooter, 'RICOȘEU! Blindajul din față e gros', '#ffd23f');
      this.say(e, 'Ai scăpat! Proiectilul a ricoșat', '#ffffff');
      return;
    }
    const dmg = Math.round(shell.dmg * mult * rand(0.85, 1.15));
    e.hp -= dmg;
    e.hitT = 0.45;
    e.shake = 1;
    this.fx.explosion(p, 0.9);
    this.say(shooter, 'LOVIT ' + where + ' · −' + dmg, '#7cfc8a');
    this.say(e, 'Ai fost lovit! −' + dmg, '#ff6b6b');
    if (e.hp <= 0) this.destroy(e, shooter);
  }

  destroy(e, shooter) {
    e.alive = false;
    e.hp = 0;
    e.respawn = 4;
    e.speed = 0;
    e.shield = false;
    e.turboT = 0;
    e.rapidT = 0;
    if (e.model && e.model.shield) e.model.shield.visible = false;
    shooter.kills++;
    const m = e.model;
    const p = new THREE.Vector3(e.x, 1.5, e.z);
    this.fx.explosion(p, 2);
    this.fx.explosion(p.clone().setY(3), 1.4);
    m.mats.forEach(mat => mat.color.setHex(0x26221f));
    this.scene.attach(m.turret);
    e.flying = { vel: new THREE.Vector3(rand(-4, 4), 13, rand(-4, 4)), spin: rand(-4, 4) };
    this.say(shooter, 'TANC DISTRUS!', '#7cfc8a');
    this.say(e, 'Tancul tău a fost distrus…', '#ff6b6b');
    if (shooter.kills >= KILLS && this.phase === 'play') {
      this.finish(shooter.i, 'Scor ' + this.tanks[0].kills + ' – ' + this.tanks[1].kills);
    }
  }

  collideStatic(t) {
    const r = 2.6 * t.def.scale;
    for (const o of this.obstacles) {
      if (o.type === 'box') {
        const cx = clamp(t.x, o.x - o.hw, o.x + o.hw);
        const cz = clamp(t.z, o.z - o.hd, o.z + o.hd);
        const dx = t.x - cx;
        const dz = t.z - cz;
        const d = Math.hypot(dx, dz);
        if (d < r && d > 1e-4) {
          t.x = cx + dx / d * r;
          t.z = cz + dz / d * r;
          t.speed *= 0.9;
        }
      } else {
        const dx = t.x - o.x;
        const dz = t.z - o.z;
        const d = Math.hypot(dx, dz);
        const min = r + o.r;
        if (d < min && d > 1e-4) {
          t.x = o.x + dx / d * min;
          t.z = o.z + dz / d * min;
          t.speed *= 0.9;
        }
      }
    }
    for (const b of this.barrels) {
      if (!b.alive) continue;
      const dx = t.x - b.x;
      const dz = t.z - b.z;
      const d = Math.hypot(dx, dz);
      const min = r + 1.0;
      if (d < min && d > 1e-4) {
        t.x = b.x + dx / d * min;
        t.z = b.z + dz / d * min;
        t.speed *= 0.9;
      }
    }
    t.x = clamp(t.x, -LIMIT + r, LIMIT - r);
    t.z = clamp(t.z, -LIMIT + r, LIMIT - r);
  }

  breakShield(t, msg) {
    t.shield = false;
    if (t.model && t.model.shield) t.model.shield.visible = false;
    t.shake = Math.max(t.shake, 0.55);
    const p = new THREE.Vector3(t.x, 1.8 * t.def.scale, t.z);
    for (let k = 0; k < 18; k++) {
      this.fx.spawn({
        pos: p, vel: new THREE.Vector3(rand(-1, 1), rand(0.1, 1), rand(-1, 1)).multiplyScalar(11),
        color: k % 2 ? 0x38e8ff : 0xcaf0f8, size: 0.7, grow: 0.1, life: 0.45, add: true, drag: 3
      });
    }
    this.spawnShockwave(p, 5.5, 0x38e8ff);
    this.say(t, msg, '#38e8ff');
  }

  spawnShockwave(pos, maxRadius, color) {
    const meshRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 1.0, 32),
      new THREE.MeshBasicMaterial({
        color: color || 0xff9e2c, transparent: true, opacity: 0.9,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    meshRing.rotation.x = -Math.PI / 2;
    meshRing.position.set(pos.x, 0.3, pos.z);
    this.scene.add(meshRing);
    this.shockwaves.push({ mesh: meshRing, life: 0.55, maxLife: 0.55, maxRadius });
  }

  updateShockwaves(dt) {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const k = 1 - sw.life / sw.maxLife;
      const radius = 1 + (sw.maxRadius - 1) * (1 - (1 - k) * (1 - k));
      sw.mesh.scale.setScalar(radius);
      sw.mesh.material.opacity = 0.9 * (1 - k);
    }
  }

  updateBarrels(dt) {
    for (const b of this.barrels) {
      if (!b.alive) {
        b.respawn -= dt;
        if (b.respawn <= 0 && this.phase === 'play') {
          const blocked = this.tanks.some(t => t.def && Math.hypot(t.x - b.x, t.z - b.z) < 5.5);
          if (!blocked) {
            b.alive = true;
            b.fuse = 0;
            b.mesh.visible = true;
            this.fx.dust(new THREE.Vector3(b.x, 0.4, b.z), 0xffb703, 5, 1.0);
          }
        }
      } else if (b.fuse > 0) {
        b.fuse -= dt;
        if (b.fuse <= 0) this.detonateBarrel(b, b.fuseOwner);
      }
    }
  }

  detonateBarrel(b, attackerIdx) {
    if (!b.alive) return;
    b.alive = false;
    b.fuse = 0;
    b.respawn = BARREL_RESPAWN;
    b.mesh.visible = false;

    const pos = new THREE.Vector3(b.x, 1.2, b.z);
    this.fx.explosion(pos, 1.9);
    for (let k = 0; k < 12; k++) {
      this.fx.spawn({
        pos, vel: new THREE.Vector3(rand(-1, 1), rand(0.3, 1.4), rand(-1, 1)).multiplyScalar(14),
        color: k % 2 ? 0xff5400 : 0xffe066, size: 2.8, grow: 8.5, life: rand(0.35, 0.55), add: true, drag: 3.5
      });
    }
    for (let k = 0; k < 10; k++) {
      this.fx.spawn({
        pos, vel: new THREE.Vector3(rand(-1, 1), rand(0.6, 1.6), rand(-1, 1)).multiplyScalar(6),
        color: k % 2 ? 0x2b2623 : 0x4f4640, size: 3.0, grow: 10, life: rand(1.4, 2.3), alpha: 0.8, drag: 1.1
      });
    }
    this.spawnShockwave(pos, BARREL_RADIUS, 0xff8c2a);
    this.boomLight.position.set(b.x, 4, b.z);
    this.boomLight.intensity = 350;

    for (const other of this.barrels) {
      if (other.alive && other.fuse <= 0 && Math.hypot(other.x - b.x, other.z - b.z) < BARREL_RADIUS) {
        other.fuse = 0.16;
        other.fuseOwner = attackerIdx;
      }
    }

    for (const t of this.tanks) {
      if (!t.alive || !t.def) continue;
      const dx = t.x - b.x;
      const dz = t.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d < BARREL_RADIUS) {
        const nx = d > 0.01 ? dx / d : 0;
        const nz = d > 0.01 ? dz / d : 1;
        const push = (1 - d / BARREL_RADIUS) * 4.5;
        t.x += nx * push;
        t.z += nz * push;
        this.collideStatic(t);
        t.shake = Math.max(t.shake, 1.55);
        t.pitch = 0.14;
        if (t.shield) {
          this.breakShield(t, 'SCUTUL A BLOCAT EXPLOZIA!');
        } else {
          const dmg = Math.round(BARREL_DMG * (1 - (d / BARREL_RADIUS) * 0.45));
          t.hp -= dmg;
          t.hitT = 0.5;
          this.say(t, 'EXPLOZIE BUTOI! −' + dmg, '#ff922b');
          if (attackerIdx !== null && attackerIdx !== undefined && attackerIdx !== t.i) {
            this.say(this.tanks[attackerIdx], 'BUTOI DETONAT! −' + dmg, '#ffd23f');
          }
          if (t.hp <= 0) this.destroy(t, this.tanks[1 - t.i]);
        }
      }
    }
  }

  spawnPickup() {
    const free = PICKUP_SPOTS.filter(sp =>
      !this.pickups.some(pk => Math.hypot(pk.x - sp.x, pk.z - sp.z) < 4) &&
      !this.tanks.some(t => t.alive && Math.hypot(t.x - sp.x, t.z - sp.z) < 10)
    );
    if (!free.length) return;
    const spot = free[Math.floor(Math.random() * free.length)];
    const type = PICKUP_TYPES[Math.floor(Math.random() * PICKUP_TYPES.length)];
    const built = buildPickupMesh(type);
    built.group.position.set(spot.x, 0, spot.z);
    this.scene.add(built.group);
    this.pickups.push({
      x: spot.x, z: spot.z, type, group: built.group, spinner: built.spinner, ring: built.ring,
      phase: rand(0, Math.PI * 2)
    });
    this.fx.spawn({
      pos: new THREE.Vector3(spot.x, 1.5, spot.z), color: type.color, size: 1.5, grow: 4.5, life: 0.45, add: true
    });
  }

  updatePickups(dt) {
    if (this.phase === 'play' && this.pickups.length < 3) {
      this.pickupTimer -= dt;
      if (this.pickupTimer <= 0) {
        this.spawnPickup();
        this.pickupTimer = rand(8, 10);
      }
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.spinner.rotation.y += dt * 2.2;
      pk.spinner.position.y = 1.65 + Math.sin(this.t * 3.2 + pk.phase) * 0.35;
      pk.ring.scale.setScalar(1 + Math.sin(this.t * 4 + pk.phase) * 0.1);
      let taken = false;
      for (const t of this.tanks) {
        if (!t.alive || !t.def) continue;
        if (Math.hypot(t.x - pk.x, t.z - pk.z) < 3.0 * t.def.scale + 1.2) {
          this.collectPickup(t, pk);
          taken = true;
          break;
        }
      }
      if (taken) {
        this.scene.remove(pk.group);
        this.pickups.splice(i, 1);
      }
    }
  }

  collectPickup(t, pk) {
    const p = new THREE.Vector3(pk.x, 1.7, pk.z);
    for (let k = 0; k < 16; k++) {
      this.fx.spawn({
        pos: p, vel: new THREE.Vector3(rand(-1, 1), rand(0.3, 1.3), rand(-1, 1)).multiplyScalar(8),
        color: pk.type.color, size: 0.8, grow: 0.15, life: 0.5, add: true, drag: 2.5
      });
    }
    if (pk.type.id === 'repair') {
      const healed = Math.min(50, Math.ceil(t.def.hp - t.hp));
      t.hp = Math.min(t.def.hp, t.hp + 50);
      this.say(t, healed > 0 ? 'REPARAȚIE · +' + healed + ' Blindaj' : 'REPARAȚIE · Blindaj maxim!', '#38ff7a');
    } else if (pk.type.id === 'shield') {
      t.shield = true;
      if (t.model && t.model.shield) t.model.shield.visible = true;
      this.say(t, 'SCUT ACTIV · Blochează 1 lovitură!', '#38e8ff');
    } else if (pk.type.id === 'turbo') {
      t.turboT = 6;
      this.say(t, 'TURBO · +45% Viteză (6s)', '#ffb703');
    } else if (pk.type.id === 'rapid') {
      t.rapidT = 6;
      t.reload = Math.min(t.reload, t.def.reload * 0.5);
      this.say(t, 'FOC RAPID · Reîncărcare 2× (6s)', '#ff595e');
    }
  }

  collideTanks() {
    const [a, b] = this.tanks;
    if (!a.def || !b.def) return;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const d = Math.hypot(dx, dz);
    const min = 2.6 * (a.def.scale + b.def.scale);
    if (d < min && d > 1e-4) {
      const push = (min - d) / 2;
      a.x -= dx / d * push;
      a.z -= dz / d * push;
      b.x += dx / d * push;
      b.z += dz / d * push;
    }
  }

  updateCamera(t, cam, dt) {
    let pos;
    let look;
    if (this.phase === 'select') {
      const a = this.t * 0.35 + t.i * Math.PI;
      pos = new THREE.Vector3(t.x + Math.sin(a) * 12, 4.2, t.z + Math.cos(a) * 12);
      look = new THREE.Vector3(t.x, -2.2, t.z);
    } else {
      const s = t.def.scale;
      const a = t.yaw + t.turret;
      const back = 11 + s * 2;
      pos = new THREE.Vector3(t.x - Math.sin(a) * back, 4.6 + s, t.z - Math.cos(a) * back);
      look = new THREE.Vector3(t.x + Math.sin(a) * 14, 1.8, t.z + Math.cos(a) * 14);
    }
    if (!t.camInit) {
      t.camPos.copy(pos);
      t.camLook.copy(look);
      t.camInit = true;
    }
    t.camPos.lerp(pos, smooth(this.phase === 'select' ? 3 : 5, dt));
    t.camLook.lerp(look, smooth(8, dt));
    cam.position.copy(t.camPos);
    if (t.shake > 0) cam.position.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(t.shake * 0.35));
    cam.lookAt(t.camLook);
  }

  botInput(i) {
    const t = this.tanks[i];
    const e = this.tanks[1 - i];
    if (!t.alive || !e.alive) return { x: 0, y: 0 };
    if (t.unstick > 0) return { x: 0.9, y: -1 };
    const ang = Math.atan2(e.x - t.x, e.z - t.z);
    const off = angleDiff(ang, t.yaw);
    const dist = Math.hypot(e.x - t.x, e.z - t.z);
    const aim = angleDiff(ang, t.yaw + t.turret);
    return {
      x: clamp(-off * 2, -1, 1),
      y: dist > 40 ? 1 : dist < 22 ? -0.5 : 0.25,
      fire: Math.abs(aim) < 0.04 && t.reload <= 0 && dist < 110
    };
  }

  buildHud() {
    this.hud = this.halves.map((h, i) => {
      const t = this.tanks[i];
      h.innerHTML =
        '<div class="hud" style="--c:' + PLAYER_COLORS[i] + '">' +
        '<div class="hitflash"></div>' +
        '<div class="top"><span class="ptag">' + (this.bot[i] ? 'CALCULATOR' : 'JUCĂTOR ' + (i + 1)) + ' · ' + t.def.name + '</span><span class="score"></span></div>' +
        '<div class="enemy"><span>INAMIC</span><b><i></i></b></div>' +
        '<div class="cross"></div>' +
        '<div class="msg"></div>' +
        '<div class="bottom">' +
        '<div class="buffs" style="display:flex;gap:6px;flex-wrap:wrap"></div>' +
        '<div class="bar hp"><label>Blindaj</label><b><i></i></b><em></em></div>' +
        '<div class="bar rl"><label>Tun</label><b><i></i></b><em></em></div>' +
        '<div class="src"></div></div></div>';
      const q = sel => h.querySelector(sel);
      return {
        flash: q('.hitflash'), score: q('.score'), enemy: q('.enemy'), enemyBar: q('.enemy i'), msg: q('.msg'),
        buffs: q('.buffs'), lastBuffs: '',
        hp: q('.hp i'), hpv: q('.hp em'), rl: q('.rl i'), rlv: q('.rl em'), src: q('.src')
      };
    });
  }

  updateHud(inp) {
    const v = new THREE.Vector3();
    const pill = (text, bg, col) =>
      '<span style="font:900 11px \'Segoe UI Black\',\'Arial Black\',sans-serif;letter-spacing:0.5px;padding:3px 8px;border-radius:7px;background:' + bg + ';color:' + col + '">' + text + '</span>';
    this.tanks.forEach((t, i) => {
      const h = this.hud[i];
      const e = this.tanks[1 - i];
      h.flash.style.opacity = Math.max(0, t.hitT / 0.45);
      h.score.textContent = 'Distruse: ' + t.kills + ' / ' + KILLS;
      const hpPct = Math.max(0, t.hp / t.def.hp * 100);
      h.hp.style.width = hpPct + '%';
      h.hp.closest('.bar').classList.toggle('low', hpPct < 35);
      h.hpv.textContent = t.alive ? Math.ceil(t.hp) : 'DISTRUS';
      const maxRl = t.rapidT > 0 ? t.def.reload * 0.5 : t.def.reload;
      h.rl.style.width = clamp(1 - t.reload / maxRl, 0, 1) * 100 + '%';
      h.rlv.textContent = t.reload <= 0 ? 'GATA' : t.reload.toFixed(1) + ' s';
      h.rl.closest('.bar').classList.toggle('ready', t.reload <= 0);
      let buffsHtml = '';
      if (t.alive) {
        if (t.shield) buffsHtml += pill('SCUT', '#38e8ff', '#0d1424');
        if (t.turboT > 0) buffsHtml += pill('TURBO ' + t.turboT.toFixed(1) + 's', '#ffb703', '#0d1424');
        if (t.rapidT > 0) buffsHtml += pill('FOC RAPID ' + t.rapidT.toFixed(1) + 's', '#ff595e', '#ffffff');
      }
      if (buffsHtml !== h.lastBuffs) {
        h.buffs.innerHTML = buffsHtml;
        h.buffs.style.display = buffsHtml ? 'flex' : 'none';
        h.lastBuffs = buffsHtml;
      }
      h.msg.textContent = t.msgT > 0 ? t.msg : '';
      h.msg.style.color = t.msgC;
      h.msg.style.opacity = clamp(t.msgT * 2, 0, 1);
      h.src.textContent = 'Control: ' + inp[i].source;
      v.set(e.x, 4.5 * e.def.scale, e.z).project(this.cameras[i]);
      const show = e.alive && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      h.enemy.style.display = show ? 'block' : 'none';
      if (show) {
        h.enemy.style.left = (v.x + 1) * 50 + '%';
        h.enemy.style.top = (1 - v.y) * 50 + '%';
        h.enemyBar.style.width = Math.max(0, e.hp / e.def.hp * 100) + '%';
      }
    });
  }
}
