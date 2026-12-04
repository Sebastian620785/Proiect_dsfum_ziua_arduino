const HELI_X = 230;

function drawHeli(ctx, x, y, tilt, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  ctx.beginPath();
  ctx.moveTo(-24, -8);
  ctx.lineTo(-84, -14);
  ctx.lineTo(-84, -2);
  ctx.lineTo(-24, 10);
  ctx.closePath();
  paint(ctx, '#ff9f1c', 4);
  ellipse(ctx, -86, -8, 5, 18 * Math.abs(Math.cos(t * 30)) + 3);
  paint(ctx, '#dfe7ff', 3);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-28, 40);
  ctx.lineTo(34, 40);
  ctx.moveTo(-14, 24);
  ctx.lineTo(-18, 40);
  ctx.moveTo(16, 24);
  ctx.lineTo(20, 40);
  ctx.stroke();

  ellipse(ctx, 0, 0, 42, 29);
  paint(ctx, '#ffd23f', 5);
  ellipse(ctx, -8, 12, 26, 7);
  paint(ctx, '#ff9f1c', 0);

  ctx.save();
  ellipse(ctx, 0, 0, 42, 29);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(6, -30);
  ctx.quadraticCurveTo(46, -26, 46, 4);
  ctx.lineTo(8, 4);
  ctx.closePath();
  paint(ctx, '#bfe9ff', 4);
  circle(ctx, 22, -8, 9);
  paint(ctx, '#ffd7b5', 3);
  ctx.beginPath();
  ctx.arc(22, -10, 10, Math.PI, 0);
  paint(ctx, '#ff5d73', 3);
  ctx.restore();

  ctx.fillStyle = INK;
  ctx.fillRect(-4, -38, 8, 12);
  const w = 74 * Math.abs(Math.cos(t * 22)) + 18;
  rrect(ctx, -w, -44, w * 2, 8, 4);
  paint(ctx, '#5b6b8c', 3);
  circle(ctx, 0, -40, 6);
  paint(ctx, '#ff5d73', 3);
  ctx.restore();
}

class Elicopter {
  constructor() {
    this.t = 0;
    this.y = H / 2;
    this.vy = 0;
    this.towers = [];
    this.stars = [];
    this.fx = new Particles();
    this.shake = 0;
    this.score = 0;
    this.passed = 0;
    this.timer = 0.6;
    this.off1 = 0;
    this.off2 = 0;
    this.clouds = [];
    for (let i = 0; i < 6; i++) this.clouds.push({ x: rand(0, W), y: rand(40, 260), s: rand(0.6, 1.2), v: rand(15, 40) });
  }

  update(dt, inp) {
    this.t += dt;
    this.vy = approach(this.vy, -inp.y * 320, 4, dt);
    this.y = clamp(this.y + this.vy * dt, 60, H - 84);
    const sp = 230;
    this.off1 += sp * 0.25 * dt;
    this.off2 += sp * 0.6 * dt;

    for (const c of this.clouds) {
      c.x -= (c.v + sp * 0.15) * dt;
      if (c.x < -140) {
        c.x = W + rand(20, 200);
        c.y = rand(40, 260);
      }
    }

    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 1.7;
      const gap = 210;
      const mid = rand(150, H - 180);
      this.towers.push({ x: W + 60, top: mid - gap / 2, bot: mid + gap / 2, c: pick(['#8b5cf6', '#2ec4b6', '#ff5d73', '#3fa9f5']), hit: false, passed: false });
      this.stars.push({ x: W + 60, y: mid, got: false });
    }

    for (const tw of this.towers) {
      tw.x -= sp * dt;
      if (!tw.hit && Math.abs(tw.x - HELI_X) < 78 && (this.y - 30 < tw.top || this.y + 36 > tw.bot)) {
        tw.hit = true;
        this.shake = 0.5;
        this.fx.burst(HELI_X + 20, this.y, ['#ffd23f', '#ff9f1c', '#ffffff'], 20, 280);
        this.fx.text(HELI_X, this.y - 60, 'BUF!', '#ff5d73');
      }
      if (!tw.passed && tw.x < HELI_X - 60) {
        tw.passed = true;
        if (!tw.hit) this.passed++;
      }
    }

    for (const s of this.stars) {
      s.x -= sp * dt;
      if (!s.got && Math.hypot(s.x - HELI_X, s.y - this.y) < 52) {
        s.got = true;
        this.score++;
        this.fx.burst(s.x, s.y, ['#ffd23f', '#ffffff'], 14, 220);
        this.fx.text(s.x, s.y - 34, '+1', '#ffd23f');
      }
    }

    this.towers = this.towers.filter(tw => tw.x > -120);
    this.stars = this.stars.filter(s => s.x > -60 && !s.got);
    this.fx.update(dt);
    this.shake = Math.max(0, this.shake - dt);
  }

  autopilot() {
    const next = this.towers.find(tw => tw.x > HELI_X - 70);
    const target = next ? (next.top + next.bot) / 2 : H / 2;
    return { x: 0, y: clamp((this.y - target) / 60, -1, 1) };
  }

  hills(ctx, off, base, amp, color, f) {
    ctx.beginPath();
    ctx.moveTo(-20, H + 20);
    for (let x = -20; x <= W + 20; x += 16) {
      ctx.lineTo(x, base + Math.sin((x + off) * f) * amp + Math.sin((x + off) * f * 2.7) * amp * 0.4);
    }
    ctx.lineTo(W + 20, H + 20);
    ctx.closePath();
    paint(ctx, color, 4);
  }

  drawSun(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.t * 0.3);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      rrect(ctx, 54, -6, 26, 12, 6);
      paint(ctx, '#ffd23f', 3);
    }
    ctx.restore();
    circle(ctx, x, y, 46);
    paint(ctx, '#ffd23f', 5);
    circle(ctx, x - 14, y - 14, 14);
    paint(ctx, '#fff3b0', 0);
  }

  drawTower(ctx, tw) {
    const x = tw.x - 45;
    for (const [y, h] of [[-30, tw.top + 30], [tw.bot, H - tw.bot + 30]]) {
      rrect(ctx, x, y, 90, h, 14);
      paint(ctx, tw.c, 0);
      ctx.save();
      rrect(ctx, x, y, 90, h, 14);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      for (let s = y - 90; s < y + h; s += 46) {
        ctx.beginPath();
        ctx.moveTo(x, s);
        ctx.lineTo(x + 90, s + 40);
        ctx.lineTo(x + 90, s + 58);
        ctx.lineTo(x, s + 18);
        ctx.fill();
      }
      ctx.restore();
      rrect(ctx, x, y, 90, h, 14);
      paint(ctx, null, 5);
    }
    rrect(ctx, x - 10, tw.top - 26, 110, 30, 10);
    paint(ctx, tw.c, 5);
    rrect(ctx, x - 10, tw.bot - 4, 110, 30, 10);
    paint(ctx, tw.c, 5);
  }

  draw(ctx) {
    ctx.save();
    shakeOffset(ctx, this.shake);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#5ec8ff');
    g.addColorStop(1, '#d6f4ff');
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, W + 40, H + 40);
    this.drawSun(ctx, 690, 120);
    for (const c of this.clouds) cloud(ctx, c.x, c.y, c.s);
    this.hills(ctx, this.off1, 410, 40, '#a5e8a8', 0.008);
    this.hills(ctx, this.off2, 470, 26, '#5cc96b', 0.013);
    for (const tw of this.towers) this.drawTower(ctx, tw);
    for (const s of this.stars) {
      glow(ctx, s.x, s.y, 44, 'rgba(255,255,255,0.7)');
      star(ctx, s.x, s.y, 22, this.t * 2);
      paint(ctx, '#ffd23f', 4);
    }
    drawHeli(ctx, HELI_X, this.y, 0.06 + this.vy / 1100, this.t);
    this.fx.draw(ctx);
    ctx.restore();

    pill(ctx, 20, 18, '★ ' + this.score, '#ffb703');
    pill(ctx, W - 20, 18, 'Turnuri: ' + this.passed, '#8b5cf6', true);
  }
}
