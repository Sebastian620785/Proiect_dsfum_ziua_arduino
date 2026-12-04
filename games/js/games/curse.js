const ROAD_L = 280;
const ROAD_R = 680;
const LANES = [347, 480, 613];
const CAR_Y = 430;
const CAR_COLORS = ['#3fa9f5', '#8b5cf6', '#2ec4b6', '#ff9f1c', '#f15bb5'];

function drawCar(ctx, x, y, color, rot, player) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  rrect(ctx, -22, -42, 56, 96, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fill();
  ctx.fillStyle = INK;
  for (const [wx, wy] of [[-33, -32], [25, -32], [-33, 14], [25, 14]]) {
    rrect(ctx, wx, wy, 8, 22, 3);
    ctx.fill();
  }
  rrect(ctx, -28, -48, 56, 96, 16);
  paint(ctx, color, 4);
  if (player) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(-6, -46, 12, 92);
  }
  rrect(ctx, -20, -28, 40, 18, 6);
  paint(ctx, '#bfe9ff', 3);
  rrect(ctx, -19, -6, 38, 24, 7);
  paint(ctx, color, 3);
  rrect(ctx, -17, 24, 34, 12, 5);
  paint(ctx, '#bfe9ff', 3);
  ctx.fillStyle = '#fff7b0';
  circle(ctx, -17, -42, 5);
  ctx.fill();
  circle(ctx, 17, -42, 5);
  ctx.fill();
  ctx.fillStyle = '#ff3b3b';
  ctx.fillRect(-22, 42, 10, 4);
  ctx.fillRect(12, 42, 10, 4);
  ctx.restore();
}

class Curse {
  constructor() {
    this.t = 0;
    this.scroll = 0;
    this.speed = 340;
    this.px = 480;
    this.rot = 0;
    this.cars = [];
    this.coins = [];
    this.trees = [];
    this.fx = new Particles();
    this.shake = 0;
    this.score = 0;
    this.dist = 0;
    this.carTimer = 1;
    this.coinTimer = 0.4;
    for (let i = 0; i < 16; i++) this.trees.push(this.newTree(rand(-60, H + 60)));
  }

  newTree(y) {
    const left = Math.random() < 0.5;
    return {
      x: left ? rand(30, 230) : rand(730, 930),
      y,
      r: rand(22, 36),
      flower: Math.random() < 0.3,
      c: pick(['#ff5d73', '#ffd23f', '#f15bb5', '#ffffff'])
    };
  }

  update(dt, inp) {
    this.t += dt;
    this.speed = approach(this.speed, 340 + inp.y * 150, 2, dt);
    this.px = clamp(this.px + inp.x * 460 * dt, ROAD_L + 36, ROAD_R - 36);
    this.rot = approach(this.rot, inp.x * 0.22, 10, dt);
    const d = this.speed * dt;
    this.scroll = (this.scroll + d) % 80;
    this.dist += d;

    for (const tr of this.trees) {
      tr.y += d;
      if (tr.y > H + 60) Object.assign(tr, this.newTree(rand(-120, -50)));
    }

    this.carTimer -= dt;
    if (this.carTimer <= 0) {
      this.carTimer = rand(0.8, 1.5);
      const lane = pick(LANES);
      if (!this.cars.some(c => c.x === lane && c.y < 160)) {
        this.cars.push({ x: lane, y: -120, v: rand(120, 200), c: pick(CAR_COLORS), rot: 0, spin: 0, hit: false });
      }
    }

    this.coinTimer -= dt;
    if (this.coinTimer <= 0) {
      this.coinTimer = rand(1.2, 2);
      const lane = pick(LANES);
      for (let i = 0; i < 3; i++) this.coins.push({ x: lane, y: -60 - i * 70, got: false });
    }

    for (const c of this.cars) {
      c.y += d - c.v * dt;
      if (c.hit) {
        c.rot += c.spin * dt;
        c.x += c.spin * 30 * dt;
      } else if (Math.abs(c.x - this.px) < 54 && Math.abs(c.y - CAR_Y) < 90) {
        c.hit = true;
        c.spin = this.px < c.x ? 5 : -5;
        this.shake = 0.5;
        this.speed *= 0.4;
        this.fx.burst((c.x + this.px) / 2, (c.y + CAR_Y) / 2, ['#ffd23f', '#ff9f1c', '#ffffff'], 22, 300);
        this.fx.text(this.px, CAR_Y - 80, 'BUF!', '#ff5d73');
      }
    }

    for (const k of this.coins) {
      k.y += d;
      if (!k.got && Math.abs(k.x - this.px) < 46 && Math.abs(k.y - CAR_Y) < 60) {
        k.got = true;
        this.score++;
        this.fx.burst(k.x, k.y, ['#ffd23f', '#ffffff'], 12, 200);
        this.fx.text(k.x, k.y - 30, '+1', '#ffd23f');
      }
    }

    this.cars = this.cars.filter(c => c.y < H + 140 && c.y > -300);
    this.coins = this.coins.filter(k => !k.got && k.y < H + 40);
    this.fx.update(dt);
    this.shake = Math.max(0, this.shake - dt);
  }

  autopilot() {
    const ahead = this.cars.filter(c => !c.hit && c.y < CAR_Y && c.y > CAR_Y - 330);
    const free = l => !ahead.some(c => Math.abs(c.x - l) < 70);
    const nearest = list => list.reduce((a, l) => Math.abs(l - this.px) < Math.abs(a - this.px) ? l : a);
    let target = nearest(LANES);
    if (!free(target)) {
      const options = LANES.filter(free);
      if (options.length) target = nearest(options);
    } else {
      const coin = this.coins.find(k => k.y < CAR_Y && k.y > CAR_Y - 300 && free(k.x));
      if (coin) target = coin.x;
    }
    return { x: clamp((target - this.px) / 60, -1, 1), y: 0.3 };
  }

  drawTree(ctx, tr) {
    if (tr.flower) {
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5;
        circle(ctx, tr.x + Math.cos(a) * 8, tr.y + Math.sin(a) * 8, 6);
        paint(ctx, tr.c, 2);
      }
      circle(ctx, tr.x, tr.y, 5);
      paint(ctx, '#ffb703', 2);
      return;
    }
    ellipse(ctx, tr.x + 8, tr.y + 10, tr.r, tr.r * 0.9);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fill();
    circle(ctx, tr.x, tr.y, tr.r);
    paint(ctx, '#2f9e4f', 4);
    circle(ctx, tr.x - tr.r * 0.3, tr.y - tr.r * 0.3, tr.r * 0.45);
    paint(ctx, '#46c46a', 0);
  }

  draw(ctx) {
    ctx.save();
    shakeOffset(ctx, this.shake);
    ctx.fillStyle = '#5cd46a';
    ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = '#4fc460';
    for (let y = -80 + this.scroll; y < H; y += 80) ctx.fillRect(-20, y, W + 40, 40);
    for (const tr of this.trees) this.drawTree(ctx, tr);

    ctx.fillStyle = '#545a78';
    ctx.fillRect(ROAD_L, -20, ROAD_R - ROAD_L, H + 40);
    for (let i = 0; i < 17; i++) {
      const y = -80 + this.scroll + i * 40;
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ff5d73';
      ctx.fillRect(ROAD_L - 14, y, 14, 40);
      ctx.fillRect(ROAD_R, y, 14, 40);
    }
    ctx.fillStyle = INK;
    ctx.fillRect(ROAD_L - 18, -20, 4, H + 40);
    ctx.fillRect(ROAD_R + 14, -20, 4, H + 40);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 9; i++) {
      const y = -80 + this.scroll + i * 80;
      ctx.fillRect(409, y, 8, 44);
      ctx.fillRect(543, y, 8, 44);
    }

    for (const k of this.coins) {
      const w = Math.abs(Math.cos(this.t * 5 + k.y * 0.02)) * 18 + 4;
      ellipse(ctx, k.x, k.y, w, 20);
      paint(ctx, '#ffd23f', 4);
      if (w > 12) {
        star(ctx, k.x, k.y, 9, 0);
        paint(ctx, '#ffb703', 0);
      }
    }
    for (const c of this.cars) drawCar(ctx, c.x, c.y, c.c, c.rot, false);
    drawCar(ctx, this.px, CAR_Y, '#ff5d73', this.rot, true);
    this.fx.draw(ctx);
    ctx.restore();

    pill(ctx, 20, 18, '★ ' + this.score, '#ffb703');
    pill(ctx, W - 20, 18, Math.floor(this.dist / 10) + ' m', '#3fa9f5', true);
  }
}
