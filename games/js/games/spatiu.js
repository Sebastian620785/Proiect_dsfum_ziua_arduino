function makeRock() {
  const r = rand(22, 42);
  const pts = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    const d = r * rand(0.78, 1.05);
    pts.push([Math.cos(a) * d, Math.sin(a) * d]);
  }
  return {
    x: rand(40, W - 40), y: -60, vx: rand(-30, 30), vy: rand(90, 160), a: 0, spin: rand(-2, 2), r, pts, hit: false,
    craters: [[rand(-r / 3, r / 3), rand(-r / 3, r / 3), r * 0.22], [rand(-r / 3, r / 3), rand(-r / 3, r / 3), r * 0.15]]
  };
}

function drawAstro(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 5);
  circle(ctx, 0, 0, 42 + Math.sin(t * 5) * 4);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#7fd6ff';
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.rotate(Math.sin(t * 1.5) * 0.25);
  rrect(ctx, -18, -4, 36, 26, 6);
  paint(ctx, '#c9d3ea', 3);
  rrect(ctx, -12, 18, 10, 14, 4);
  paint(ctx, '#ffffff', 3);
  rrect(ctx, 2, 18, 10, 14, 4);
  paint(ctx, '#ffffff', 3);
  rrect(ctx, -23, 0, 10, 18, 5);
  paint(ctx, '#ffffff', 3);
  rrect(ctx, -14, -4, 28, 28, 9);
  paint(ctx, '#ffffff', 3);
  ctx.fillStyle = '#ff5d73';
  ctx.fillRect(-6, 4, 12, 6);
  ctx.save();
  ctx.translate(12, 2);
  ctx.rotate(-2.4 + Math.sin(t * 8) * 0.5);
  rrect(ctx, -5, -2, 10, 20, 5);
  paint(ctx, '#ffffff', 3);
  ctx.restore();
  circle(ctx, 0, -16, 16);
  paint(ctx, '#ffffff', 3);
  ellipse(ctx, 2, -16, 10, 8);
  paint(ctx, '#ffb703', 3);
  circle(ctx, -1, -19, 3);
  paint(ctx, '#ffffff', 0);
  ctx.restore();
}

function drawRocket(ctx, x, y, rot, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const f = 22 + Math.sin(t * 40) * 7;
  ctx.beginPath();
  ctx.moveTo(-13, 28);
  ctx.lineTo(0, 30 + f + 16);
  ctx.lineTo(13, 28);
  paint(ctx, '#ff9f1c', 3);
  ctx.beginPath();
  ctx.moveTo(-7, 28);
  ctx.lineTo(0, 30 + f);
  ctx.lineTo(7, 28);
  paint(ctx, '#ffd23f', 0);

  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 18, 4);
    ctx.lineTo(s * 38, 34);
    ctx.lineTo(s * 16, 28);
    ctx.closePath();
    paint(ctx, '#ff5d73', 4);
  }
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.bezierCurveTo(28, -36, 26, 10, 19, 30);
  ctx.lineTo(-19, 30);
  ctx.bezierCurveTo(-26, 10, -28, -36, 0, -54);
  ctx.closePath();
  paint(ctx, '#f4f6ff', 4);
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.bezierCurveTo(12, -47, 18, -40, 21, -30);
  ctx.lineTo(-21, -30);
  ctx.bezierCurveTo(-18, -40, -12, -47, 0, -54);
  ctx.closePath();
  paint(ctx, '#ff5d73', 4);
  circle(ctx, 0, -6, 11);
  paint(ctx, '#7fd6ff', 4);
  circle(ctx, -3, -9, 3.5);
  paint(ctx, '#ffffff', 0);
  ctx.restore();
}

class Spatiu {
  constructor() {
    this.t = 0;
    this.x = W / 2;
    this.y = H - 110;
    this.vx = 0;
    this.vy = 0;
    this.layers = [0, 1, 2].map(l => Array.from({ length: 45 }, () => ({ x: rand(0, W), y: rand(0, H), r: 0.8 + l * 0.8, p: rand(0, 6) })));
    this.astros = [];
    this.rocks = [];
    this.fx = new Particles();
    this.shake = 0;
    this.score = 0;
    this.aTimer = 0.5;
    this.rTimer = 1.2;
  }

  update(dt, inp) {
    this.t += dt;
    this.vx = approach(this.vx, inp.x * 400, 5, dt);
    this.vy = approach(this.vy, -inp.y * 340, 5, dt);
    this.x = clamp(this.x + this.vx * dt, 40, W - 40);
    this.y = clamp(this.y + this.vy * dt, 70, H - 70);

    this.layers.forEach((layer, l) => {
      for (const s of layer) {
        s.y += (20 + l * 45) * dt;
        if (s.y > H) {
          s.y = -2;
          s.x = rand(0, W);
        }
      }
    });

    this.aTimer -= dt;
    if (this.aTimer <= 0) {
      this.aTimer = rand(1, 1.8);
      this.astros.push({ x: rand(80, W - 80), y: -40, v: rand(45, 75), p: rand(0, 6), got: false });
    }
    this.rTimer -= dt;
    if (this.rTimer <= 0) {
      this.rTimer = rand(0.9, 1.5);
      this.rocks.push(makeRock());
    }

    for (const a of this.astros) {
      a.y += a.v * dt;
      a.x += Math.sin(this.t + a.p) * 20 * dt;
      if (!a.got && Math.hypot(a.x - this.x, a.y - this.y) < 54) {
        a.got = true;
        this.score++;
        this.fx.burst(a.x, a.y, ['#ffffff', '#7fd6ff', '#ffd23f'], 18, 240);
        this.fx.text(a.x, a.y - 40, 'SALVAT!', '#7fd6ff');
      }
    }

    for (const r of this.rocks) {
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.a += r.spin * dt;
      if (!r.hit && Math.hypot(r.x - this.x, r.y - this.y) < r.r + 24) {
        r.hit = true;
        r.vx = (r.x - this.x) * 4;
        r.vy = -120;
        r.spin *= 4;
        this.shake = 0.5;
        this.fx.burst(this.x, this.y - 20, ['#ff9f1c', '#ffd23f', '#9c8b7a'], 20, 280);
        this.fx.text(this.x, this.y - 70, 'AU!', '#ff5d73');
      }
    }

    this.astros = this.astros.filter(a => !a.got && a.y < H + 60);
    this.rocks = this.rocks.filter(r => r.y < H + 80 && r.y > -200);
    this.fx.update(dt);
    this.shake = Math.max(0, this.shake - dt);
  }

  autopilot() {
    let tx = W / 2;
    let ty = H - 140;
    let best = 1e9;
    for (const a of this.astros) {
      const d = Math.hypot(a.x - this.x, a.y - this.y);
      if (a.y > 0 && d < best) {
        best = d;
        tx = a.x;
        ty = a.y + 20;
      }
    }
    let rx = 0;
    let ry = 0;
    for (const r of this.rocks) {
      const dx = this.x - r.x;
      const dy = this.y - r.y;
      const d = Math.hypot(dx, dy);
      if (!r.hit && d < 150) {
        rx += dx / d * (150 - d) / 40;
        ry -= dy / d * (150 - d) / 40;
      }
    }
    return { x: clamp((tx - this.x) / 80 + rx, -1, 1), y: clamp((this.y - ty) / 80 + ry, -1, 1) };
  }

  drawPlanet(ctx, x, y) {
    ctx.beginPath();
    ctx.ellipse(x, y, 104, 24, -0.3, Math.PI, Math.PI * 2);
    ctx.lineWidth = 16;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#ffd23f';
    ctx.stroke();
    const g = ctx.createRadialGradient(x - 20, y - 22, 6, x, y, 62);
    g.addColorStop(0, '#ffc2d6');
    g.addColorStop(1, '#f15bb5');
    circle(ctx, x, y, 60);
    paint(ctx, g, 5);
    ctx.save();
    circle(ctx, x, y, 58);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x - 60, y - 8, 120, 10);
    ctx.fillRect(x - 60, y + 22, 120, 6);
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(x, y, 104, 24, -0.3, 0, Math.PI);
    ctx.lineWidth = 16;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#ffd23f';
    ctx.stroke();
  }

  draw(ctx) {
    ctx.save();
    shakeOffset(ctx, this.shake);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b1033');
    g.addColorStop(1, '#3a1670');
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, W + 40, H + 40);
    glow(ctx, 220, 160, 280, 'rgba(241,91,181,0.35)');
    glow(ctx, 760, 400, 260, 'rgba(63,169,245,0.3)');
    ctx.fillStyle = '#ffffff';
    for (const layer of this.layers) {
      for (const s of layer) {
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(this.t * 3 + s.p);
        circle(ctx, s.x, s.y, s.r);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    this.drawPlanet(ctx, 840, 130);

    for (const r of this.rocks) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.a);
      ctx.beginPath();
      for (const p of r.pts) ctx.lineTo(p[0], p[1]);
      ctx.closePath();
      paint(ctx, '#9c8b7a', 4);
      for (const c of r.craters) {
        circle(ctx, c[0], c[1], c[2]);
        paint(ctx, '#7d6c5c', 3);
      }
      ctx.restore();
    }
    for (const a of this.astros) drawAstro(ctx, a.x, a.y, this.t + a.p);
    drawRocket(ctx, this.x, this.y, this.vx / 1400, this.t);
    this.fx.draw(ctx);
    ctx.restore();

    pill(ctx, 20, 18, 'Salvați: ' + this.score, '#3fa9f5');
  }
}
