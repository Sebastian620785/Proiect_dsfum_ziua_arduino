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

function drawUfo(ctx, u, t) {
  ctx.save();
  ctx.translate(u.x, u.y);
  ctx.rotate(Math.sin(t * 4 + u.phase) * 0.08);
  // Cupolă cu extraterestru verde
  ctx.beginPath();
  ctx.arc(0, -6, 22, Math.PI, 0);
  paint(ctx, '#a6f4dc', 4);
  // Cap extraterestru
  circle(ctx, 0, -14, 10);
  paint(ctx, '#5cd46a', 3);
  circle(ctx, -4, -15, 2.5);
  circle(ctx, 4, -15, 2.5);
  ctx.fillStyle = INK;
  ctx.fill();
  // Corp farfurie
  ellipse(ctx, 0, 2, 42, 14);
  paint(ctx, '#8b5cf6', 4);
  // Luminițe
  for (let i = -2; i <= 2; i++) {
    circle(ctx, i * 14, 3, 4);
    paint(ctx, (Math.floor(t * 8) + i) % 2 === 0 ? '#ffd23f' : '#ff5d73', 2);
  }
  // Încărcare laser
  if (u.charge > 0) {
    const r = 6 + (1 - u.charge / 0.65) * 10;
    glow(ctx, 0, 18, r * 2.5, 'rgba(92,255,140,0.8)');
    circle(ctx, 0, 18, r);
    paint(ctx, '#5cff8c', 2);
  }
  ctx.restore();
}

class Spatiu {
  constructor(opts) {
    this.preview = !!(opts && opts.preview);
    this.t = 0;
    this.x = W / 2;
    this.y = H - 110;
    this.vx = 0;
    this.vy = 0;
    this.layers = [0, 1, 2].map(l => Array.from({ length: 45 }, () => ({ x: rand(0, W), y: rand(0, H), r: 0.8 + l * 0.8, p: rand(0, 6) })));
    this.astros = [];
    this.rocks = [];
    this.ufos = [];
    this.lasers = [];
    this.comets = [];
    this.cometWarnings = [];
    this.pickups = []; // shield, magnet, heart
    this.fx = new Particles();
    this.shake = 0;
    this.score = 0;
    this.lives = 3;
    this.maxLives = 3;
    this.invuln = 0;
    this.shield = false;
    this.magnet = 0;
    this.level = 1;
    this.done = false;
    this.result = null;
    this.aTimer = 0.5;
    this.rTimer = 1.2;
    this.ufoTimer = 4.5;
    this.cometTimer = 7.0;
    this.pickupTimer = 6.5;
  }

  takeHit(hitX, hitY) {
    if (this.preview || this.invuln > 0) return;
    if (this.shield) {
      this.shield = false;
      this.invuln = 0.9;
      this.shake = 0.35;
      if (typeof SFX !== 'undefined') SFX.levelUp();
      this.fx.burst(hitX, hitY, ['#7fd6ff', '#ffffff', '#3fa9f5'], 24, 280);
      this.fx.text(this.x, this.y - 70, 'SCUT!', '#7fd6ff', 32);
      return;
    }
    this.lives = Math.max(0, this.lives - 1);
    this.invuln = 1.6;
    this.shake = 0.6;
    if (typeof Pad !== 'undefined') {
      Pad.setLed(String(this.lives));
      Pad.setLed('HIT');
    }
    if (typeof SFX !== 'undefined') SFX.hit();
    this.fx.burst(hitX, hitY, ['#ff9f1c', '#ffd23f', '#ff5d73'], 22, 280);
    this.fx.text(this.x, this.y - 70, '-1 ♥', '#ff5d73', 34);
    if (this.lives <= 0) {
      this.done = true;
      this.result = { value: this.score, unit: 'pct', reason: 'out_of_lives' };
    }
  }

  update(dt, inp) {
    this.t += dt;
    this.fx.update(dt);
    this.shake = Math.max(0, this.shake - dt);
    if (this.done) return;

    if (!this.preview) {
      this.invuln = Math.max(0, this.invuln - dt);
      this.magnet = Math.max(0, this.magnet - dt);
    }

    this.level = 1 + Math.floor(this.t / 16);
    const diff = this.preview ? 0.2 : clamp(this.t / 75, 0, 1.5);
    this.vx = approach(this.vx, inp.x * 420, 5.2, dt);
    this.vy = approach(this.vy, -inp.y * 360, 5.2, dt);
    this.x = clamp(this.x + this.vx * dt, 40, W - 40);
    this.y = clamp(this.y + this.vy * dt, 70, H - 70);

    this.layers.forEach((layer, l) => {
      for (const s of layer) {
        s.y += (20 + l * 45) * (1 + diff * 0.45) * dt;
        if (s.y > H) {
          s.y = -2;
          s.x = rand(0, W);
        }
      }
    });

    // Astronauți
    this.aTimer -= dt;
    if (this.aTimer <= 0) {
      this.aTimer = Math.max(0.65, rand(1.0 - diff * 0.2, 1.7 - diff * 0.35));
      this.astros.push({ x: rand(80, W - 80), y: -40, v: rand(48, 78) * (1 + diff * 0.2), p: rand(0, 6), got: false });
    }

    // Asteroizi
    this.rTimer -= dt;
    if (this.rTimer <= 0) {
      this.rTimer = Math.max(0.32, rand(0.95 - diff * 0.4, 1.45 - diff * 0.55));
      const rock = makeRock();
      rock.vy *= 1 + diff * 0.75;
      rock.vx *= 1 + diff * 0.35;
      this.rocks.push(rock);
    }

    // OZN-uri extraterestre cu lasere!
    if (!this.preview) {
      this.ufoTimer -= dt;
      const maxUfos = this.level >= 3 ? 2 : 1;
      if (this.ufoTimer <= 0 && this.ufos.length < maxUfos) {
        this.ufoTimer = Math.max(3.5, rand(6.0, 9.5) - diff * 2.0);
        const fromLeft = Math.random() < 0.5;
        this.ufos.push({
          x: fromLeft ? -60 : W + 60,
          y: rand(96, 150),
          vx: (fromLeft ? 1 : -1) * rand(110, 165),
          phase: rand(0, 6),
          shotsLeft: 2 + (this.level >= 2 ? 1 : 0),
          fireCd: rand(1.0, 1.6),
          charge: 0,
          leaving: false
        });
      }
    }

    for (const u of this.ufos) {
      u.x += u.vx * dt;
      if (!u.leaving) {
        if (u.x < 90 && u.vx < 0) u.vx = -u.vx;
        if (u.x > W - 90 && u.vx > 0) u.vx = -u.vx;
        if (u.charge > 0) {
          u.charge -= dt;
          if (u.charge <= 0) {
            const dx = this.x - u.x;
            const dy = Math.max(120, this.y - u.y);
            const len = Math.hypot(dx, dy);
            const sp = 360 + diff * 110;
            this.lasers.push({
              x: u.x,
              y: u.y + 18,
              vx: (dx / len) * sp * 0.45, // țintește ușor spre jucător, dar corect de evitat
              vy: (dy / len) * sp,
              hit: false
            });
            if (typeof SFX !== 'undefined') SFX.click();
            u.shotsLeft--;
            if (u.shotsLeft <= 0) {
              u.leaving = true;
              u.vx = u.x < W / 2 ? -280 : 280;
            } else {
              u.fireCd = Math.max(0.9, 1.8 - diff * 0.45);
            }
          }
        } else {
          u.fireCd -= dt;
          if (u.fireCd <= 0 && u.x > 80 && u.x < W - 80) {
            u.charge = 0.65;
          }
        }
      }
    }
    this.ufos = this.ufos.filter(u => !u.leaving || (u.x > -100 && u.x < W + 100));

    // Lasere OZN
    for (const l of this.lasers) {
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      if (!l.hit && Math.hypot(l.x - this.x, l.y - this.y) < 34) {
        l.hit = true;
        this.takeHit(l.x, l.y);
      }
    }
    this.lasers = this.lasers.filter(l => !l.hit && l.y < H + 40 && l.x > -40 && l.x < W + 40);

    // Comete rapide cu avertisment
    if (!this.preview) {
      this.cometTimer -= dt;
      if (this.cometTimer <= 0) {
        this.cometTimer = Math.max(3.8, rand(6.5, 10.0) - diff * 2.2);
        this.cometWarnings.push({ x: rand(90, W - 90), timer: 0.85 });
      }
    }
    for (const cw of this.cometWarnings) {
      cw.timer -= dt;
      if (cw.timer <= 0) {
        this.comets.push({ x: cw.x, y: -50, vy: 500 + diff * 130, r: 22, hit: false });
      }
    }
    this.cometWarnings = this.cometWarnings.filter(cw => cw.timer > 0);
    for (const cm of this.comets) {
      cm.y += cm.vy * dt;
      if (!cm.hit && Math.hypot(cm.x - this.x, cm.y - this.y) < cm.r + 24) {
        cm.hit = true;
        this.takeHit(cm.x, cm.y);
      }
    }
    this.comets = this.comets.filter(cm => !cm.hit && cm.y < H + 90);

    // Power-ups (Scut, Magnet, Inimă)
    if (!this.preview) {
      this.pickupTimer -= dt;
      if (this.pickupTimer <= 0) {
        this.pickupTimer = rand(6.5, 10.0);
        const r = Math.random();
        let type = 'magnet';
        if (r < 0.42 && !this.shield) type = 'shield';
        else if (r > 0.78 && this.lives < this.maxLives) type = 'heart';
        this.pickups.push({ type, x: rand(90, W - 90), y: -40, vy: 95, got: false });
      }
    }
    for (const pk of this.pickups) {
      pk.y += pk.vy * dt;
      if (!pk.got && Math.hypot(pk.x - this.x, pk.y - this.y) < 46) {
        pk.got = true;
        if (pk.type === 'shield') {
          this.shield = true;
          this.fx.text(this.x, this.y - 60, 'SCUT!', '#7fd6ff', 32);
        } else if (pk.type === 'magnet') {
          this.magnet = 6.0;
          this.fx.text(this.x, this.y - 60, 'MAGNET!', '#f15bb5', 32);
        } else if (this.lives < this.maxLives) {
          this.lives++;
          if (typeof Pad !== 'undefined') Pad.setLed(String(this.lives));
          this.fx.text(this.x, this.y - 60, '+1 ♥', '#ff5d73', 32);
        }
        if (typeof Pad !== 'undefined') Pad.setLed('STAR');
        if (typeof SFX !== 'undefined') SFX.levelUp();
        this.fx.burst(pk.x, pk.y, ['#7fd6ff', '#f15bb5', '#ffd23f'], 20, 240);
      }
    }
    this.pickups = this.pickups.filter(pk => !pk.got && pk.y < H + 60);

    // Update astronauți (+ magnet!)
    for (const a of this.astros) {
      a.y += a.v * dt;
      a.x += Math.sin(this.t + a.p) * 20 * dt;
      if (this.magnet > 0) {
        const dx = this.x - a.x;
        const dy = this.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 1 && d < 280) {
          a.x += (dx / d) * 320 * dt;
          a.y += (dy / d) * 320 * dt;
        }
      }
      if (!a.got && Math.hypot(a.x - this.x, a.y - this.y) < 54) {
        a.got = true;
        this.score += 10;
        if (!this.preview) {
          if (typeof Pad !== 'undefined') Pad.setLed('STAR');
          if (typeof SFX !== 'undefined') SFX.coin();
        }
        this.fx.burst(a.x, a.y, ['#ffffff', '#7fd6ff', '#ffd23f'], 18, 240);
        this.fx.text(a.x, a.y - 40, '+10 SALVAT!', '#7fd6ff');
      }
    }

    // Update asteroizi
    for (const r of this.rocks) {
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.a += r.spin * dt;
      if (!r.hit && Math.hypot(r.x - this.x, r.y - this.y) < r.r + 24) {
        r.hit = true;
        r.vx = (r.x - this.x) * 4;
        r.vy = -120;
        r.spin *= 4;
        if (this.preview) {
          this.shake = 0.4;
          this.fx.text(this.x, this.y - 70, 'AU!', '#ff5d73');
        } else {
          this.takeHit(this.x, this.y - 20);
        }
      }
    }

    this.astros = this.astros.filter(a => !a.got && a.y < H + 60);
    this.rocks = this.rocks.filter(r => r.y < H + 80 && r.y > -200);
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

    // Comete
    for (const cm of this.comets) {
      ctx.beginPath();
      ctx.moveTo(cm.x - 16, cm.y);
      ctx.lineTo(cm.x, cm.y - 85);
      ctx.lineTo(cm.x + 16, cm.y);
      paint(ctx, '#ff9f1c', 0);
      glow(ctx, cm.x, cm.y, 44, 'rgba(255,93,115,0.7)');
      circle(ctx, cm.x, cm.y, cm.r);
      paint(ctx, '#ff5d73', 4);
      circle(ctx, cm.x, cm.y, cm.r * 0.5);
      paint(ctx, '#ffd23f', 0);
    }

    // Power-ups
    for (const pk of this.pickups) {
      if (pk.type === 'shield') {
        glow(ctx, pk.x, pk.y, 42, 'rgba(127,214,255,0.65)');
        circle(ctx, pk.x, pk.y, 21);
        paint(ctx, '#3fa9f5', 4);
        drawShieldIcon(ctx, pk.x, pk.y);
      } else if (pk.type === 'magnet') {
        glow(ctx, pk.x, pk.y, 42, 'rgba(241,91,181,0.65)');
        circle(ctx, pk.x, pk.y, 21);
        paint(ctx, '#f15bb5', 4);
        drawMagnetIcon(ctx, pk.x, pk.y);
      } else {
        glow(ctx, pk.x, pk.y, 40, 'rgba(255,93,115,0.6)');
        drawHeart(ctx, pk.x, pk.y, 26, true);
      }
    }

    // Asteroizi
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

    // Lasere OZN
    for (const l of this.lasers) {
      glow(ctx, l.x, l.y, 26, 'rgba(92,255,140,0.75)');
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(Math.atan2(l.vy, l.vx) - Math.PI / 2);
      rrect(ctx, -5, -18, 10, 36, 5);
      paint(ctx, '#5cff8c', 3);
      ctx.restore();
    }

    // OZN-uri
    for (const u of this.ufos) drawUfo(ctx, u, this.t);

    // Astronauți
    for (const a of this.astros) drawAstro(ctx, a.x, a.y, this.t + a.p);

    // Aura magnet
    if (this.magnet > 0) {
      circle(ctx, this.x, this.y, 76 + Math.sin(this.t * 10) * 6);
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = '#f15bb5';
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Racheta jucătorului
    if (this.invuln <= 0 || Math.floor(this.t * 16) % 2 === 0) {
      drawRocket(ctx, this.x, this.y, this.vx / 1400, this.t);
    }

    // Scut
    if (this.shield) {
      circle(ctx, this.x, this.y - 6, 56 + Math.sin(this.t * 8) * 3);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#7fd6ff';
      ctx.fillStyle = 'rgba(127,214,255,0.22)';
      ctx.fill();
      ctx.stroke();
    }

    // Avertismente Comete
    for (const cw of this.cometWarnings) {
      if (Math.floor(this.t * 14) % 2 === 0) {
        drawWarningTag(ctx, cw.x, 86, 'COMETĂ', '#ff5d73');
      }
    }

    this.fx.draw(ctx);
    ctx.restore();

    pill(ctx, 20, 18, '★ ' + this.score + ' pct', '#3fa9f5');
    if (!this.preview) drawHudCenter(ctx, this.lives, this.maxLives, 'VAL ' + this.level, '#8b5cf6');
  }
}
