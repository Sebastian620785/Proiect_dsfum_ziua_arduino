const MAZE_LEVELS = [
  { cols: 9, rows: 5, cell: 76, stars: 4 },
  { cols: 11, rows: 6, cell: 66, stars: 5 },
  { cols: 13, rows: 7, cell: 58, stars: 6 }
];
const BALL_R = 13;

class Labirint {
  constructor(opts) {
    this.preview = !!(opts && opts.preview);
    this.t = 0;
    this.hideTilt = true;
    this.fx = new Particles();
    this.score = 0;
    this.level = 0;
    this.totalLevels = MAZE_LEVELS.length;
    this.elapsed = 0;
    this.bonusSec = 0;
    this.done = false;
    this.result = null;
    this.tx = 0;
    this.ty = 0;
    this.newMaze();
  }

  newMaze() {
    const cfg = MAZE_LEVELS[this.preview ? 1 : clamp(this.level, 0, MAZE_LEVELS.length - 1)];
    this.mc = cfg.cols;
    this.mr = cfg.rows;
    this.cell = cfg.cell;
    this.bx0 = (W - this.mc * this.cell) / 2;
    this.by0 = 88 + (424 - this.mr * this.cell) / 2;

    const cells = [];
    for (let i = 0; i < this.mc * this.mr; i++) cells.push({ n: true, e: true, s: true, w: true, seen: false });
    const stack = [0];
    cells[0].seen = true;
    while (stack.length) {
      const i = stack[stack.length - 1];
      const cx = i % this.mc;
      const cy = Math.floor(i / this.mc);
      const opts = [];
      if (cy > 0 && !cells[i - this.mc].seen) opts.push([i - this.mc, 'n', 's']);
      if (cx < this.mc - 1 && !cells[i + 1].seen) opts.push([i + 1, 'e', 'w']);
      if (cy < this.mr - 1 && !cells[i + this.mc].seen) opts.push([i + this.mc, 's', 'n']);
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
      const x = this.bx0 + (i % this.mc) * this.cell;
      const y = this.by0 + Math.floor(i / this.mc) * this.cell;
      if (cells[i].n) this.walls.push([x - 5, y - 5, this.cell + 10, 10]);
      if (cells[i].w) this.walls.push([x - 5, y - 5, 10, this.cell + 10]);
      if (i >= this.mc * (this.mr - 1) && cells[i].s) this.walls.push([x - 5, y + this.cell - 5, this.cell + 10, 10]);
      if (i % this.mc === this.mc - 1 && cells[i].e) this.walls.push([x + this.cell - 5, y - 5, 10, this.cell + 10]);
    }

    this.bx = this.bx0 + this.cell / 2;
    this.by = this.by0 + this.cell / 2;
    this.vx = 0;
    this.vy = 0;
    this.goal = [this.bx0 + (this.mc - 0.5) * this.cell, this.by0 + (this.mr - 0.5) * this.cell];
    this.stars = [];
    while (this.stars.length < cfg.stars) {
      const i = 1 + Math.floor(Math.random() * (cells.length - 2));
      if (!this.stars.some(s => s.i === i)) {
        this.stars.push({
          i,
          x: this.bx0 + (i % this.mc + 0.5) * this.cell,
          y: this.by0 + (Math.floor(i / this.mc) + 0.5) * this.cell,
          got: false
        });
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
    const bw = this.mc * this.cell;
    const bh = this.mr * this.cell;
    const bx = this.bx0;
    const by = this.by0;

    rrect(ctx, bx - 18, by - 14, bw + 52, bh + 52, 26);
    ctx.fillStyle = 'rgba(29,43,83,0.45)';
    ctx.fill();
    rrect(ctx, bx - 26, by - 26, bw + 52, bh + 52, 26);
    paint(ctx, '#c97a32', 5);
    const wood = ctx.createLinearGradient(0, by, 0, by + bh);
    wood.addColorStop(0, '#f6d398');
    wood.addColorStop(1, '#e6ad66');
    rrect(ctx, bx - 8, by - 8, bw + 16, bh + 16, 12);
    paint(ctx, wood, 4);

    ctx.save();
    rrect(ctx, bx - 8, by - 8, bw + 16, bh + 16, 12);
    ctx.clip();
    ctx.strokeStyle = 'rgba(160,95,30,0.16)';
    ctx.lineWidth = 3;
    for (let y = by; y < by + bh; y += 14) {
      ctx.beginPath();
      for (let x = bx - 8; x <= bx + bw + 8; x += 12) ctx.lineTo(x, y + Math.sin(x * 0.03 + y) * 4);
      ctx.stroke();
    }
    ctx.restore();

    circle(ctx, bx + this.cell / 2, by + this.cell / 2, 22);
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
    if (this.done) return;

    if (this.won > 0) {
      this.won -= dt;
      if (this.won <= 0) {
        if (this.preview) {
          this.newMaze();
        } else if (this.level < this.totalLevels) {
          this.newMaze();
        } else {
          this.done = true;
          this.result = { value: this.finalMs, unit: 'ms', reason: 'completed' };
        }
      }
      return;
    }

    if (!this.preview) this.elapsed += dt;

    const steps = 3;
    const h = dt / steps;
    for (let k = 0; k < steps; k++) {
      this.vx += inp.x * 1020 * h;
      this.vy -= inp.y * 1020 * h;
      const f = Math.exp(-1.8 * h);
      this.vx *= f;
      this.vy *= f;
      const sp = Math.hypot(this.vx, this.vy);
      if (sp > 470) {
        this.vx *= 470 / sp;
        this.vy *= 470 / sp;
      }
      this.bx += this.vx * h;
      this.by += this.vy * h;
      for (const w of this.walls) this.collide(w);
    }

    for (const s of this.stars) {
      if (!s.got && Math.hypot(s.x - this.bx, s.y - this.by) < 28) {
        s.got = true;
        this.score++;
        if (!this.preview) {
          this.bonusSec += 1.5;
          if (typeof Pad !== 'undefined') Pad.setLed('STAR');
          if (typeof SFX !== 'undefined') SFX.coin();
          this.fx.text(s.x, s.y - 30, '-1.5s!', '#ffd23f');
        } else {
          this.fx.text(s.x, s.y - 30, '+1', '#ffd23f');
        }
        this.fx.burst(s.x, s.y, ['#ffd23f', '#ffffff'], 14, 200);
      }
    }

    if (Math.hypot(this.bx - this.goal[0], this.by - this.goal[1]) < 20) {
      this.level++;
      this.won = this.preview ? 1.6 : 1.15;
      if (!this.preview) {
        if (typeof Pad !== 'undefined') Pad.setLed('STAR');
        if (this.level >= this.totalLevels) {
          this.finalMs = Math.max(1000, Math.round((this.elapsed - this.bonusSec) * 1000));
          if (typeof SFX !== 'undefined') SFX.levelUp();
          this.fx.text(W / 2, H / 2, 'VICTORIE!', '#ffd23f', 72);
        } else {
          if (typeof SFX !== 'undefined') SFX.levelUp();
          this.fx.text(W / 2, H / 2, 'NIVEL ' + (this.level + 1) + '!', '#ffd23f', 68);
        }
      } else {
        this.fx.text(W / 2, H / 2, 'BRAVO!', '#ffd23f', 72);
      }
      this.fx.burst(this.goal[0], this.goal[1], ['#ff5d73', '#ffd23f', '#2ec4b6', '#8b5cf6', '#3fa9f5'], 70, 460);
    }
  }

  autopilot() {
    if (this.won > 0) return { x: 0, y: 0 };
    const col = clamp(Math.floor((this.bx - this.bx0) / this.cell), 0, this.mc - 1);
    const row = clamp(Math.floor((this.by - this.by0) / this.cell), 0, this.mr - 1);
    const start = col + row * this.mc;
    const goal = this.mc * this.mr - 1;
    const prev = new Array(this.mc * this.mr).fill(-1);
    const queue = [start];
    prev[start] = start;
    while (queue.length) {
      const i = queue.shift();
      if (i === goal) break;
      for (const [dir, j] of [['n', i - this.mc], ['e', i + 1], ['s', i + this.mc], ['w', i - 1]]) {
        if (!this.cells[i][dir] && prev[j] === -1) {
          prev[j] = i;
          queue.push(j);
        }
      }
    }
    let n = goal;
    while (n !== start && prev[n] !== start) n = prev[n];
    const tx = this.bx0 + (n % this.mc + 0.5) * this.cell;
    const ty = this.by0 + (Math.floor(n / this.mc) + 0.5) * this.cell;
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
      const k = clamp((1.15 - this.won) / 0.4, 0, 1);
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

    if (this.preview) {
      pill(ctx, 20, 18, 'Nivel ' + (this.level + 1), '#ff5d73');
      pill(ctx, W - 20, 18, '★ ' + this.score, '#ffb703', true);
    } else {
      const eff = this.won > 0 && this.finalMs ? this.finalMs / 1000 : Math.max(0, this.elapsed - this.bonusSec);
      const shownLvl = Math.min(this.totalLevels, this.level + 1);
      pill(ctx, 20, 18, 'Nivel ' + shownLvl + '/' + this.totalLevels, '#ff5d73');
      drawHudCenter(ctx, 0, 0, '⏱ ' + eff.toFixed(1) + ' s', '#2ec4b6');
      pill(ctx, W - 20, 18, '★ ' + this.score + ' (-' + this.bonusSec.toFixed(1) + 's)', '#ffb703', true);
    }
  }
}
