const MC = 13;
const MR = 7;
const CELL = 60;
const BX = (W - MC * CELL) / 2;
const BY = 92;
const BALL_R = 13;

class Labirint {
  constructor() {
    this.t = 0;
    this.hideTilt = true;
    this.fx = new Particles();
    this.score = 0;
    this.level = 0;
    this.tx = 0;
    this.ty = 0;
    this.newMaze();
  }

  newMaze() {
    const cells = [];
    for (let i = 0; i < MC * MR; i++) cells.push({ n: true, e: true, s: true, w: true, seen: false });
    const stack = [0];
    cells[0].seen = true;
    while (stack.length) {
      const i = stack[stack.length - 1];
      const cx = i % MC;
      const cy = Math.floor(i / MC);
      const opts = [];
      if (cy > 0 && !cells[i - MC].seen) opts.push([i - MC, 'n', 's']);
      if (cx < MC - 1 && !cells[i + 1].seen) opts.push([i + 1, 'e', 'w']);
      if (cy < MR - 1 && !cells[i + MC].seen) opts.push([i + MC, 's', 'n']);
      if (cx > 0 && !cells[i - 1].seen) opts.push([i - 1, 'w', 'e']);
      if (!opts.length) {
        stack.pop();
        continue;
      }
      const [j, a, b] = pick(opts);
      cells[i][a] = false;
      cells[j][b] = false;
      cells[j].seen = true;
      stack.push(j);
    }
    this.cells = cells;

    this.walls = [];
    for (let i = 0; i < cells.length; i++) {
      const x = BX + (i % MC) * CELL;
      const y = BY + Math.floor(i / MC) * CELL;
      if (cells[i].n) this.walls.push([x - 5, y - 5, CELL + 10, 10]);
      if (cells[i].w) this.walls.push([x - 5, y - 5, 10, CELL + 10]);
      if (i >= MC * (MR - 1) && cells[i].s) this.walls.push([x - 5, y + CELL - 5, CELL + 10, 10]);
      if (i % MC === MC - 1 && cells[i].e) this.walls.push([x + CELL - 5, y - 5, 10, CELL + 10]);
    }

    this.bx = BX + CELL / 2;
    this.by = BY + CELL / 2;
    this.vx = 0;
    this.vy = 0;
    this.goal = [BX + (MC - 0.5) * CELL, BY + (MR - 0.5) * CELL];
    this.stars = [];
    while (this.stars.length < 6) {
      const i = 1 + Math.floor(Math.random() * (cells.length - 2));
      if (!this.stars.some(s => s.i === i)) {
        this.stars.push({ i, x: BX + (i % MC + 0.5) * CELL, y: BY + (Math.floor(i / MC) + 0.5) * CELL, got: false });
      }
    }
    this.won = 0;
    this.board = this.renderBoard();
  }

  renderBoard() {
    const c = document.createElement('canvas');
    c.width = W * 2;
    c.height = H * 2;
    const ctx = c.getContext('2d');
    ctx.scale(2, 2);
    const bw = MC * CELL;
    const bh = MR * CELL;

    rrect(ctx, BX - 18, BY - 14, bw + 52, bh + 52, 26);
    ctx.fillStyle = 'rgba(29,43,83,0.45)';
    ctx.fill();
    rrect(ctx, BX - 26, BY - 26, bw + 52, bh + 52, 26);
    paint(ctx, '#c97a32', 5);
    const wood = ctx.createLinearGradient(0, BY, 0, BY + bh);
    wood.addColorStop(0, '#f6d398');
    wood.addColorStop(1, '#e6ad66');
    rrect(ctx, BX - 8, BY - 8, bw + 16, bh + 16, 12);
    paint(ctx, wood, 4);

    ctx.save();
    rrect(ctx, BX - 8, BY - 8, bw + 16, bh + 16, 12);
    ctx.clip();
    ctx.strokeStyle = 'rgba(160,95,30,0.16)';
    ctx.lineWidth = 3;
    for (let y = BY; y < BY + bh; y += 14) {
      ctx.beginPath();
      for (let x = BX - 8; x <= BX + bw + 8; x += 12) ctx.lineTo(x, y + Math.sin(x * 0.03 + y) * 4);
      ctx.stroke();
    }
    ctx.restore();

    circle(ctx, BX + CELL / 2, BY + CELL / 2, 22);
    ctx.fillStyle = 'rgba(60,207,110,0.45)';
    ctx.fill();
    const hole = ctx.createRadialGradient(this.goal[0], this.goal[1], 4, this.goal[0], this.goal[1], 24);
    hole.addColorStop(0, '#000000');
    hole.addColorStop(1, '#3b2a52');
    circle(ctx, this.goal[0], this.goal[1], 22);
    paint(ctx, hole, 5);

    ctx.fillStyle = 'rgba(90,45,0,0.3)';
    for (const w of this.walls) {
      rrect(ctx, w[0] + 4, w[1] + 6, w[2], w[3], 5);
      ctx.fill();
    }
    ctx.beginPath();
    for (const w of this.walls) ctx.roundRect(w[0], w[1], w[2], w[3], 5);
    ctx.lineWidth = 7;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fillStyle = '#2ec4b6';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (const w of this.walls) ctx.fillRect(w[0] + 2, w[1] + 2, w[2] - 4, 3);
    return c;
  }

  collide(w) {
    const cx = clamp(this.bx, w[0], w[0] + w[2]);
    const cy = clamp(this.by, w[1], w[1] + w[3]);
    const dx = this.bx - cx;
    const dy = this.by - cy;
    const d = Math.hypot(dx, dy);
    if (d >= BALL_R || d === 0) return;
    const nx = dx / d;
    const ny = dy / d;
    this.bx = cx + nx * BALL_R;
    this.by = cy + ny * BALL_R;
    const vn = this.vx * nx + this.vy * ny;
    if (vn < 0) {
      this.vx -= 1.4 * vn * nx;
      this.vy -= 1.4 * vn * ny;
    }
  }

  update(dt, inp) {
    this.t += dt;
    this.tx = approach(this.tx, inp.x, 6, dt);
    this.ty = approach(this.ty, inp.y, 6, dt);
    this.fx.update(dt, 300);
    if (this.won > 0) {
      this.won -= dt;
      if (this.won <= 0) this.newMaze();
      return;
    }

    const steps = 3;
    const h = dt / steps;
    for (let k = 0; k < steps; k++) {
      this.vx += inp.x * 1000 * h;
      this.vy -= inp.y * 1000 * h;
      const f = Math.exp(-1.8 * h);
      this.vx *= f;
      this.vy *= f;
      const sp = Math.hypot(this.vx, this.vy);
      if (sp > 460) {
        this.vx *= 460 / sp;
        this.vy *= 460 / sp;
      }
      this.bx += this.vx * h;
      this.by += this.vy * h;
      for (const w of this.walls) this.collide(w);
    }

    for (const s of this.stars) {
      if (!s.got && Math.hypot(s.x - this.bx, s.y - this.by) < 28) {
        s.got = true;
        this.score++;
        this.fx.burst(s.x, s.y, ['#ffd23f', '#ffffff'], 14, 200);
        this.fx.text(s.x, s.y - 30, '+1', '#ffd23f');
      }
    }

    if (Math.hypot(this.bx - this.goal[0], this.by - this.goal[1]) < 18) {
      this.won = 1.8;
      this.level++;
      this.fx.burst(this.goal[0], this.goal[1], ['#ff5d73', '#ffd23f', '#2ec4b6', '#8b5cf6', '#3fa9f5'], 70, 460);
      this.fx.text(W / 2, H / 2, 'BRAVO!', '#ffd23f', 72);
    }
  }

  autopilot() {
    if (this.won > 0) return { x: 0, y: 0 };
    const col = clamp(Math.floor((this.bx - BX) / CELL), 0, MC - 1);
    const row = clamp(Math.floor((this.by - BY) / CELL), 0, MR - 1);
    const start = col + row * MC;
    const goal = MC * MR - 1;
    const prev = new Array(MC * MR).fill(-1);
    const queue = [start];
    prev[start] = start;
    while (queue.length) {
      const i = queue.shift();
      if (i === goal) break;
      for (const [dir, j] of [['n', i - MC], ['e', i + 1], ['s', i + MC], ['w', i - 1]]) {
        if (!this.cells[i][dir] && prev[j] === -1) {
          prev[j] = i;
          queue.push(j);
        }
      }
    }
    let n = goal;
    while (n !== start && prev[n] !== start) n = prev[n];
    const tx = BX + (n % MC + 0.5) * CELL;
    const ty = BY + (Math.floor(n / MC) + 0.5) * CELL;
    return {
      x: clamp((tx - this.bx) / 25 - this.vx / 180, -1, 1),
      y: clamp((this.by - ty) / 25 + this.vy / 180, -1, 1)
    };
  }

  draw(ctx) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#8b5cf6');
    g.addColorStop(1, '#f15bb5');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let x = 20; x < W; x += 40) {
      for (let y = 20; y < H; y += 40) {
        circle(ctx, x, y, 4);
        ctx.fill();
      }
    }

    ctx.save();
    ctx.translate(this.tx * 6, -this.ty * 6);
    ctx.drawImage(this.board, 0, 0, W, H);

    const [gx, gy] = this.goal;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx + 14, gy - 4);
    ctx.lineTo(gx + 14, gy - 50);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx + 14, gy - 50);
    ctx.quadraticCurveTo(gx + 30, gy - 46 + Math.sin(this.t * 6) * 4, gx + 44, gy - 42);
    ctx.lineTo(gx + 14, gy - 32);
    ctx.closePath();
    paint(ctx, '#ff5d73', 3);

    for (const s of this.stars) {
      if (s.got) continue;
      star(ctx, s.x, s.y, 15, Math.sin(this.t * 2 + s.i) * 0.3);
      paint(ctx, '#ffd23f', 3);
    }

    let bx = this.bx;
    let by = this.by;
    let r = BALL_R;
    if (this.won > 0) {
      const k = clamp((1.8 - this.won) / 0.4, 0, 1);
      bx += (gx - bx) * k;
      by += (gy - by) * k;
      r *= 1 - k * 0.6;
    }
    ellipse(ctx, bx - this.tx * 5 + 4, by + this.ty * 5 + 6, r, r * 0.85);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fill();
    const bg = ctx.createRadialGradient(bx - 5, by - 6, 1, bx, by, r + 2);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.35, '#9ad0ff');
    bg.addColorStop(1, '#2f6fd6');
    circle(ctx, bx, by, r);
    paint(ctx, bg, 3);
    this.fx.draw(ctx);
    ctx.restore();

    pill(ctx, 20, 18, 'Nivel ' + (this.level + 1), '#ff5d73');
    pill(ctx, W - 20, 18, '★ ' + this.score, '#ffb703', true);
  }
}
