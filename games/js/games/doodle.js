/* Doodle Jump — Salt printre nori și stele cu înclinare stânga / dreapta */

const DOODLE_GRAV = 1350;
const DOODLE_BOUNCE = -665;
const DOODLE_SPRING = -1150;
const DOODLE_JETPACK_VY = -920;
const DOODLE_MAX_VX = 540;

function drawJumper(ctx, x, y, vx, vy, squash, jetpack, t) {
  ctx.save();
  ctx.translate(x, y);

  // Deformare elastică la săritură / aterizare
  const sx = 1 + squash * 0.24;
  const sy = 1 - squash * 0.22;
  const tilt = clamp(vx / 1400, -0.22, 0.22);
  ctx.rotate(tilt);
  ctx.scale(sx, sy);

  // Jetpack pe spate când este activ
  if (jetpack > 0) {
    // Flăcări animate
    const fl = 22 + Math.sin(t * 58) * 10;
    for (const ox of [-18, 18]) {
      ctx.beginPath();
      ctx.moveTo(ox - 7, 16);
      ctx.lineTo(ox, 26 + fl);
      ctx.lineTo(ox + 7, 16);
      ctx.closePath();
      paint(ctx, '#ff5d73', 2.5);

      ctx.beginPath();
      ctx.moveTo(ox - 4, 16);
      ctx.lineTo(ox, 20 + fl * 0.65);
      ctx.lineTo(ox + 4, 16);
      ctx.closePath();
      paint(ctx, '#ffd23f', 0);
    }

    // Tuburi rachetă stânga / dreapta
    rrect(ctx, -28, -12, 16, 30, 7);
    paint(ctx, '#dfe7ff', 3.5);
    rrect(ctx, 12, -12, 16, 30, 7);
    paint(ctx, '#dfe7ff', 3.5);
    ctx.fillStyle = '#ff5d73';
    ctx.fillRect(-26, -2, 12, 6);
    ctx.fillRect(14, -2, 12, 6);
  }

  // Piciorușe elastice care se întind în aer și se strâng la aterizare
  const legStretch = vy < -100 ? 6 : vy > 180 ? -3 : 0;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 14);
  ctx.lineTo(-13, 24 + legStretch);
  ctx.moveTo(10, 14);
  ctx.lineTo(13, 24 + legStretch);
  ctx.stroke();

  ellipse(ctx, -15, 25 + legStretch, 8, 5, -0.1);
  paint(ctx, '#ff5d73', 3);
  ellipse(ctx, 15, 25 + legStretch, 8, 5, 0.1);
  paint(ctx, '#ff5d73', 3);

  // Antene / urechiușe drăgălașe
  const earWave = Math.sin(t * 9) * 2.5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-11, -22);
  ctx.quadraticCurveTo(-18, -34, -15 + earWave, -37);
  ctx.moveTo(11, -22);
  ctx.quadraticCurveTo(18, -34, 15 + earWave, -37);
  ctx.stroke();
  circle(ctx, -15 + earWave, -38, 5);
  paint(ctx, '#ff5d73', 3);
  circle(ctx, 15 + earWave, -38, 5);
  paint(ctx, '#ff5d73', 3);

  // Corp rotund vesel
  ellipse(ctx, 0, -2, 24, 23);
  paint(ctx, '#ffd23f', 4.5);

  // Burtică mai deschisă
  ellipse(ctx, 0, 5, 14, 12);
  paint(ctx, '#fff3b0', 0);

  // Obraji rozalii
  ellipse(ctx, -14, 2, 5, 3.2);
  paint(ctx, 'rgba(255,93,115,0.55)', 0);
  ellipse(ctx, 14, 2, 5, 3.2);
  paint(ctx, 'rgba(255,93,115,0.55)', 0);

  // Ochi expresivi care privesc în direcția mișcării
  const lookX = clamp(vx / 130, -3.2, 3.2);
  const lookY = clamp(vy / 380, -2.5, 2.5);
  for (const ex of [-9, 9]) {
    circle(ctx, ex, -7, 7.2);
    paint(ctx, '#ffffff', 3);
    circle(ctx, ex + lookX, -7 + lookY, 3.4);
    ctx.fillStyle = INK;
    ctx.fill();
    circle(ctx, ex + lookX - 1.2, -8.5 + lookY, 1.3);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  // Zâmbet / expresie de bucurie la salt
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (jetpack > 0 || vy < -520) {
    ellipse(ctx, 0, 4, 5, 4);
    paint(ctx, '#ff5d73', 2.5);
  } else {
    ctx.arc(0, 1.5, 5.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}

function drawJetpackPickup(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 6 + x) * 4);
  glow(ctx, 0, 0, 38, 'rgba(255,159,28,0.55)');

  // Flăcăruie mică de previzualizare
  ctx.beginPath();
  ctx.moveTo(-6, 13);
  ctx.lineTo(0, 23 + Math.sin(t * 24) * 3);
  ctx.lineTo(6, 13);
  ctx.closePath();
  paint(ctx, '#ff9f1c', 2);

  // Corp rachetă
  rrect(ctx, -12, -14, 24, 28, 9);
  paint(ctx, '#ffffff', 3.5);
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.quadraticCurveTo(0, -24, 12, -8);
  ctx.closePath();
  paint(ctx, '#ff5d73', 3.5);

  // Hublou
  circle(ctx, 0, 1, 5.5);
  paint(ctx, '#3fa9f5', 2.5);

  // Aripioare laterale
  ctx.beginPath();
  ctx.moveTo(-12, 4);
  ctx.lineTo(-19, 14);
  ctx.lineTo(-10, 14);
  ctx.closePath();
  paint(ctx, '#ff5d73', 2.5);
  ctx.beginPath();
  ctx.moveTo(12, 4);
  ctx.lineTo(19, 14);
  ctx.lineTo(10, 14);
  ctx.closePath();
  paint(ctx, '#ff5d73', 2.5);

  ctx.restore();
}

class DoodleJump {
  constructor(opts) {
    this.preview = !!(opts && opts.preview);
    this.t = 0;

    // Poziția jucătorului în coordonate world (Y scade pe măsură ce urcăm)
    this.startY = 440;
    this.x = W / 2;
    this.y = this.startY;
    this.vx = 0;
    this.vy = DOODLE_BOUNCE * 0.85;
    this.squash = 0;

    this.camY = 0;
    this.maxHeight = 0;
    this.meters = 0;
    this.bonusScore = 0;
    this.score = 0;
    this.level = 1;

    this.lives = 3;
    this.maxLives = 3;
    this.invuln = 0;
    this.jetpack = 0;
    this.jetFxTimer = 0;
    this.shake = 0;

    this.done = false;
    this.result = null;

    this.platforms = [];
    this.pickups = [];
    this.fx = new Particles();
    this.clouds = [];
    this.bgStars = [];

    for (let i = 0; i < 8; i++) {
      this.clouds.push({ x: rand(0, W), y: rand(0, H), s: rand(0.55, 1.15), v: rand(8, 22) });
    }
    for (let i = 0; i < 48; i++) {
      this.bgStars.push({ x: rand(0, W), y: rand(0, H), r: rand(1.5, 3.2), p: rand(0, Math.PI * 2) });
    }

    this.topGenY = this.startY + 26;
    this.initPlatforms();
  }

  initPlatforms() {
    // Platformă solidă de pornire direct sub jucător
    this.platforms.push({
      x: W / 2,
      y: this.startY + 26,
      w: 168,
      h: 20,
      type: 'normal',
      vx: 0,
      broken: false,
      fallVy: 0,
      spring: false,
      springPop: 0
    });

    // Generăm platforme în sus până deasupra ecranului
    while (this.topGenY > -260) {
      this.spawnNextPlatform();
    }
  }

  spawnNextPlatform() {
    const climbed = Math.max(0, this.startY - this.topGenY);
    const meters = Math.floor(climbed / 16);
    const diff = this.preview ? 0.25 : clamp(meters / 140, 0, 1);

    const minGap = 62 + diff * 22;
    const maxGap = 92 + diff * 34; // mereu <= 126px, sub înălțimea maximă de salt (~164px)
    const gap = rand(minGap, maxGap);
    const ny = this.topGenY - gap;
    this.topGenY = ny;

    const w = Math.round(118 - diff * 24);
    const margin = w / 2 + 24;
    const nx = rand(margin, W - margin);

    // Varietatea crește pe măsură ce urci mai sus
    let type = 'normal';
    const roll = Math.random();
    if (meters >= 10) {
      const movingChance = 0.14 + diff * 0.24;
      const breakChance = meters >= 20 ? (0.10 + diff * 0.14) : 0;
      if (roll < movingChance) {
        type = 'moving';
      } else if (roll < movingChance + breakChance) {
        type = 'break';
      }
    }

    // Evităm două platforme casante consecutive prea depărtate fără alternativă
    const prev = this.platforms[this.platforms.length - 1];
    if (type === 'break' && prev && prev.type === 'break') {
      type = 'normal';
    }

    const hasSpring = type !== 'break' && Math.random() < (0.11 + diff * 0.04);
    const moveSpeed = type === 'moving' ? rand(85, 145 + diff * 65) * (Math.random() < 0.5 ? -1 : 1) : 0;

    const plat = {
      x: nx,
      y: ny,
      w,
      h: 20,
      type,
      vx: moveSpeed,
      broken: false,
      fallVy: 0,
      spring: hasSpring,
      springPop: 0
    };
    this.platforms.push(plat);

    // Dacă e platformă casantă, uneori punem și o platformă solidă laterală opțională la niveluri mici
    if (type === 'break' && meters < 60 && Math.random() < 0.35) {
      const altX = nx < W / 2 ? rand(W * 0.58, W - margin) : rand(margin, W * 0.42);
      this.platforms.push({
        x: altX,
        y: ny + rand(-12, 12),
        w: w - 8,
        h: 20,
        type: 'normal',
        vx: 0,
        broken: false,
        fallVy: 0,
        spring: false,
        springPop: 0
      });
    }

    // Pickups: Stele aurii, Jetpack, Inimă ocazională când lives < 3
    if (!hasSpring) {
      const pkRoll = Math.random();
      if (!this.preview && this.lives < this.maxLives && pkRoll < 0.055) {
        this.pickups.push({ type: 'heart', x: nx, y: ny - 34, got: false });
      } else if (pkRoll < 0.115 && meters >= 8) {
        this.pickups.push({ type: 'jetpack', x: nx, y: ny - 34, got: false });
      } else if (pkRoll < 0.32) {
        this.pickups.push({ type: 'star', x: clamp(nx + rand(-36, 36), 44, W - 44), y: ny - rand(34, 52), got: false });
      }
    }
  }

  rescueBounce() {
    // Găsim o platformă solidă în jumătatea de jos sau creăm una sigură sub traiectorie
    const safeY = this.camY + H - 86;
    let safePlat = this.platforms.find(
      p => !p.broken && p.type !== 'break' && p.y > this.camY + H * 0.55 && p.y < this.camY + H - 30
    );
    if (!safePlat) {
      safePlat = {
        x: clamp(this.x, 120, W - 120),
        y: safeY,
        w: 148,
        h: 20,
        type: 'normal',
        vx: 0,
        broken: false,
        fallVy: 0,
        spring: false,
        springPop: 0
      };
      this.platforms.push(safePlat);
    }

    this.x = safePlat.x;
    this.y = this.camY + H + 8;
    this.vx = 0;
    this.vy = -860;
    this.squash = 0.7;
    this.fx.burst(this.x, this.camY + H - 10, ['#ffd23f', '#ffffff', '#2ec4b6'], 20, 260);
  }

  handleFallOut() {
    if (this.preview) {
      this.rescueBounce();
      return;
    }

    if (this.lives > 1) {
      this.lives--;
      this.invuln = 1.8;
      this.shake = 0.55;
      if (typeof Pad !== 'undefined') {
        Pad.setLed(String(this.lives));
        Pad.setLed('HIT');
      }
      if (typeof SFX !== 'undefined') SFX.hit();
      this.rescueBounce();
      this.fx.text(this.x, this.camY + H - 70, '-1 ♥', '#ff5d73', 36);
    } else {
      this.lives = 0;
      this.shake = 0.6;
      if (typeof Pad !== 'undefined') {
        Pad.setLed('0');
        Pad.setLed('HIT');
      }
      if (typeof SFX !== 'undefined') SFX.hit();
      this.done = true;
      this.result = { value: this.score, unit: 'pct', reason: 'out_of_lives' };
    }
  }

  update(dt, inp) {
    this.t += dt;
    this.fx.update(dt, 420);
    this.shake = Math.max(0, this.shake - dt);
    if (this.done) return;

    if (!this.preview) {
      this.invuln = Math.max(0, this.invuln - dt);
    }
    this.squash = approach(this.squash, 0, 12, dt);

    // Mișcare orizontală lină din înclinare stânga/dreapta + wrap-around pe margini
    const targetVx = clamp(inp.x, -1, 1) * DOODLE_MAX_VX;
    this.vx = approach(this.vx, targetVx, 11, dt);
    this.x += this.vx * dt;
    if (this.x < 0) this.x += W;
    else if (this.x > W) this.x -= W;

    // Actualizare nori de fundal
    for (const c of this.clouds) {
      c.x += c.v * dt;
      if (c.x > W + 120) c.x = -120;
    }

    // Actualizare platforme (mișcătoare, casante care cad, arcuri)
    for (const p of this.platforms) {
      if (p.springPop > 0) p.springPop = Math.max(0, p.springPop - dt * 3.5);
      if (p.broken) {
        p.fallVy += 1100 * dt;
        p.y += p.fallVy * dt;
      } else if (p.type === 'moving') {
        p.x += p.vx * dt;
        const minX = p.w / 2 + 16;
        const maxX = W - p.w / 2 - 16;
        if (p.x < minX) {
          p.x = minX;
          p.vx = Math.abs(p.vx);
        } else if (p.x > maxX) {
          p.x = maxX;
          p.vx = -Math.abs(p.vx);
        }
      }
    }

    const prevFootY = this.y + 26;

    // Fizică verticală: Jetpack sau gravitație normală
    if (this.jetpack > 0) {
      this.jetpack = Math.max(0, this.jetpack - dt);
      this.vy = DOODLE_JETPACK_VY;
      this.y += this.vy * dt;
      this.jetFxTimer -= dt;
      if (this.jetFxTimer <= 0) {
        this.jetFxTimer = 0.04;
        this.fx.burst(this.x + rand(-14, 14), this.y + 26, ['#ff9f1c', '#ffd23f', '#ffffff'], 2, 120);
      }
    } else {
      this.vy = Math.min(920, this.vy + DOODLE_GRAV * dt);
      this.y += this.vy * dt;
    }

    const currFootY = this.y + 26;

    // Coliziune cu platformele doar în cădere (vy > 0)
    if (this.vy > 0 && this.jetpack <= 0) {
      for (const p of this.platforms) {
        if (p.broken) continue;
        const topY = p.y - p.h / 2;
        if (
          prevFootY <= topY + 14 &&
          currFootY >= topY - 2 &&
          Math.abs(this.x - p.x) <= p.w / 2 + 18
        ) {
          this.y = topY - 26;
          this.squash = 0.85;

          if (p.spring) {
            this.vy = DOODLE_SPRING;
            p.springPop = 1;
            if (!this.preview && typeof SFX !== 'undefined') SFX.levelUp();
            this.fx.burst(p.x, topY - 6, ['#ffd23f', '#ff5d73', '#ffffff'], 16, 260);
            this.fx.text(p.x, topY - 26, 'BOING!', '#ffd23f', 28);
          } else if (p.type === 'break') {
            this.vy = DOODLE_BOUNCE;
            p.broken = true;
            p.fallVy = 90;
            if (!this.preview && typeof SFX !== 'undefined') SFX.click();
            this.fx.burst(p.x, p.y, ['#b5651d', '#8d4c17', '#e0a96d'], 14, 210);
          } else {
            this.vy = DOODLE_BOUNCE;
            if (!this.preview && typeof SFX !== 'undefined') SFX.flap();
            this.fx.burst(this.x, topY, ['#ffffff', '#d6f4ff'], 5, 110);
          }
          break;
        }
      }
    }

    // Colectare pickups (Stele, Jetpack, Inimi)
    for (const pk of this.pickups) {
      if (pk.got) continue;
      if (Math.hypot(pk.x - this.x, pk.y - this.y) < 42) {
        pk.got = true;
        if (pk.type === 'star') {
          this.bonusScore += 25;
          if (!this.preview) {
            if (typeof Pad !== 'undefined') Pad.setLed('STAR');
            if (typeof SFX !== 'undefined') SFX.coin();
          }
          this.fx.burst(pk.x, pk.y, ['#ffd23f', '#ff9f1c', '#ffffff'], 16, 230);
          this.fx.text(pk.x, pk.y - 26, '+25', '#ffd23f', 32);
        } else if (pk.type === 'jetpack') {
          this.jetpack = 2.2;
          this.invuln = Math.max(this.invuln, 2.4);
          if (!this.preview) {
            if (typeof Pad !== 'undefined') Pad.setLed('STAR');
            if (typeof SFX !== 'undefined') SFX.levelUp();
          }
          this.fx.burst(pk.x, pk.y, ['#ff5d73', '#ffd23f', '#ffffff'], 22, 290);
          this.fx.text(this.x, this.y - 44, 'JETPACK!', '#ff9f1c', 34);
        } else if (pk.type === 'heart') {
          if (this.lives < this.maxLives) {
            this.lives++;
            if (!this.preview && typeof Pad !== 'undefined') {
              Pad.setLed(String(this.lives));
              Pad.setLed('STAR');
            }
          }
          if (!this.preview && typeof SFX !== 'undefined') SFX.levelUp();
          this.fx.burst(pk.x, pk.y, ['#ff5d73', '#ffffff', '#ffd23f'], 18, 230);
          this.fx.text(pk.x, pk.y - 28, '+1 ♥', '#ff5d73', 34);
        }
      }
    }

    // Camera urmărește lin urcarea jucătorului
    const desiredCamY = this.y - H * 0.42;
    if (desiredCamY < this.camY) {
      this.camY = approach(this.camY, desiredCamY, 12, dt);
    }

    // Înălțime maximă, scor și nivel
    const climbed = Math.max(0, this.startY - this.y);
    if (climbed > this.maxHeight) {
      this.maxHeight = climbed;
    }
    this.meters = Math.floor(this.maxHeight / 16);
    this.score = Math.floor(this.maxHeight / 10) + this.bonusScore;
    this.level = 1 + Math.floor(this.meters / 25);

    // Generăm noi platforme deasupra camerei
    while (this.topGenY > this.camY - 260) {
      this.spawnNextPlatform();
    }

    // Curățăm obiectele ieșite jos din ecran
    const cullY = this.camY + H + 120;
    this.platforms = this.platforms.filter(p => p.y < cullY);
    this.pickups = this.pickups.filter(pk => !pk.got && pk.y < cullY);

    // Cădere sub marginea de jos a ecranului
    if (this.y - this.camY > H + 48) {
      this.handleFallOut();
    }
  }

  autopilot() {
    // Găsim cea mai bună platformă activă sub jucător (sau aproape de el) pentru aterizare sigură
    let targetX = W / 2;
    let bestScore = -1e9;

    for (const p of this.platforms) {
      if (p.broken) continue;
      const dy = p.y - (this.y + 24);
      if (dy < -25 || dy > 290) continue;

      // Distanța orizontală cea mai scurtă ținând cont de wrap-around
      let dx = p.x - this.x;
      if (dx > W / 2) dx -= W;
      if (dx < -W / 2) dx += W;

      const s = -Math.abs(dx) * 0.85 - Math.abs(dy - 70) * 1.1 + (p.spring ? 90 : 0) + (p.type === 'break' ? -45 : 0);
      if (s > bestScore) {
        bestScore = s;
        targetX = p.x + p.vx * 0.18;
      }
    }

    // Dacă urcăm cu jetpack-ul sau suntem mult deasupra, vânăm stele apropiate
    if (this.jetpack > 0) {
      const starPk = this.pickups.find(pk => !pk.got && pk.y < this.y && pk.y > this.y - 260);
      if (starPk) targetX = starPk.x;
    }

    let dx = targetX - this.x;
    if (dx > W / 2) dx -= W;
    if (dx < -W / 2) dx += W;

    return { x: clamp(dx / 95, -1, 1), y: 0 };
  }

  drawPlatform(ctx, p) {
    const x = p.x - p.w / 2;
    const y = p.y - p.h / 2;

    // Arc pe platformă
    if (p.spring && !p.broken) {
      const spH = 12 + p.springPop * 16;
      ctx.save();
      ctx.translate(p.x, y);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, -spH * 0.35);
      ctx.lineTo(-10, -spH * 0.7);
      ctx.lineTo(10, -spH);
      ctx.stroke();
      rrect(ctx, -15, -spH - 7, 30, 8, 4);
      paint(ctx, '#ff5d73', 3);
      ctx.restore();
    }

    // Umbră fină sub platformă
    rrect(ctx, x, y + 4, p.w, p.h, 10);
    ctx.fillStyle = 'rgba(29,43,83,0.22)';
    ctx.fill();

    if (p.type === 'normal') {
      rrect(ctx, x, y, p.w, p.h, 10);
      paint(ctx, '#46c46a', 4);
      rrect(ctx, x + 8, y + 3, p.w - 16, 5, 3);
      paint(ctx, '#8ef0a8', 0);
    } else if (p.type === 'moving') {
      rrect(ctx, x, y, p.w, p.h, 10);
      paint(ctx, '#3fa9f5', 4);
      rrect(ctx, x + 8, y + 3, p.w - 16, 5, 3);
      paint(ctx, '#9be0ff', 0);
      // Săgeți mici de direcție
      circle(ctx, x + 12, p.y, 2.6);
      circle(ctx, x + p.w - 12, p.y, 2.6);
      ctx.fillStyle = INK;
      ctx.fill();
    } else {
      // Platformă maro casantă
      rrect(ctx, x, y, p.w, p.h, 10);
      paint(ctx, p.broken ? '#8d4c17' : '#c67d3b', 4);
      // Crăpătură în zig-zag la mijloc
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x - 4, y + 1);
      ctx.lineTo(p.x + 5, y + 7);
      ctx.lineTo(p.x - 3, y + 13);
      ctx.lineTo(p.x + 4, y + p.h - 1);
      ctx.stroke();
    }
  }

  drawBackground(ctx) {
    const alt = clamp(this.meters / 160, 0, 1);

    // Tranziție treptată din cer luminos spre cer înstelat de altitudine
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (alt < 0.5) {
      g.addColorStop(0, '#5ec8ff');
      g.addColorStop(1, '#d8f4ff');
    } else {
      g.addColorStop(0, '#1d2b53');
      g.addColorStop(1, '#4f86f7');
    }
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // Strat de tranziție fină la altitudine medie
    if (alt > 0.25 && alt < 0.75) {
      ctx.fillStyle = 'rgba(29,43,83,' + ((alt - 0.25) * 0.75).toFixed(3) + ')';
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }

    // Linii fine de caiet Doodle cu parallax
    ctx.strokeStyle = alt > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(29,43,83,0.07)';
    ctx.lineWidth = 1.5;
    const gridOff = ((-this.camY * 0.35) % 40 + 40) % 40;
    ctx.beginPath();
    for (let y = gridOff; y < H; y += 40) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    for (let x = 40; x < W; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    ctx.stroke();

    // Stele de fundal la altitudine mare
    if (alt > 0.35) {
      const starAlpha = clamp((alt - 0.35) * 1.5, 0, 1);
      for (const s of this.bgStars) {
        const sy = ((s.y - this.camY * 0.12) % H + H) % H;
        ctx.globalAlpha = starAlpha * (0.45 + 0.55 * Math.abs(Math.sin(this.t * 2.5 + s.p)));
        circle(ctx, s.x, sy, s.r);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Nori cu parallax vertical
    ctx.globalAlpha = clamp(1 - alt * 0.7, 0.2, 0.9);
    for (const c of this.clouds) {
      const cy = ((c.y - this.camY * 0.22) % (H + 140) + (H + 140)) % (H + 140) - 70;
      cloud(ctx, c.x, cy, c.s);
    }
    ctx.globalAlpha = 1;
  }

  draw(ctx) {
    ctx.save();
    shakeOffset(ctx, this.shake);

    this.drawBackground(ctx);

    // Lumea jocului (translatată cu -camY)
    ctx.save();
    ctx.translate(0, -this.camY);

    for (const p of this.platforms) {
      this.drawPlatform(ctx, p);
    }

    for (const pk of this.pickups) {
      if (pk.got) continue;
      if (pk.type === 'star') {
        glow(ctx, pk.x, pk.y, 40, 'rgba(255,210,63,0.65)');
        star(ctx, pk.x, pk.y, 21, this.t * 2.8);
        paint(ctx, '#ffd23f', 3.5);
      } else if (pk.type === 'jetpack') {
        drawJetpackPickup(ctx, pk.x, pk.y, this.t);
      } else if (pk.type === 'heart') {
        glow(ctx, pk.x, pk.y, 38, 'rgba(255,93,115,0.55)');
        drawHeart(ctx, pk.x, pk.y + Math.sin(this.t * 5) * 4, 26, true);
      }
    }

    // Personajul (cu clipire în timpul invulnerabilității)
    if (this.invuln <= 0 || this.jetpack > 0 || Math.floor(this.t * 16) % 2 === 0) {
      drawJumper(ctx, this.x, this.y, this.vx, this.vy, this.squash, this.jetpack, this.t);
      // Desenăm dublură pe marginea opusă pentru wrap-around fluid
      if (this.x < 40) {
        drawJumper(ctx, this.x + W, this.y, this.vx, this.vy, this.squash, this.jetpack, this.t);
      } else if (this.x > W - 40) {
        drawJumper(ctx, this.x - W, this.y, this.vx, this.vy, this.squash, this.jetpack, this.t);
      }
    }

    this.fx.draw(ctx);
    ctx.restore();
    ctx.restore();

    // HUD
    pill(ctx, 20, 18, '★ ' + this.score + ' pct', '#ffb703');
    if (!this.preview) drawHudCenter(ctx, this.lives, this.maxLives, 'LVL ' + this.level, '#2ec4b6');
    pill(ctx, W - 20, 18, this.meters + ' m', '#3fa9f5', true);
  }
}
