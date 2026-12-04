import { approach, clamp } from './util.js';

const KEYMAP = [
  { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', fire: 'Space' },
  { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', fire: 'Enter' }
];
const TIMEOUT_MS = 250;
const DEAD = 0.06;
const FULL = 0.85;

export function shapeAxis(v) {
  const a = Math.abs(v);
  if (a < DEAD) return 0;
  const u = Math.min(1, (a - DEAD) / (FULL - DEAD));
  return Math.sign(v) * (0.35 * u + 0.65 * u * u);
}

export class Controls {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this.ports = 0;
    this.openPorts = new Map();
    this.closing = false;
    this.players = [0, 1].map(() => ({ x: 0, y: 0, fire: false, fireHeld: false, navX: 0, hold: 0, confirm: false, armed: false, source: 'tastatură', phone: null, latch: false }));
    this.reconnect();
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
      p.confirm = false;
      if (ph && ph.active && now - ph.at < TIMEOUT_MS) {
        p.x = approach(p.x, shapeAxis(ph.x), 18, dt);
        p.y = approach(p.y, shapeAxis(ph.y), 18, dt);
        p.fire = ph.edge || this.hit(k.fire);
        p.fireHeld = ph.b || this.keys.has(k.fire);
        ph.edge = false;
        p.source = 'telefon';
        if (Math.abs(p.x) > 0.6 && !p.latch) {
          p.navX = Math.sign(p.x);
          p.latch = true;
        }
        if (Math.abs(p.x) < 0.3) p.latch = false;
        if (p.y < 0.2) p.armed = true;
        if (p.armed && p.y > 0.5 && Math.abs(p.x) < 0.5) p.hold += dt;
        else p.hold = Math.max(0, p.hold - dt * 2);
        if (p.hold >= 1) {
          p.hold = 0;
          p.armed = false;
          p.confirm = true;
        }
      } else {
        p.hold = 0;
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

  wifi() {
    const slot = { player: null };
    const es = new EventSource('http://localhost:8766/stream');
    let open = false;
    es.onmessage = e => {
      if (!open) {
        open = true;
        this.ports++;
      }
      this.line(slot, e.data);
    };
    es.onerror = () => {
      if (open) this.ports--;
      open = false;
      this.players.forEach(p => { p.phone = null; });
    };
  }

  async reconnect() {
    if (sessionStorage.getItem('ziuapad-wifi')) this.wifi();
    if (!('serial' in navigator)) return;
    try {
      for (const port of await navigator.serial.getPorts()) {
        if (port.getInfo && port.getInfo().usbVendorId) this.open(port);
      }
    } catch (e) {
    }
  }

  async open(port) {
    if (this.openPorts.has(port) || this.closing) return;
    let opened = false;
    for (let attempt = 0; attempt < 6; attempt++) {
      if (this.closing) return;
      try {
        await port.open({ baudRate: 115200 });
        opened = true;
        break;
      } catch (e) {
        if (attempt < 5) await new Promise(r => setTimeout(r, 250));
      }
    }
    if (!opened || this.closing) {
      if (opened) {
        try { await port.close(); } catch (e) {}
      }
      return;
    }
    const entry = { port, reader: null, pipeDone: null };
    this.openPorts.set(port, entry);
    this.ports = this.openPorts.size;
    this.read(port, entry);
  }

  async connect() {
    if (!('serial' in navigator)) {
      alert('Browserul nu poate citi portul USB. Deschide jocul în Chrome sau Edge.');
      return;
    }
    let port;
    try {
      port = await navigator.serial.requestPort();
    } catch (e) {
      return;
    }
    if (!(port.getInfo && port.getInfo().usbVendorId)) {
      alert('Ai ales un port Bluetooth, nu placa. Alege portul USB al plăcii, de exemplu „FT232R USB UART (COM7)” sau „USB Serial”.');
      return;
    }
    await this.open(port);
    if (!this.openPorts.has(port)) {
      alert('Portul COM al plăcii e ocupat. Închide Serial Monitor din Arduino IDE (sau tot Arduino IDE), apoi apasă din nou „Conectează plăcile ESP32”.');
    }
  }

  async closeAll() {
    this.closing = true;
    const entries = Array.from(this.openPorts.values());
    this.openPorts.clear();
    this.ports = 0;
    this.players.forEach(p => { p.phone = null; });
    const closingAll = Promise.all(entries.map(async entry => {
      try {
        if (entry.reader) await entry.reader.cancel();
      } catch (e) {}
      try {
        if (entry.pipeDone) await entry.pipeDone;
      } catch (e) {}
      try {
        if (entry.reader) entry.reader.releaseLock();
      } catch (e) {}
      try {
        await entry.port.close();
      } catch (e) {}
    }));
    await Promise.race([closingAll, new Promise(r => setTimeout(r, 600))]);
  }

  async read(port, entry) {
    const slot = { player: null };
    const decoder = new TextDecoderStream();
    const pipeDone = port.readable.pipeTo(decoder.writable).catch(() => {});
    const reader = decoder.readable.getReader();
    entry.reader = reader;
    entry.pipeDone = pipeDone;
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
    } finally {
      try { reader.releaseLock(); } catch (e) {}
      this.openPorts.delete(port);
      this.ports = this.openPorts.size;
      if (slot.player !== null) this.players[slot.player].phone = null;
    }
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
