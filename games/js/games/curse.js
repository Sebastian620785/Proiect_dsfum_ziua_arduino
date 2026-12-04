const ROAD_L = 280;
const ROAD_R = 680;
const LANES = [347, 480, 613];
const CAR_Y = 430;
const CAR_COLORS = ['#3fa9f5', '#8b5cf6', '#2ec4b6', '#ff9f1c', '#f15bb5'];

function drawCar(ctx, x, y, color, rot, player, police, t) {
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
  paint(ctx, police ? '#1f2a44' : color, 4);
  if (police) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-26, -12, 52, 28);
  } else if (player) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(-6, -46, 12, 92);
  }
  rrect(ctx, -20, -28, 40, 18, 6);
  paint(ctx, '#bfe9ff', 3);
  rrect(ctx, -19, -6, 38, 24, 7);
  paint(ctx, police ? '#ffffff' : color, 3);
  rrect(ctx, -17, 24, 34, 12, 5);
  paint(ctx, '#bfe9ff', 3);

  if (police) {
    const flash = Math.floor((t || 0) * 14) % 2 === 0;
    rrect(ctx, -14, -3, 13, 8, 3);
    paint(ctx, flash ? '#ff3b3b' : '#551122', 2);
    rrect(ctx, 1, -3, 13, 8, 3);
    paint(ctx, flash ? '#113366' : '#3fa9f5', 2);
    glow(ctx, flash ? -8 : 8, 1, 28, flash ? 'rgba(255,59,59,0.55)' : 'rgba(63,169,245,0.55)');
  }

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
  constructor(opts) {
    this.preview = !!(opts && opts.preview);
    this.t = 0;
    this.scroll = 0;
    this.speed = 340;
    this.px = 480;
    this.rot = 0;
    this.cars = [];
    this.coins = [];
    this.trees = [];
    this.pads = [];      // turbo pads & oil slicks
    this.pickups = [];   // shield & heart
    this.warnings = [];  // police lane warnings
    this.fx = new Particles();
    this.shake = 0;
    this.score = 0;
    this.dist = 0;
    this.lives = 3;
    this.maxLives = 3;
    this.invuln = 0;
    this.shield = false;
    this.turbo = 0;
    this.slip = 0;
    this.level = 1;
    this.done = false;
    this.result = null;
    this.carTimer = 1;
    this.coinTimer = 0.4;
    this.eventTimer = 3.5;
    this.policeTimer = 7.5;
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

  takeHit(hitX, hitY) {
    if (this.preview || this.invuln > 0) return false;
    if (this.shield) {
      this.shield = false;
      this.invuln = 0.9;
      this.shake = 0.35;
      if (typeof SFX !== 'undefined') SFX.levelUp();
      this.fx.burst(hitX, hitY, ['#7fd6ff', '#ffffff', '#3fa9f5'], 26, 300);
      this.fx.text(this.px, CAR_Y - 82, 'SCUT!', '#7fd6ff', 34);
      return true;
    }
    this.lives = Math.max(0, this.lives - 1);
    this.invuln = 1.6;
    this.shake = 0.6;
    this.speed *= 0.48;
    if (typeof Pad !== 'undefined') {
      Pad.setLed(String(this.lives));
      Pad.setLed('HIT');
    }
    if (typeof SFX !== 'undefined') SFX.hit();
    this.fx.burst(hitX, hitY, ['#ffd23f', '#ff9f1c', '#ffffff'], 24, 300);
    this.fx.text(this.px, CAR_Y - 80, '-1 ♥', '#ff5d73', 34);
    if (this.lives <= 0) {
      this.done = true;
      this.result = { value: this.score, unit: 'pct', reason: 'out_of_lives' };
    }
    return true;
  }

  update(dt, inp) {
    this.t += dt;
    this.fx.update(dt);
    this.shake = Math.max(0, this.shake - dt);
    if (this.done) return;

    if (!this.preview) {
      this.invuln = Math.max(0, this.invuln - dt);
      this.turbo = Math.max(0, this.turbo - dt);
      this.slip = Math.max(0, this.slip - dt);
    }

    this.level = 1 + Math.floor(this.t / 15);
    const diff = this.preview ? 0.2 : clamp(this.t / 70, 0, 1.5);
    const turboBoost = this.turbo > 0 ? 200 : 0;
    this.speed = approach(this.speed, 340 + diff * 210 + inp.y * 150 + turboBoost, 2.4, dt);

    const wobble = this.slip > 0 ? Math.sin(this.t * 20) * 260 : 0;
    this.px = clamp(this.px + (inp.x * 480 + wobble) * dt, ROAD_L + 36, ROAD_R - 36);
    this.rot = approach(this.rot, inp.x * 0.22 + (this.slip > 0 ? Math.sin(this.t * 20) * 0.22 : 0), 10, dt);

    const d = this.speed * dt;
    this.scroll = (this.scroll + d) % 80;
    this.dist += d;

    for (const tr of this.trees) {
      tr.y += d;
      if (tr.y > H + 60) Object.assign(tr, this.newTree(rand(-120, -50)));
    }

    // Spawn mașini normale și bariere de șantier
    this.carTimer -= dt;
    if (this.carTimer <= 0) {
      this.carTimer = Math.max(0.35, rand(0.9 - diff * 0.35, 1.38 - diff * 0.48));
      const lane = pick(LANES);
      if (!this.cars.some(c => c.x === lane && c.y < 180)) {
        const isCone = !this.preview && Math.random() < 0.16;
        this.cars.push({
          x: lane,
          y: -120,
          v: isCone ? 0 : rand(120, 200) * (1 + diff * 0.25),
          c: pick(CAR_COLORS),
          rot: 0,
          spin: 0,
          hit: false,
          passed: false,
          cone: isCone,
          police: false
        });
      }
    }

    // Spawn mașină de Poliție rapidă cu avertisment pe bandă
    if (!this.preview) {
      this.policeTimer -= dt;
      if (this.policeTimer <= 0) {
        this.policeTimer = Math.max(4.2, rand(7.5, 11.5) - diff * 2.5);
        const lane = pick(LANES);
        this.warnings.push({ x: lane, timer: 0.9 });
      }
    }
    for (const w of this.warnings) {
      w.timer -= dt;
      if (w.timer <= 0) {
        this.cars.push({
          x: w.x,
          y: -120,
          v: -(170 + diff * 90), // vine mult mai rapid decât restul traficului!
          c: '#1f2a44',
          rot: 0,
          spin: 0,
          hit: false,
          passed: false,
          cone: false,
          police: true
        });
      }
    }
    this.warnings = this.warnings.filter(w => w.timer > 0);

    // Spawn evenimente: Turbo pad, Pete de ulei, Scut, Inimă
    if (!this.preview) {
      this.eventTimer -= dt;
      if (this.eventTimer <= 0) {
        this.eventTimer = rand(2.6, 4.4);
        const lane = pick(LANES);
        const roll = Math.random();
        if (roll < 0.36) {
          this.pads.push({ type: 'turbo', x: lane, y: -70, used: false });
        } else if (roll < 0.68) {
          this.pads.push({ type: 'oil', x: lane, y: -70, used: false });
        } else if (roll < 0.88 && !this.shield) {
          this.pickups.push({ type: 'shield', x: lane, y: -60, got: false });
        } else if (this.lives < this.maxLives) {
          this.pickups.push({ type: 'heart', x: lane, y: -60, got: false });
        } else {
          this.pads.push({ type: 'turbo', x: lane, y: -70, used: false });
        }
      }
    }

    // Spawn monede
    this.coinTimer -= dt;
    if (this.coinTimer <= 0) {
      this.coinTimer = rand(1.1, 1.8);
      const lane = pick(LANES);
      for (let i = 0; i < 3; i++) this.coins.push({ x: lane, y: -60 - i * 70, got: false });
    }

    // Update pads (turbo & oil)
    for (const p of this.pads) {
      p.y += d;
      if (!p.used && Math.abs(p.x - this.px) < 48 && Math.abs(p.y - CAR_Y) < 55) {
        p.used = true;
        if (p.type === 'turbo') {
          this.turbo = 3.0;
          if (typeof Pad !== 'undefined') Pad.setLed('STAR');
          if (typeof SFX !== 'undefined') SFX.levelUp();
          this.fx.burst(p.x, p.y, ['#ffd23f', '#ff9f1c', '#ffffff'], 20, 260);
          this.fx.text(this.px, CAR_Y - 75, 'TURBO ×2!', '#ffd23f', 34);
        } else {
          this.slip = 1.1;
          this.shake = 0.25;
          if (typeof SFX !== 'undefined') SFX.click();
          this.fx.burst(p.x, p.y, ['#2b2d42', '#5b6b8c'], 14, 180);
          this.fx.text(this.px, CAR_Y - 75, 'ULEI!', '#8b5cf6', 30);
        }
      }
    }

    // Update pickups (shield & heart)
    for (const pk of this.pickups) {
      pk.y += d;
      if (!pk.got && Math.abs(pk.x - this.px) < 48 && Math.abs(pk.y - CAR_Y) < 55) {
        pk.got = true;
        if (pk.type === 'shield') {
          this.shield = true;
          if (typeof Pad !== 'undefined') Pad.setLed('STAR');
          if (typeof SFX !== 'undefined') SFX.levelUp();
          this.fx.burst(pk.x, pk.y, ['#7fd6ff', '#ffffff'], 18, 220);
          this.fx.text(this.px, CAR_Y - 75, 'SCUT ACTIV!', '#7fd6ff', 30);
        } else {
          if (this.lives < this.maxLives) {
            this.lives++;
            if (typeof Pad !== 'undefined') {
              Pad.setLed(String(this.lives));
              Pad.setLed('STAR');
            }
          }
          if (typeof SFX !== 'undefined') SFX.levelUp();
          this.fx.burst(pk.x, pk.y, ['#ff5d73', '#ffffff'], 18, 220);
          this.fx.text(this.px, CAR_Y - 75, '+1 ♥', '#ff5d73', 34);
        }
      }
    }

    const mult = this.turbo > 0 ? 2 : 1;

    for (const c of this.cars) {
      c.y += d - c.v * dt;
      if (c.hit) {
        c.rot += c.spin * dt;
        c.x += c.spin * 30 * dt;
      } else {
        const hitH = c.cone ? 58 : 88;
        if (Math.abs(c.x - this.px) < 52 && Math.abs(c.y - CAR_Y) < hitH) {
          c.hit = true;
          c.spin = this.px < c.x ? 5 : -5;
          if (this.preview) {
            this.shake = 0.4;
            this.fx.text(this.px, CAR_Y - 80, 'BUF!', '#ff5d73');
          } else {
            this.takeHit((c.x + this.px) / 2, (c.y + CAR_Y) / 2);
          }
        }
      }
      if (!c.passed && !c.hit && c.y > CAR_Y + 75) {
        c.passed = true;
        this.score += (c.police ? 15 : 5) * mult;
      }
    }

    for (const k of this.coins) {
      k.y += d;
      if (!k.got && Math.abs(k.x - this.px) < 46 && Math.abs(k.y - CAR_Y) < 60) {
        k.got = true;
        const pts = 10 * mult;
        this.score += pts;
        if (!this.preview) {
          if (typeof Pad !== 'undefined') Pad.setLed('STAR');
          if (typeof SFX !== 'undefined') SFX.coin();
        }
        this.fx.burst(k.x, k.y, ['#ffd23f', '#ffffff'], 12, 200);
        this.fx.text(k.x, k.y - 30, '+' + pts, '#ffd23f');
      }
    }

    this.cars = this.cars.filter(c => c.y < H + 150 && c.y > -300);
    this.coins = this.coins.filter(k => !k.got && k.y < H + 40);
    this.pads = this.pads.filter(p => p.y < H + 80);
    this.pickups = this.pickups.filter(pk => !pk.got && pk.y < H + 60);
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

  drawPad(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.type === 'turbo') {
      rrect(ctx, -34, -36, 68, 72, 12);
      paint(ctx, '#ff9f1c', 3);
      ctx.strokeStyle = '#fff7b0';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const oy of [-14, 12]) {
        ctx.beginPath();
        ctx.moveTo(-18, oy + 8);
        ctx.lineTo(0, oy - 10);
        ctx.lineTo(18, oy + 8);
        ctx.stroke();
      }
    } else {
      ellipse(ctx, 0, 0, 42, 24, 0.15);
      paint(ctx, '#1b1d2e', 3);
      ellipse(ctx, -10, -5, 14, 6, -0.2);
      ctx.fillStyle = 'rgba(139,92,246,0.45)';
      ctx.fill();
    }
    ctx.restore();
  }

  drawConeBarrier(ctx, c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    rrect(ctx, -40, -14, 80, 28, 7);
    paint(ctx, '#ff9f1c', 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-24, -12, 14, 24);
    ctx.fillRect(10, -12, 14, 24);
    ctx.restore();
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

    for (const p of this.pads) this.drawPad(ctx, p);

    for (const pk of this.pickups) {
      if (pk.type === 'shield') {
        glow(ctx, pk.x, pk.y, 40, 'rgba(127,214,255,0.65)');
        circle(ctx, pk.x, pk.y, 21);
        paint(ctx, '#3fa9f5', 4);
        drawShieldIcon(ctx, pk.x, pk.y);
      } else {
        glow(ctx, pk.x, pk.y, 40, 'rgba(255,93,115,0.6)');
        drawHeart(ctx, pk.x, pk.y, 26, true);
      }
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

    for (const c of this.cars) {
      if (c.cone) this.drawConeBarrier(ctx, c);
      else drawCar(ctx, c.x, c.y, c.c, c.rot, false, c.police, this.t);
    }

    // Flăcări Turbo sub mașina jucătorului
    if (this.turbo > 0) {
      const fl = 20 + Math.sin(this.t * 50) * 10;
      ctx.beginPath();
      ctx.moveTo(this.px - 14, CAR_Y + 46);
      ctx.lineTo(this.px, CAR_Y + 56 + fl);
      ctx.lineTo(this.px + 14, CAR_Y + 46);
      paint(ctx, '#ff9f1c', 3);
    }

    if (this.invuln <= 0 || Math.floor(this.t * 16) % 2 === 0) {
      drawCar(ctx, this.px, CAR_Y, '#ff5d73', this.rot, true, false, this.t);
    }

    if (this.shield) {
      circle(ctx, this.px, CAR_Y, 58 + Math.sin(this.t * 8) * 3);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#7fd6ff';
      ctx.fillStyle = 'rgba(127,214,255,0.22)';
      ctx.fill();
      ctx.stroke();
    }

    // Avertismente Poliție sus pe bandă
    for (const w of this.warnings) {
      if (Math.floor(this.t * 14) % 2 === 0) {
        drawWarningTag(ctx, w.x, 86, 'POLIȚIE', '#ffd23f');
      }
    }

    this.fx.draw(ctx);
    ctx.restore();

    pill(ctx, 20, 18, '★ ' + this.score + ' pct' + (this.turbo > 0 ? ' ×2' : ''), this.turbo > 0 ? '#ff9f1c' : '#ffb703');
    if (!this.preview) drawHudCenter(ctx, this.lives, this.maxLives, 'LVL ' + this.level, '#2ec4b6');
    pill(ctx, W - 20, 18, Math.floor(this.dist / 10) + ' m', '#3fa9f5', true);
  }
}
