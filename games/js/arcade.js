/* ZiuaPad Arcade: Sunete Web Audio, Confetti, Profil & Podium */

const AVATARS = [
  { id: 'robot', name: 'Robo-Bip', src: 'assets/avatars/robot.jpg', alt: 'Roboțel prietenos' },
  { id: 'astronaut', name: 'Astro-Max', src: 'assets/avatars/astronaut.jpg', alt: 'Astronaut zâmbitor' },
  { id: 'cat', name: 'Miau-Turbo', src: 'assets/avatars/cat.jpg', alt: 'Pisică pilot' },
  { id: 'dino', name: 'Dino-Rex', src: 'assets/avatars/dino.jpg', alt: 'Dinozaur vesel' },
  { id: 'fox', name: 'Foxy-Flash', src: 'assets/avatars/fox.jpg', alt: 'Vulpe rapidă' },
  { id: 'rocket', name: 'Racheta-Z', src: 'assets/avatars/rocket.jpg', alt: 'Rachetă zâmbitoare' },
  { id: 'ninja', name: 'Ninja-Bit', src: 'assets/avatars/ninja.jpg', alt: 'Ninja simpatic' },
  { id: 'owl', name: 'Bubu-Tech', src: 'assets/avatars/owl.jpg', alt: 'Bufniță inventatoare' }
];

const SFX = (() => {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, delay, endFreq) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.16, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    click() {
      tone(520, 0.06, 'triangle', 0.12, 0, 680);
    },
    flap() {
      tone(340, 0.09, 'sine', 0.13, 0, 580);
    },
    coin() {
      tone(740, 0.08, 'sine', 0.15, 0, 980);
      tone(1046, 0.12, 'triangle', 0.14, 0.06, 1318);
    },
    hit() {
      tone(190, 0.18, 'sawtooth', 0.2, 0, 75);
      tone(130, 0.22, 'square', 0.14, 0.04, 55);
    },
    tick() {
      tone(660, 0.07, 'square', 0.1, 0, 620);
    },
    go() {
      tone(523, 0.09, 'triangle', 0.16, 0);
      tone(659, 0.09, 'triangle', 0.16, 0.08);
      tone(1046, 0.2, 'triangle', 0.18, 0.16);
    },
    levelUp() {
      tone(587, 0.09, 'triangle', 0.16, 0);
      tone(784, 0.09, 'triangle', 0.16, 0.08);
      tone(1174, 0.22, 'triangle', 0.18, 0.16);
    },
    gameOver() {
      tone(392, 0.16, 'sawtooth', 0.15, 0, 340);
      tone(330, 0.16, 'sawtooth', 0.15, 0.15, 290);
      tone(247, 0.34, 'sawtooth', 0.16, 0.3, 180);
    },
    fanfare() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, i) => tone(n, i === 3 ? 0.38 : 0.12, 'triangle', 0.18, i * 0.1));
      tone(1318, 0.35, 'sine', 0.12, 0.32);
    }
  };
})();

const Confetti = (() => {
  let canvas = null;
  let ctx = null;
  let pieces = [];
  let running = false;

  function setup() {
    if (canvas) return;
    canvas = document.getElementById('confetti');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
  }

  function burst(count) {
    setup();
    if (!canvas || !ctx) return;
    const colors = ['#ffd23f', '#ff5d73', '#2ec4b6', '#8b5cf6', '#3fa9f5', '#ffffff'];
    const n = count || 120;
    for (let i = 0; i < n; i++) {
      const fromLeft = i % 2 === 0;
      pieces.push({
        x: fromLeft ? canvas.width * 0.2 : canvas.width * 0.8,
        y: canvas.height * 0.35,
        vx: (fromLeft ? 1 : -1) * (120 + Math.random() * 420) + (Math.random() - 0.5) * 260,
        vy: -220 - Math.random() * 380,
        w: 8 + Math.random() * 8,
        h: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 12,
        c: colors[i % colors.length],
        life: 2.2 + Math.random() * 1.4
      });
    }
    if (!running) {
      running = true;
      let last = performance.now();
      const step = (now) => {
        const dt = Math.min(0.04, (now - last) / 1000);
        last = now;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of pieces) {
          p.vy += 620 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          p.life -= dt;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
          ctx.fillStyle = p.c;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
        pieces = pieces.filter(p => p.life > 0 && p.y < canvas.height + 40);
        if (pieces.length) {
          requestAnimationFrame(step);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          running = false;
        }
      };
      requestAnimationFrame(step);
    }
  }

  return { burst };
})();

const PodiumStore = (() => {
  const KEY = 'ziuapad-arcade-podium-v1';
  const PLAYER_COUNTER_KEY = 'ziuapad-arcade-player-seq';

  function loadAll() {
    try {
      const raw = localStorage.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveAll(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
    }
  }

  function nextPlayerNumber() {
    let n = 1;
    try {
      n = (Number(localStorage.getItem(PLAYER_COUNTER_KEY)) || 0) + 1;
      localStorage.setItem(PLAYER_COUNTER_KEY, String(n));
    } catch {
    }
    return n;
  }

  function compareEntries(a, b, order) {
    if (a.value !== b.value) {
      return order === 'asc' ? a.value - b.value : b.value - a.value;
    }
    if (a.finishedAt !== b.finishedAt) {
      return a.finishedAt < b.finishedAt ? -1 : 1;
    }
    return (a.seq || 0) - (b.seq || 0);
  }

  function getBoard(gameId, order) {
    return loadAll()
      .filter(r => r.gameId === gameId)
      .sort((a, b) => compareEntries(a, b, order));
  }

  function record({ player, gameId, value, unit, order }) {
    const all = loadAll();
    const existingIdx = all.findIndex(r => r.gameId === gameId && r.playerId === player.id);
    const now = new Date().toISOString();
    const seq = all.reduce((m, r) => Math.max(m, r.seq || 0), 0) + 1;
    const entry = {
      playerId: player.id,
      nickname: player.nickname,
      avatarId: player.avatarId,
      gameId,
      value,
      unit,
      finishedAt: now,
      seq
    };

    let improved = true;
    if (existingIdx >= 0) {
      const prev = all[existingIdx];
      const isBetter = order === 'asc' ? value < prev.value : value > prev.value;
      if (isBetter) {
        all[existingIdx] = entry;
      } else {
        prev.nickname = player.nickname;
        prev.avatarId = player.avatarId;
        improved = false;
      }
    } else {
      all.push(entry);
    }
    saveAll(all);

    const board = all
      .filter(r => r.gameId === gameId)
      .sort((a, b) => compareEntries(a, b, order));
    const rank = board.findIndex(r => r.playerId === player.id) + 1;
    return { board, rank, improved, isRecord: improved && rank === 1, isTop3: rank > 0 && rank <= 3 };
  }

  function removeEntry(gameId, playerId) {
    const next = loadAll().filter(r => !(r.gameId === gameId && r.playerId === playerId));
    saveAll(next);
  }

  function resetAll() {
    saveAll([]);
  }

  function formatValue(value, unit) {
    if (unit === 'ms') {
      return (value / 1000).toFixed(1) + ' s';
    }
    return value + ' pct';
  }

  return { nextPlayerNumber, getBoard, record, removeEntry, resetAll, formatValue };
})();

function getAvatar(id) {
  return AVATARS.find(a => a.id === id) || AVATARS[0];
}
