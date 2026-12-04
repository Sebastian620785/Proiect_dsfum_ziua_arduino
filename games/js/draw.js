const W = 960;
const H = 540;
const INK = '#1d2b53';
const FONT = '"Segoe UI Black", "Arial Black", sans-serif';

function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function approach(v, target, rate, dt) { return v + (target - v) * Math.min(1, rate * dt); }

function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function ellipse(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); }

function paint(ctx, fill, lw, stroke) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw !== 0) {
    ctx.lineWidth = lw || 4;
    ctx.strokeStyle = stroke || INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function star(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + i * Math.PI / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.48 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function cloud(ctx, x, y, s) {
  const parts = [[0, 0, 30], [32, -16, 36], [68, 0, 28], [34, 10, 30]];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  for (const p of parts) {
    ctx.moveTo(p[0] + p[2], p[1]);
    ctx.arc(p[0], p[1], p[2], 0, Math.PI * 2);
  }
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();
}

function outlinedText(ctx, text, x, y, size, color, align) {
  ctx.font = '900 ' + size + 'px ' + FONT;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size / 4;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function pill(ctx, x, y, text, color, right) {
  ctx.font = '900 24px ' + FONT;
  const w = ctx.measureText(text).width + 40;
  if (right) x -= w;
  rrect(ctx, x, y + 5, w, 44, 22);
  ctx.fillStyle = INK;
  ctx.fill();
  rrect(ctx, x, y, w, 44, 22);
  paint(ctx, color, 4);
  outlinedText(ctx, text, x + 20, y + 23, 24, '#fff');
}

function shakeOffset(ctx, s) {
  if (s > 0) ctx.translate(rand(-1, 1) * s * 18, rand(-1, 1) * s * 18);
}

class Particles {
  constructor() { this.list = []; }

  burst(x, y, colors, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(speed * 0.3, speed);
      this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.5, 0.9), max: 0.9, r: rand(4, 8), c: colors[i % colors.length] });
    }
  }

  text(x, y, t, c, size) {
    this.list.push({ x, y, vx: 0, vy: -70, life: 1, max: 1, text: t, c, size: size || 30 });
  }

  update(dt, g) {
    for (const p of this.list) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (!p.text) p.vy += (g || 0) * dt;
      p.life -= dt;
    }
    this.list = this.list.filter(p => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = clamp(p.life / p.max * 1.6, 0, 1);
      if (p.text) {
        outlinedText(ctx, p.text, p.x, p.y, p.size, p.c, 'center');
      } else {
        circle(ctx, p.x, p.y, p.r);
        ctx.fillStyle = p.c;
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
