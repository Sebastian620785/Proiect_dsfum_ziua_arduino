function badge3d(ctx) {
  rrect(ctx, W - 300, 20, 280, 50, 25);
  ctx.fillStyle = INK;
  ctx.fill();
  outlinedText(ctx, '3D · 2 JUCĂTORI', W - 160, 46, 26, '#ffd23f', 'center');
}

class PosterTancuri {
  constructor() {
    this.t = 0;
    this.shots = [];
    this.timer = 0;
  }

  update(dt) {
    this.t += dt;
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 1.4;
      this.shots.push({ x: 400, life: 1 });
    }
    for (const s of this.shots) {
      s.x += 900 * dt;
      s.life -= dt;
    }
    this.shots = this.shots.filter(s => s.life > 0 && s.x < W + 40);
  }

  autopilot() {
    return { x: 0, y: 0 };
  }

  tank(ctx, x, y, color, mark, flip, recoil) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip, 1);
    rrect(ctx, -150, 10, 300, 60, 30);
    paint(ctx, '#2b2b28', 5);
    for (let i = 0; i < 6; i++) {
      circle(ctx, -118 + i * 47, 40, 20);
      paint(ctx, '#4a4d48', 4);
    }
    ctx.beginPath();
    ctx.moveTo(-160, 10);
    ctx.lineTo(-140, -30);
    ctx.lineTo(150, -30);
    ctx.lineTo(175, 10);
    ctx.closePath();
    paint(ctx, color, 5);
    rrect(ctx, 140 - recoil, -82, 210, 18, 8);
    paint(ctx, '#3c3f3b', 5);
    ctx.beginPath();
    ctx.moveTo(-80, -30);
    ctx.lineTo(-60, -95);
    ctx.lineTo(90, -95);
    ctx.lineTo(130, -30);
    ctx.closePath();
    paint(ctx, color, 5);
    rrect(ctx, -70, -62, 190, 14, 6);
    paint(ctx, mark, 4);
    rrect(ctx, -30, -118, 60, 24, 10);
    paint(ctx, color, 5);
    ctx.restore();
  }

  draw(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#6c9fd0');
    g.addColorStop(0.7, '#e7dcc4');
    g.addColorStop(1, '#a8915f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#9fb59a';
    ctx.beginPath();
    ctx.moveTo(0, 360);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 330 + Math.sin(x * 0.012) * 30);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
    ctx.fillStyle = '#8f7a52';
    ctx.fillRect(0, 430, W, H - 430);
    const recoil = Math.max(0, (this.timer - 1.15) * 120);
    this.tank(ctx, 250, 380, '#6b6f3a', '#e63946', 1, recoil);
    this.tank(ctx, 760, 400, '#4e5b52', '#3a86ff', -1, 0);
    for (const s of this.shots) {
      glow(ctx, s.x, 305, 40, 'rgba(255,200,90,0.8)');
      circle(ctx, s.x, 305, 9);
      paint(ctx, '#ffe08a', 3);
    }
    if (this.timer > 1.15) {
      glow(ctx, 610, 305, 70, 'rgba(255,170,60,0.9)');
    }
    badge3d(ctx);
  }
}

class PosterCurse3D {
  constructor() {
    this.t = 0;
  }

  update(dt) {
    this.t += dt;
  }

  autopilot() {
    return { x: 0, y: 0 };
  }

  car(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ellipse(ctx, 0, 62, 150, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-150, 40);
    ctx.lineTo(-140, -5);
    ctx.lineTo(-60, -15);
    ctx.lineTo(-20, -55);
    ctx.lineTo(60, -55);
    ctx.lineTo(110, -12);
    ctx.lineTo(155, 0);
    ctx.lineTo(160, 40);
    ctx.closePath();
    paint(ctx, color, 5);
    ctx.beginPath();
    ctx.moveTo(-10, -48);
    ctx.lineTo(55, -48);
    ctx.lineTo(95, -14);
    ctx.lineTo(-45, -14);
    ctx.closePath();
    paint(ctx, '#1b2b3d', 4);
    rrect(ctx, -165, -40, 50, 10, 4);
    paint(ctx, color, 4);
    for (const wx of [-90, 95]) {
      circle(ctx, wx, 42, 28);
      paint(ctx, '#15171a', 5);
      circle(ctx, wx, 42, 14);
      paint(ctx, '#c9ccd1', 3);
    }
    rrect(ctx, 140, 4, 18, 10, 4);
    paint(ctx, '#fff2c0', 3);
    ctx.restore();
  }

  draw(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#4f86c6');
    g.addColorStop(0.6, '#f3d9b8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#6fae55';
    ctx.fillRect(0, 300, W, H - 300);
    ctx.fillStyle = '#3d4047';
    ctx.beginPath();
    ctx.moveTo(430, 300);
    ctx.lineTo(530, 300);
    ctx.lineTo(W + 200, H);
    ctx.lineTo(-200, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    const off = (this.t * 300) % 120;
    for (let i = 0; i < 6; i++) {
      const k = (i * 120 + off) / 720;
      const y = 300 + k * k * 260;
      const w = 4 + k * 20;
      ctx.fillRect(480 - w / 2, y, w, 10 + k * 40);
    }
    this.car(ctx, 300, 400 + Math.sin(this.t * 9) * 2, 1.1, '#e63946');
    this.car(ctx, 690, 360 + Math.sin(this.t * 9 + 1) * 2, 0.8, '#2f7bff');
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      const y = 340 + i * 30;
      const x = ((this.t * 900 + i * 170) % (W + 200)) - 200;
      ctx.fillRect(W - x, y, 120, 4);
    }
    badge3d(ctx);
  }
}
