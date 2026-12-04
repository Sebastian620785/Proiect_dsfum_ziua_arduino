export const PLAYER_COLORS = ['#e63946', '#3a86ff'];
const HINTS = [
  'A / D sau înclină telefonul · Space, FOC sau ține înainte = gata',
  '← / → sau înclină telefonul · Enter, FOC sau ține înainte = gata'
];
const IDLE = { x: 0, y: 0, fire: false, fireHeld: false, navX: 0, source: 'calculator' };

export class Match {
  constructor(ui, options, labels) {
    this.options = options;
    this.labels = labels;
    this.phase = 'select';
    this.choice = [0, 1 % options.length];
    this.ready = [false, false];
    this.bot = [false, false];
    this.timer = 0;
    this.flash = 0;
    ui.innerHTML = '<div class="half"></div><div class="half"></div><div class="center"></div>';
    this.halves = [...ui.querySelectorAll('.half')];
    this.center = ui.querySelector('.center');
  }

  begin() {
    this.choice.forEach((c, i) => this.onChoose(i, this.options[c]));
    this.renderSelect(0);
    this.renderSelect(1);
  }

  setBot(i, on) {
    this.bot[i] = on;
    if (on && this.phase === 'select') this.ready[i] = true;
    if (this.phase === 'select') this.renderSelect(i);
  }

  inputs(players) {
    return players.map((p, i) => {
      if (!this.bot[i]) return p;
      if (this.phase !== 'play') return IDLE;
      return Object.assign({}, IDLE, this.botInput(i));
    });
  }

  stepPhase(dt, inp) {
    if (this.phase === 'select') {
      inp.forEach((p, i) => {
        this.halves[i].style.setProperty('--hold', this.ready[i] ? 0 : Math.min(1, p.hold || 0));
        if (this.ready[i]) return;
        if (p.navX) {
          const n = this.options.length;
          this.choice[i] = (this.choice[i] + p.navX + n) % n;
          this.onChoose(i, this.options[this.choice[i]]);
          this.renderSelect(i);
        }
        if (p.fire || p.confirm) {
          this.ready[i] = true;
          this.renderSelect(i);
        }
      });
      if (this.ready[0] && this.ready[1]) {
        this.startRound();
        this.buildHud();
        this.phase = 'count';
        this.timer = 3.4;
      }
    } else if (this.phase === 'count') {
      this.timer -= dt;
      const n = Math.ceil(this.timer - 0.4);
      this.center.innerHTML = n > 0 ? '<div class="count">' + n + '</div>' : '';
      if (this.timer <= 0.4) {
        this.phase = 'play';
        this.flash = 0.8;
      }
    } else if (this.phase === 'play') {
      if (this.flash > 0) {
        this.flash -= dt;
        this.center.innerHTML = this.flash > 0 ? '<div class="count go">START!</div>' : '';
      }
    } else if (this.phase === 'end') {
      this.timer -= dt;
      if (this.timer <= 0 && (inp[0].fire || inp[1].fire || inp[0].confirm || inp[1].confirm || this.bot[0] && this.bot[1])) {
        this.center.innerHTML = '';
        this.phase = 'select';
        this.ready = [this.bot[0], this.bot[1]];
        this.resetRound();
        this.renderSelect(0);
        this.renderSelect(1);
      }
    }
  }

  finish(winner, line) {
    this.phase = 'end';
    this.timer = 1.5;
    this.center.innerHTML = '<div class="win" style="--c:' + PLAYER_COLORS[winner] + '">JUCĂTORUL ' + (winner + 1) + ' A CÂȘTIGAT!</div>' +
      '<div class="sub">' + line + '</div><div class="sub">FOC, Space / Enter sau ține telefonul înainte pentru încă o rundă · Esc pentru meniu</div>';
  }

  renderSelect(i) {
    const o = this.options[this.choice[i]];
    const stats = Object.entries(o.stats).map(([k, v]) =>
      '<div class="stat"><span>' + k + '</span><b><i style="width:' + v * 10 + '%"></i></b></div>').join('');
    const who = this.bot[i] ? 'CALCULATOR' : 'JUCĂTOR ' + (i + 1);
    const state = this.ready[i] ? '<div class="ready ok">GATA! Așteptăm adversarul…</div>' : '<div class="ready">' + HINTS[i] + '</div>';
    this.halves[i].innerHTML =
      '<div class="select" style="--c:' + PLAYER_COLORS[i] + '">' +
      '<div class="ptag">' + who + '</div>' +
      '<h2>' + this.labels.choose + '</h2>' +
      '<div class="opt"><span>◀</span><div><small>' + o.cls + '</small><strong>' + o.name + '</strong></div><span>▶</span></div>' +
      '<p class="desc">' + o.desc + '</p>' +
      '<div class="stats">' + stats + '</div>' +
      (o.extra ? '<div class="extra">' + o.extra + '</div>' : '') + state + '</div>';
  }
}
