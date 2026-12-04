const GAMES = [
  { id: 'curse', name: 'Curse', tag: 'Ține telefonul ca pe un volan și ocolește mașinile.', color: '#ff5d73', make: () => new Curse(), keys: '← → volan · ↑ accelerezi · ↓ frânezi' },
  { id: 'labirint', name: 'Labirint', tag: 'Înclină tabla și du bila până la steag.', color: '#8b5cf6', make: () => new Labirint(), keys: 'săgețile înclină tabla' },
  { id: 'spatiu', name: 'Salvare în spațiu', tag: 'Pilotează racheta și salvează astronauții.', color: '#3fa9f5', make: () => new Spatiu(), keys: 'săgețile mișcă racheta' },
  { id: 'elicopter', name: 'Elicopter', tag: 'Zboară printre turnuri și culege stele.', color: '#ffb703', make: () => new Elicopter(), keys: '↑ urci · ↓ cobori' },
  { id: 'tancuri', name: 'Tancuri 3D', tag: 'Doi jucători. Alegi tancul și tragi primul.', color: '#6b8f3a', make: () => new PosterTancuri(), href: '3d.html?joc=tancuri' },
  { id: 'curse3d', name: 'Curse 3D', tag: 'Doi jucători. Alegi mașina după putere și aerodinamică.', color: '#e63946', make: () => new PosterCurse3D(), href: '3d.html?joc=curse' }
];

const menuEl = document.getElementById('menu');
const playEl = document.getElementById('play');
const stage = document.getElementById('stage');
const stageCtx = stage.getContext('2d');
const titleEl = document.getElementById('title');
const keysEl = document.getElementById('keys');

const cards = GAMES.map((g, i) => {
  const el = document.createElement('div');
  el.className = 'card';
  el.style.setProperty('--c', g.color);
  el.innerHTML = '<canvas width="640" height="360"></canvas><div class="info"><span class="badge"></span><h3></h3><p></p></div>';
  el.querySelector('h3').textContent = g.name;
  el.querySelector('p').textContent = g.tag;
  el.addEventListener('click', () => openGame(i));
  el.addEventListener('mousemove', e => {
    if (e.movementX || e.movementY) select(i);
  });
  document.getElementById('cards').appendChild(el);
  return { el, ctx: el.querySelector('canvas').getContext('2d'), scene: g.make(), ix: 0, iy: 0 };
});

let selected = 0;
let active = null;
let last = performance.now();
const padStatus = document.getElementById('padStatus');
const tilt = { latchX: false, repeat: 0, hold: 0, armed: false };

function select(i) {
  selected = (i + cards.length) % cards.length;
  cards.forEach((c, k) => c.el.classList.toggle('selected', k === selected));
}

function openGame(i) {
  select(i);
  if (GAMES[i].href) {
    location.href = GAMES[i].href;
    return;
  }
  active = GAMES[i].make();
  titleEl.textContent = GAMES[i].name;
  keysEl.textContent = GAMES[i].keys;
  menuEl.classList.add('hidden');
  playEl.classList.remove('hidden');
}

function closeGame() {
  active = null;
  tilt.armed = false;
  playEl.classList.add('hidden');
  menuEl.classList.remove('hidden');
}

function drawTilt(ctx, x, y) {
  const cx = W - 70;
  const cy = H - 70;
  circle(ctx, cx, cy, 48);
  paint(ctx, 'rgba(255,255,255,0.85)', 4);
  ctx.strokeStyle = 'rgba(29,43,83,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 40, cy);
  ctx.lineTo(cx + 40, cy);
  ctx.moveTo(cx, cy - 40);
  ctx.lineTo(cx, cy + 40);
  ctx.stroke();
  circle(ctx, cx + x * 34, cy - y * 34, 12);
  paint(ctx, '#ff5d73', 4);
  outlinedText(ctx, Input.source, cx, cy - 64, 16, '#ffffff', 'center');
}

addEventListener('keydown', e => {
  if (active) {
    if (e.code === 'Escape') closeGame();
    return;
  }
  if (e.code === 'ArrowRight') select(selected + 1);
  if (e.code === 'ArrowLeft') select(selected - 1);
  if (e.code === 'ArrowDown') select(selected + 3);
  if (e.code === 'ArrowUp') select(selected - 3);
  if (e.code === 'Enter') openGame(selected);
});
document.getElementById('back').addEventListener('click', closeGame);
document.getElementById('connect').addEventListener('click', e => {
  e.currentTarget.blur();
  Pad.connect();
});
document.getElementById('wifi').addEventListener('click', e => {
  e.currentTarget.blur();
  Pad.wifi();
});

function menuTilt(dt) {
  const card = cards[selected].el;
  if (!Input.phone) {
    tilt.hold = 0;
    tilt.latchX = false;
    card.style.setProperty('--hold', 0);
    return;
  }
  const x = Input.x;
  const y = Input.y;
  if (Math.abs(x) > 0.5) {
    tilt.repeat -= dt;
    if (!tilt.latchX || tilt.repeat <= 0) {
      select(selected + Math.sign(x));
      tilt.latchX = true;
      tilt.repeat = 0.8;
      tilt.hold = 0;
    }
  } else if (Math.abs(x) < 0.25) {
    tilt.latchX = false;
  }
  if (y < 0.2) tilt.armed = true;
  if (tilt.armed && y > 0.5 && Math.abs(x) < 0.5) tilt.hold += dt;
  else tilt.hold = Math.max(0, tilt.hold - dt * 2);
  cards.forEach(c => c.el.style.setProperty('--hold', c.el === cards[selected].el ? Math.min(1, tilt.hold) : 0));
  if (tilt.hold >= 1) {
    tilt.hold = 0;
    tilt.armed = false;
    card.style.setProperty('--hold', 0);
    openGame(selected);
  }
}

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  Input.update(dt);
  if (active) {
    active.update(dt, demo ? active.autopilot() : Input);
    stageCtx.setTransform(2, 0, 0, 2, 0, 0);
    active.draw(stageCtx);
    if (!active.hideTilt) drawTilt(stageCtx, Input.x, Input.y);
  } else {
    menuTilt(dt);
    for (const c of cards) {
      const a = c.scene.autopilot();
      c.ix = approach(c.ix, a.x, 8, dt);
      c.iy = approach(c.iy, a.y, 8, dt);
      c.scene.update(dt, { x: c.ix, y: c.iy });
      c.ctx.setTransform(2 / 3, 0, 0, 2 / 3, 0, 0);
      c.scene.draw(c.ctx);
    }
  }
  padStatus.textContent = Pad.status();
  padStatus.classList.toggle('on', Pad.fresh());
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(location.search);
const demo = params.has('demo');
Input.init();
Pad.reconnect();
select(0);
const startGame = GAMES.findIndex(g => g.id === params.get('joc'));
if (startGame >= 0) {
  openGame(startGame);
  const skip = Number(params.get('t')) || 0;
  for (let i = 0; i < skip * 60; i++) active.update(1 / 60, active.autopilot());
}
requestAnimationFrame(frame);
