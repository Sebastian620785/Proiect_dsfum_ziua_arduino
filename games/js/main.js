const GAMES = [
  { id: 'curse', name: 'Curse', tag: '3 vieți · Turbo, scut, ulei, poliție! Cât reziști?', color: '#ff5d73', order: 'desc', unit: 'pct', hasPodium: true, make: opts => new Curse(opts), keys: '← → volan · ↑ accelerezi · ↓ frânezi' },
  { id: 'labirint', name: 'Labirint', tag: '3 nivele contra-cronometru! Stelele scad 1.5s.', color: '#8b5cf6', order: 'asc', unit: 'ms', hasPodium: true, make: opts => new Labirint(opts), keys: 'săgețile înclină tabla' },
  { id: 'spatiu', name: 'Salvare în spațiu', tag: '3 vieți · OZN-uri cu lasere, comete, scut & magnet!', color: '#3fa9f5', order: 'desc', unit: 'pct', hasPodium: true, make: opts => new Spatiu(opts), keys: 'săgețile mișcă racheta' },
  { id: 'elicopter', name: 'Elicopter', tag: 'Flappy! 3 vieți · Înclină și revino ca să sari!', color: '#ffb703', order: 'desc', unit: 'pct', hasPodium: true, make: opts => new Elicopter(opts), keys: 'înclină înainte + revino = salt · Space / ↑' },
  { id: 'doodle', name: 'Doodle Jump', tag: '3 vieți · Înclină stânga/dreapta și urcă cât mai sus!', color: '#2ec4b6', order: 'desc', unit: 'pct', hasPodium: true, make: opts => new DoodleJump(opts), keys: '← → mișcare · salt automat' },
  { id: 'tancuri', name: 'Tancuri 3D', tag: 'Bonus 2 jucători. Alegi tancul și tragi primul.', color: '#6b8f3a', hasPodium: false, make: () => new PosterTancuri(), href: '3d.html?joc=tancuri' },
  { id: 'curse3d', name: 'Curse 3D', tag: 'Bonus 2 jucători. Cursă 3D pe circuit.', color: '#e63946', hasPodium: false, make: () => new PosterCurse3D(), href: '3d.html?joc=curse' }
];

const PLAYER_SESSION_KEY = 'ziuapad-active-player-v1';
const FUN_NAMES = ['Turbo', 'Astro', 'Pixel', 'Fulger', 'Cometa', 'Robo', 'Laser', 'Cosmo', 'Ninja', 'Nova'];

const profileEl = document.getElementById('profile');
const menuEl = document.getElementById('menu');
const playEl = document.getElementById('play');
const stage = document.getElementById('stage');
const stageCtx = stage.getContext('2d');
const titleEl = document.getElementById('title');
const keysEl = document.getElementById('keys');
const padStatus = document.getElementById('padStatus');

const nicknameInput = document.getElementById('nickname');
const nameHint = document.getElementById('nameHint');
const avatarGrid = document.getElementById('avatarGrid');
const playerAvatarEl = document.getElementById('playerAvatar');
const playerNameEl = document.getElementById('playerName');
const playAvatarEl = document.getElementById('playAvatar');
const playPlayerNameEl = document.getElementById('playPlayerName');

const resultOverlay = document.getElementById('resultOverlay');
const podiumOverlay = document.getElementById('podiumOverlay');
const podiumTabs = document.getElementById('podiumTabs');
const podiumContent = document.getElementById('podiumContent');
const muteBtn = document.getElementById('muteBtn');

let currentPlayer = null;
let selectedAvatarId = AVATARS[0].id;
let selected = 0;
let active = null;
let activeGameDef = null;
let roundFinished = false;
let podiumGameId = GAMES[0].id;
let last = performance.now();
let navigating = false;
let lastPhoneName = '';
let lastPhoneAvatar = '';
let lastPhonePid = '';
const tilt = { latchX: false, repeat: 0, hold: 0, armed: false };

/* ---------- Profile & Avatars ---------- */

function buildAvatarGrid() {
  avatarGrid.innerHTML = '';
  for (const av of AVATARS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'avatar-option' + (av.id === selectedAvatarId ? ' selected' : '');
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(av.id === selectedAvatarId));
    btn.innerHTML = `<img src="${av.src}" alt="${av.alt}"><span>${av.name}</span>`;
    btn.addEventListener('click', () => {
      SFX.unlock();
      SFX.click();
      selectAvatar(av.id);
    });
    avatarGrid.appendChild(btn);
  }
}

function selectAvatar(id) {
  selectedAvatarId = id;
  Array.from(avatarGrid.children).forEach((el, idx) => {
    const on = AVATARS[idx].id === id;
    el.classList.toggle('selected', on);
    el.setAttribute('aria-checked', String(on));
  });
}

function suggestNickname() {
  const num = String(Math.floor(1 + Math.random() * 99)).padStart(2, '0');
  return FUN_NAMES[Math.floor(Math.random() * FUN_NAMES.length)] + ' ' + num;
}

function setPlayer(player) {
  currentPlayer = player;
  try {
    sessionStorage.setItem(PLAYER_SESSION_KEY, JSON.stringify(player));
  } catch {
  }
  const av = getAvatar(player.avatarId);
  playerAvatarEl.src = av.src;
  playerAvatarEl.alt = av.alt;
  playerNameEl.textContent = player.nickname;
  playAvatarEl.src = av.src;
  playAvatarEl.alt = av.alt;
  playPlayerNameEl.textContent = player.nickname;
}

function loadSavedPlayer() {
  try {
    const raw = sessionStorage.getItem(PLAYER_SESSION_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (p && p.id && p.nickname && p.avatarId) return p;
  } catch {
  }
  return null;
}

function makePlayerId() {
  return 'p-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000);
}

function syncPhoneProfile() {
  const name = Pad.playerName;
  const avatar = Pad.playerAvatar;
  const pid = Pad.playerPid;
  if (!name && !avatar && !pid) return;
  if (name === lastPhoneName && avatar === lastPhoneAvatar && pid === lastPhonePid) return;
  lastPhoneName = name;
  lastPhoneAvatar = avatar;
  lastPhonePid = pid;

  const validAvatar = AVATARS.some(a => a.id === avatar)
    ? avatar
    : (currentPlayer ? currentPlayer.avatarId : AVATARS[0].id);
  const nextNick = name || (currentPlayer ? currentPlayer.nickname : 'Pilot 01');

  if (pid) {
    setPlayer({ id: 'ble-' + pid, nickname: nextNick, avatarId: validAvatar });
  } else if (!currentPlayer || nextNick !== currentPlayer.nickname) {
    setPlayer({ id: makePlayerId(), nickname: nextNick, avatarId: validAvatar });
  } else if (validAvatar !== currentPlayer.avatarId) {
    setPlayer({ ...currentPlayer, avatarId: validAvatar });
  }
}

function openProfileModal(fresh) {
  if (active) showMenuScreen();
  podiumOverlay.classList.add('hidden');
  profileEl.classList.remove('hidden');
  nameHint.textContent = '2–16 caractere (sau lasă gol pentru un nume automat)';
  nameHint.classList.remove('error');
  if (fresh || !currentPlayer) {
    nicknameInput.value = '';
    selectAvatar(AVATARS[Math.floor(Math.random() * AVATARS.length)].id);
  } else {
    nicknameInput.value = currentPlayer.nickname;
    selectAvatar(currentPlayer.avatarId);
  }
  setTimeout(() => nicknameInput.focus(), 40);
}

function closeProfileModal() {
  SFX.click();
  profileEl.classList.add('hidden');
}

function showMenuScreen() {
  active = null;
  activeGameDef = null;
  roundFinished = false;
  tilt.armed = false;
  Pad.setLed('MENU');
  resultOverlay.classList.add('hidden');
  podiumOverlay.classList.add('hidden');
  profileEl.classList.add('hidden');
  playEl.classList.add('hidden');
  menuEl.classList.remove('hidden');
  refreshCardBests();
}

document.getElementById('randomName').addEventListener('click', () => {
  SFX.unlock();
  SFX.click();
  nicknameInput.value = suggestNickname();
  nameHint.classList.remove('error');
  nameHint.textContent = '2–16 caractere (sau lasă gol pentru un nume automat)';
});

document.getElementById('profileForm').addEventListener('submit', e => {
  e.preventDefault();
  SFX.unlock();
  let nick = nicknameInput.value.trim().replace(/\s+/g, ' ');
  if (!nick) {
    const num = String(PodiumStore.nextPlayerNumber()).padStart(2, '0');
    nick = 'Pilot ' + num;
  } else if (nick.length < 2 || nick.length > 16) {
    nameHint.textContent = 'Numele trebuie să aibă între 2 și 16 caractere.';
    nameHint.classList.add('error');
    nicknameInput.focus();
    return;
  }
  const sameNick = currentPlayer && currentPlayer.nickname === nick;
  const id = sameNick ? currentPlayer.id : makePlayerId();
  setPlayer({ id, nickname: nick, avatarId: selectedAvatarId });
  SFX.go();
  profileEl.classList.add('hidden');
});

/* ---------- Game Cards ---------- */

const cards = GAMES.map((g, i) => {
  const el = document.createElement('div');
  el.className = 'card';
  el.style.setProperty('--c', g.color);
  el.innerHTML = '<canvas width="640" height="360"></canvas><div class="info"><span class="badge"></span><h3></h3><span class="card-best hidden"></span><p></p></div>';
  el.querySelector('h3').textContent = g.name;
  el.querySelector('p').textContent = g.tag;
  el.addEventListener('click', () => {
    SFX.unlock();
    openGame(i);
  });
  el.addEventListener('mousemove', e => {
    if (e.movementX || e.movementY) select(i);
  });
  document.getElementById('cards').appendChild(el);
  return {
    el,
    bestEl: el.querySelector('.card-best'),
    ctx: el.querySelector('canvas').getContext('2d'),
    scene: g.make({ preview: true }),
    ix: 0,
    iy: 0
  };
});

function refreshCardBests() {
  GAMES.forEach((g, i) => {
    const badge = cards[i].bestEl;
    if (!g.hasPodium) {
      badge.classList.add('hidden');
      return;
    }
    const top = PodiumStore.getBoard(g.id, g.order)[0];
    if (top) {
      badge.textContent = 'Record: ' + PodiumStore.formatValue(top.value, g.unit);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  });
}

function select(i) {
  selected = (i + cards.length) % cards.length;
  cards.forEach((c, k) => c.el.classList.toggle('selected', k === selected));
}

async function openGame(i) {
  select(i);
  const def = GAMES[i];
  if (def.href) {
    if (navigating) return;
    navigating = true;
    await Pad.close();
    location.href = def.href;
    return;
  }
  activeGameDef = def;
  active = def.make({ preview: false });
  roundFinished = false;
  resultOverlay.classList.add('hidden');
  titleEl.textContent = def.name;
  keysEl.textContent = def.keys;
  menuEl.classList.add('hidden');
  profileEl.classList.add('hidden');
  playEl.classList.remove('hidden');
  Pad.setLed(def.id === 'labirint' ? 'MAZE' : '3');
  SFX.go();
}

function closeGame() {
  SFX.click();
  showMenuScreen();
}

/* ---------- Podium Rendering ---------- */

function renderPodiumRows(container, board, unit, highlightPlayerId, limit, allowDelete, gameId) {
  container.innerHTML = '';
  if (!board.length) {
    container.innerHTML = '<div class="podium-empty">Nu există încă scoruri la acest joc.</div>';
    return;
  }
  const shown = board.slice(0, limit || 3);
  const hasMeInShown = highlightPlayerId && shown.some(r => r.playerId === highlightPlayerId);

  const appendRow = (entry, rankNum) => {
    const av = getAvatar(entry.avatarId);
    const row = document.createElement('div');
    row.className = 'podium-row'
      + (rankNum <= 3 ? ' rank-' + rankNum : '')
      + (entry.playerId === highlightPlayerId ? ' me' : '')
      + (allowDelete ? ' can-delete' : '');
    const pos = document.createElement('span');
    pos.className = 'podium-pos';
    pos.textContent = rankNum + '.';
    const img = document.createElement('img');
    img.src = av.src;
    img.alt = av.alt;
    const name = document.createElement('span');
    name.className = 'podium-name';
    name.textContent = entry.nickname;
    const val = document.createElement('span');
    val.className = 'podium-val';
    val.textContent = PodiumStore.formatValue(entry.value, unit);
    row.append(pos, img, name, val);
    if (allowDelete && gameId) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'podium-del';
      del.title = 'Șterge din podium';
      del.textContent = '×';
      del.addEventListener('click', () => {
        if (confirm('Ștergi pe "' + entry.nickname + '" din podium?')) {
          PodiumStore.removeEntry(gameId, entry.playerId);
          renderPodiumModalContent();
          refreshCardBests();
        }
      });
      row.append(del);
    }
    container.appendChild(row);
  };

  shown.forEach((entry, idx) => appendRow(entry, idx + 1));

  if (highlightPlayerId && !hasMeInShown) {
    const myIdx = board.findIndex(r => r.playerId === highlightPlayerId);
    if (myIdx >= 0) {
      appendRow(board[myIdx], myIdx + 1);
    }
  }
}

function handleRoundFinished() {
  if (roundFinished || !active || !active.result || !activeGameDef) return;
  roundFinished = true;
  const def = activeGameDef;
  const res = active.result;
  const player = currentPlayer || { id: 'guest', nickname: 'Pilot', avatarId: AVATARS[0].id };
  const outcome = PodiumStore.record({
    player,
    gameId: def.id,
    value: res.value,
    unit: def.unit,
    order: def.order
  });

  const av = getAvatar(player.avatarId);
  document.getElementById('resAvatar').src = av.src;
  document.getElementById('resAvatar').alt = av.alt;

  if (outcome.isRecord) {
    document.getElementById('resTitle').textContent = 'Nou record, ' + player.nickname + '!';
  } else if (outcome.isTop3) {
    document.getElementById('resTitle').textContent = 'Pe podium, ' + player.nickname + '!';
  } else {
    document.getElementById('resTitle').textContent = 'Bravo, ' + player.nickname + '!';
  }

  if (res.reason === 'completed') {
    document.getElementById('resSub').textContent = 'Ai terminat toate cele 3 labirinturi.';
  } else {
    document.getElementById('resSub').textContent = 'Ai rămas fără vieți.';
  }

  document.getElementById('resScore').textContent = PodiumStore.formatValue(res.value, def.unit);
  document.getElementById('resRank').textContent = 'Locul ' + outcome.rank;
  document.getElementById('resGameName').textContent = def.name;

  renderPodiumRows(
    document.getElementById('resPodiumList'),
    outcome.board,
    def.unit,
    player.id,
    3
  );

  resultOverlay.classList.remove('hidden');

  if (outcome.isRecord || outcome.isTop3) {
    Pad.setLed('PARTY');
    SFX.fanfare();
    Confetti.burst(outcome.isRecord ? 160 : 95);
  } else {
    Pad.setLed('0');
    SFX.gameOver();
  }
}

/* ---------- Podium Modal ---------- */

function openPodiumModal(initialGameId) {
  SFX.unlock();
  SFX.click();
  const podiumGames = GAMES.filter(g => g.hasPodium);
  podiumGameId = initialGameId || podiumGameId || podiumGames[0].id;
  podiumTabs.innerHTML = '';
  for (const g of podiumGames) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'podium-tab' + (g.id === podiumGameId ? ' active' : '');
    tab.textContent = g.name;
    tab.addEventListener('click', () => {
      SFX.click();
      podiumGameId = g.id;
      renderPodiumModalContent();
    });
    podiumTabs.appendChild(tab);
  }
  renderPodiumModalContent();
  podiumOverlay.classList.remove('hidden');
}

function renderPodiumModalContent() {
  const podiumGames = GAMES.filter(g => g.hasPodium);
  Array.from(podiumTabs.children).forEach((el, idx) => {
    el.classList.toggle('active', podiumGames[idx].id === podiumGameId);
  });
  const def = podiumGames.find(g => g.id === podiumGameId) || podiumGames[0];
  const board = PodiumStore.getBoard(def.id, def.order);
  renderPodiumRows(podiumContent, board, def.unit, currentPlayer ? currentPlayer.id : null, 10, true, def.id);
}

function closePodiumModal() {
  SFX.click();
  podiumOverlay.classList.add('hidden');
}

/* ---------- Button Listeners ---------- */

document.getElementById('back').addEventListener('click', closeGame);
document.getElementById('playAgainBtn').addEventListener('click', () => {
  SFX.click();
  const idx = GAMES.findIndex(g => g === activeGameDef);
  if (idx >= 0) openGame(idx);
});
document.getElementById('toMenuBtn').addEventListener('click', closeGame);
document.getElementById('resNewPlayerBtn').addEventListener('click', () => {
  SFX.click();
  openProfileModal(true);
});
document.getElementById('newPlayerBtn').addEventListener('click', () => {
  SFX.unlock();
  SFX.click();
  openProfileModal(true);
});
document.getElementById('playerBadge').addEventListener('click', () => {
  SFX.unlock();
  SFX.click();
  openProfileModal(false);
});
document.getElementById('closeProfile').addEventListener('click', closeProfileModal);
document.getElementById('cancelProfile').addEventListener('click', closeProfileModal);
profileEl.addEventListener('click', e => {
  if (e.target === profileEl) closeProfileModal();
});
document.getElementById('openPodium').addEventListener('click', () => openPodiumModal());
document.getElementById('closePodium').addEventListener('click', closePodiumModal);
document.getElementById('closePodiumBottom').addEventListener('click', closePodiumModal);
document.getElementById('resetPodiumBtn').addEventListener('click', () => {
  if (confirm('Sigur vrei să ștergi toate scorurile de pe podium?')) {
    PodiumStore.resetAll();
    renderPodiumModalContent();
    refreshCardBests();
  }
});

muteBtn.addEventListener('click', () => {
  const m = SFX.toggleMute();
  muteBtn.textContent = m ? 'Sunet: Off' : 'Sunet: On';
});

document.getElementById('connect').addEventListener('click', e => {
  e.currentTarget.blur();
  Pad.connect();
});
const bleLockBtn = document.getElementById('bleLockBtn');
bleLockBtn.addEventListener('click', e => {
  e.currentTarget.blur();
  const next = !Pad.bleLocked;
  Pad.setBleLock(next);
  bleLockBtn.textContent = next ? 'BLE: Blocat' : 'BLE: Deschis';
  bleLockBtn.classList.toggle('locked', next);
});
document.getElementById('bleKickBtn').addEventListener('click', e => {
  e.currentTarget.blur();
  Pad.kickAll();
  lastPhoneName = '';
  lastPhoneAvatar = '';
  lastPhonePid = '';
});

/* ---------- Keyboard Navigation ---------- */

addEventListener('keydown', e => {
  if (!podiumOverlay.classList.contains('hidden')) {
    if (e.code === 'Escape') closePodiumModal();
    return;
  }
  if (!profileEl.classList.contains('hidden')) {
    if (e.code === 'Escape') closeProfileModal();
    return;
  }
  if (active) {
    if (e.code === 'Escape') closeGame();
    if (roundFinished && e.code === 'Enter') {
      const idx = GAMES.findIndex(g => g === activeGameDef);
      if (idx >= 0) openGame(idx);
    }
    return;
  }
  const cols = window.innerWidth <= 960 ? 2 : 4;
  if (e.code === 'ArrowRight') { SFX.unlock(); select(selected + 1); }
  if (e.code === 'ArrowLeft') { SFX.unlock(); select(selected - 1); }
  if (e.code === 'ArrowDown') { SFX.unlock(); select(selected + cols); }
  if (e.code === 'ArrowUp') { SFX.unlock(); select(selected - cols); }
  if (e.code === 'Enter') { SFX.unlock(); openGame(selected); }
});

/* ---------- Tilt & Game Loop ---------- */

function drawTilt(ctx, x, y) {
  const cx = W - 70;
  const cy = H - 70;
  circle(ctx, cx, cy, 48);
  paint(ctx, 'rgba(255,255,255,0.85)', 4);
  ctx.strokeStyle = 'rgba(29,43,83,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 40, cy);
  ctx.lineTo(cx + 40, cy);
  ctx.moveTo(cx, cy - 40);
  ctx.lineTo(cx, cy + 40);
  ctx.stroke();
  circle(ctx, cx + x * 34, cy - y * 34, 12);
  paint(ctx, '#ff5d73', 4);
  outlinedText(ctx, Input.source, cx, cy - 64, 16, '#ffffff', 'center');
}

document.getElementById('wifi').addEventListener('click', e => {
  e.currentTarget.blur();
  Pad.wifi();
});

function menuTilt(dt) {
  if (!Input.phone || !profileEl.classList.contains('hidden') || !podiumOverlay.classList.contains('hidden')) {
    tilt.latchX = false;
    return;
  }
  const x = Input.x;
  if (Math.abs(x) > 0.5) {
    tilt.repeat -= dt;
    if (!tilt.latchX || tilt.repeat <= 0) {
      select(selected + Math.sign(x));
      tilt.latchX = true;
      tilt.repeat = 0.8;
    }
  } else if (Math.abs(x) < 0.25) {
    tilt.latchX = false;
  }
}

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  Input.update(dt);
  syncPhoneProfile();
  if (active) {
    active.update(dt, demo ? active.autopilot() : Input);
    stageCtx.setTransform(2, 0, 0, 2, 0, 0);
    active.draw(stageCtx);
    if (!active.hideTilt) drawTilt(stageCtx, Input.x, Input.y);
    if (active.done && !roundFinished) {
      handleRoundFinished();
    }
  } else if (!menuEl.classList.contains('hidden')) {
    menuTilt(dt);
    for (const c of cards) {
      const a = c.scene.autopilot();
      c.ix = approach(c.ix, a.x, 8, dt);
      c.iy = approach(c.iy, a.y, 8, dt);
      c.scene.update(dt, { x: c.ix, y: c.iy });
      c.ctx.setTransform(2 / 3, 0, 0, 2 / 3, 0, 0);
      c.scene.draw(c.ctx);
    }
  }
  padStatus.textContent = Pad.status();
  padStatus.classList.toggle('on', Pad.fresh());
  requestAnimationFrame(frame);
}

/* ---------- Init ---------- */

const params = new URLSearchParams(location.search);
const demo = params.has('demo');
buildAvatarGrid();
Input.init();
Pad.reconnect();
select(0);

const startGame = GAMES.findIndex(g => g.id === params.get('joc'));
const savedPlayer = loadSavedPlayer();
setPlayer(savedPlayer || { id: makePlayerId(), nickname: 'Pilot 01', avatarId: AVATARS[0].id });

if (startGame >= 0) {
  openGame(startGame);
  const skip = Number(params.get('t')) || 0;
  for (let i = 0; i < skip * 60; i++) active.update(1 / 60, active.autopilot());
} else {
  showMenuScreen();
}
requestAnimationFrame(frame);
