import { approach, clamp } from './util.js';

const KEYMAP = [
  { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', fire: 'Space' },
  { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', fire: 'Enter' }
];
const TIMEOUT_MS = 250;

export class Controls {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this.ports = 0;
    this.players = [0, 1].map(() => ({ x: 0, y: 0, fire: false, fireHeld: false, navX: 0, source: 'tastatură', phone: null, latch: false }));
    addEventListener('keydown', e => {
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  key(code) { return this.keys.has(code) ? 1 : 0; }
  hit(code) { return this.pressed.has(code); }

  update(dt) {
    const now = performance.now();
    this.players.forEach((p, i) => {
      const k = KEYMAP[i];
      const ph = p.phone;
      p.navX = 0;
      if (ph && ph.active && now - ph.at < TIMEOUT_MS) {
        p.x = ph.x;
        p.y = ph.y;
        p.fire = ph.edge;
        p.fireHeld = ph.b;
        ph.edge = false;
        p.source = 'telefon';
        if (Math.abs(p.x) > 0.6 && !p.latch) {
          p.navX = Math.sign(p.x);
          p.latch = true;
        }
        if (Math.abs(p.x) < 0.3) p.latch = false;
      } else {
        p.x = approach(p.x, this.key(k.right) - this.key(k.left), 10, dt);
        p.y = approach(p.y, this.key(k.up) - this.key(k.down), 10, dt);
        p.fire = this.hit(k.fire);
        p.fireHeld = this.keys.has(k.fire);
        p.navX = (this.hit(k.right) ? 1 : 0) - (this.hit(k.left) ? 1 : 0);
        p.source = 'tastatură';
      }
    });
    this.pressed.clear();
  }

  status() {
    const phones = this.players.filter(p => p.source === 'telefon').length;
    if (!this.ports) return 'Niciun controller conectat · se joacă de la tastatură';
    return 'Plăci conectate: ' + this.ports + ' · telefoane active: ' + phones;
  }

  async connect() {
    if (!('serial' in navigator)) {
      alert('Browserul nu poate citi portul USB. Deschide jocul în Chrome sau Edge.');
      return;
    }
    let port;
    try {
      port = await navigator.serial.requestPort();
      await port.open({ baudRate: 115200 });
    } catch (e) {
      return;
    }
    this.ports++;
    this.read(port);
  }

  async read(port) {
    const slot = { player: null };
    const decoder = new TextDecoderStream();
    port.readable.pipeTo(decoder.writable).catch(() => {});
    const reader = decoder.readable.getReader();
    let buf = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          this.line(slot, buf.slice(0, i).trim());
          buf = buf.slice(i + 1);
        }
        if (buf.length > 2048) buf = '';
      }
    } catch (e) {
    }
    this.ports--;
    if (slot.player !== null) this.players[slot.player].phone = null;
  }

  line(slot, text) {
    let m;
    try {
      m = JSON.parse(text);
    } catch (e) {
      return;
    }
    if (!m || typeof m.device !== 'string' || !m.device.startsWith('ZiuaPad')) return;
    if (Array.isArray(m.players)) {
      m.players.slice(0, 2).forEach((s, i) => this.setPhone(i, s));
      return;
    }
    if (slot.player === null) {
      if (m.device === 'ZiuaPad2') slot.player = 1;
      else if (m.device === 'ZiuaPad1') slot.player = 0;
      else slot.player = this.players[0].phone ? 1 : 0;
    }
    this.setPhone(slot.player, m);
  }

  setPhone(i, s) {
    const p = this.players[i];
    const old = p.phone;
    const b = s.b === 1 || s.b === true;
    p.phone = {
      active: !!s.active,
      x: clamp((s.x || 0) / 1000, -1, 1),
      y: clamp((s.y || 0) / 1000, -1, 1),
      b,
      edge: (old && old.edge) || (b && !(old && old.b)),
      at: performance.now()
    };
  }
}
