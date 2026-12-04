const PAD_TIMEOUT_MS = 250;
const PAD_DEAD = 0.06;
const PAD_FULL = 0.85;
const WIFI_URL = 'http://localhost:8766/stream';

function isUsbPort(port) {
  const info = port.getInfo ? port.getInfo() : {};
  return !!info.usbVendorId;
}

function shapeAxis(v) {
  const a = Math.abs(v);
  if (a < PAD_DEAD) return 0;
  const u = Math.min(1, (a - PAD_DEAD) / (PAD_FULL - PAD_DEAD));
  return Math.sign(v) * (0.35 * u + 0.65 * u * u);
}

const Pad = {
  open: false,
  phone: false,
  x: 0,
  y: 0,
  at: 0,
  wifiSource: null,
  playerName: '',
  playerAvatar: '',
  playerPid: '',
  bleLocked: false,
  port: null,
  reader: null,
  writer: null,
  ledState: 'MENU',
  _encoder: new TextEncoder(),
  _pipePromise: null,
  _closePromise: null,
  _starting: false,

  fresh() {
    return this.open && this.phone && performance.now() - this.at < PAD_TIMEOUT_MS;
  },

  status() {
    if (this.wifiSource && !this.open) return 'Pornește telefon/server.py pe laptop';
    if (!this.open) return 'Telefon neconectat · se joacă de la tastatură';
    const via = this.wifiSource ? 'Wi-Fi' : 'ESP32';
    if (!this.fresh()) return 'Conectat prin ' + via + ' · așteptăm telefonul';
    return 'Telefon conectat prin ' + via;
  },

  setLed(mode) {
    const isPulse = mode === 'HIT' || mode === 'STAR';
    if (!isPulse) {
      if (this.ledState === mode && this.writer) return;
      this.ledState = mode;
    }
    if (!this.writer) return;
    this.writer.write(this._encoder.encode('L:' + mode + '\n')).catch(() => {});
  },

  setBleLock(locked) {
    this.bleLocked = !!locked;
    if (!this.writer) return;
    this.writer.write(this._encoder.encode(this.bleLocked ? 'B:LOCK\n' : 'B:OPEN\n')).catch(() => {});
  },

  kickAll() {
    this.phone = false;
    this.x = 0;
    this.y = 0;
    this.playerName = '';
    this.playerAvatar = '';
    this.playerPid = '';
    if (!this.writer) return;
    this.writer.write(this._encoder.encode('B:KICK\n')).catch(() => {});
  },

  async connect() {
    if (!('serial' in navigator)) {
      alert('Browserul nu poate citi portul USB. Deschide jocul în Chrome sau Edge.');
      return;
    }
    if (this.wifiSource) {
      this.wifiSource.close();
      this.wifiSource = null;
      this.open = false;
      sessionStorage.removeItem('ziuapad-wifi');
    }
    let port;
    try {
      port = await navigator.serial.requestPort();
    } catch (e) {
      if (e && e.name !== 'NotFoundError') alert('Nu pot alege portul: ' + (e.message || e));
      return;
    }
    if (!isUsbPort(port)) {
      alert('Ai ales un port Bluetooth, nu placa. Alege portul USB al plăcii, de exemplu „FT232R USB UART (COM7)” sau „USB Serial”.');
      return;
    }
    if (this.port !== port) await this.close();
    this.userAsked = true;
    await this.start(port);
  },

  wifi() {
    if (this.wifiSource) return;
    sessionStorage.setItem('ziuapad-wifi', '1');
    const es = new EventSource(WIFI_URL);
    this.wifiSource = es;
    es.onmessage = e => {
      this.open = true;
      this.line(e.data);
    };
    es.onerror = () => {
      this.open = false;
      this.phone = false;
    };
  },

  async reconnect() {
    if (sessionStorage.getItem('ziuapad-wifi')) {
      this.wifi();
      return;
    }
    if (!('serial' in navigator) || this.open || this._starting) return;
    try {
      const ports = (await navigator.serial.getPorts()).filter(isUsbPort);
      if (ports.length) await this.start(ports[0]);
    } catch (e) {
    }
  },

  async close() {
    if (this._closePromise) return this._closePromise;
    const port = this.port;
    const reader = this.reader;
    const writer = this.writer;
    const pipe = this._pipePromise;
    if (!port && !reader && !writer) return;
    this.open = false;
    this.phone = false;
    this.reader = null;
    this.writer = null;
    this.port = null;
    this._pipePromise = null;
    this._closePromise = (async () => {
      if (reader) {
        try { await reader.cancel(); } catch (e) {}
        try { reader.releaseLock(); } catch (e) {}
      }
      if (pipe) {
        try { await pipe; } catch (e) {}
      }
      if (writer) {
        try { writer.releaseLock(); } catch (e) {}
      }
      if (port) {
        try { await port.close(); } catch (e) {}
      }
    })();
    try {
      await this._closePromise;
    } finally {
      this._closePromise = null;
    }
  },

  async start(port) {
    if (this.open || this._starting) return;
    this._starting = true;
    let opened = false;
    let lastError = '';
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        await port.open({ baudRate: 115200 });
        opened = true;
        break;
      } catch (e) {
        lastError = (e && e.message) || String(e);
        if (e && e.name === 'InvalidStateError') {
          opened = true;
          break;
        }
        if (attempt < 5) {
          await new Promise(r => setTimeout(r, 250));
        }
      }
    }
    this._starting = false;
    if (!opened) {
      if (this.userAsked) alert('Nu pot deschide portul plăcii: ' + lastError + ' · Dacă e ocupat, închide Serial Monitor, Arduino IDE sau alt tab cu jocul, apoi apasă din nou „Conectează telefonul (ESP32)”.');
      this.userAsked = false;
      return;
    }
    this.userAsked = false;

    this.port = port;
    this.open = true;
    if (port.writable) {
      this.writer = port.writable.getWriter();
      this.writer.write(this._encoder.encode('L:' + this.ledState + '\n')).catch(() => {});
      if (this.bleLocked) {
        this.writer.write(this._encoder.encode('B:LOCK\n')).catch(() => {});
      }
    }
    const decoder = new TextDecoderStream();
    this._pipePromise = port.readable.pipeTo(decoder.writable).catch(() => {});
    this.reader = decoder.readable.getReader();
    let buf = '';
    let skip = false;
    try {
      while (true) {
        const reader = this.reader;
        if (!reader) break;
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          if (!skip) this.line(buf.slice(0, i).trim());
          skip = false;
          buf = buf.slice(i + 1);
        }
        if (buf.length > 512) {
          buf = '';
          skip = true;
        }
      }
    } catch (e) {
    } finally {
      await this.close();
    }
  },

  line(text) {
    let m;
    try {
      m = JSON.parse(text);
    } catch (e) {
      return;
    }
    if (!m || typeof m.device !== 'string' || !m.device.startsWith('ZiuaPad')) return;
    const s = Array.isArray(m.players) ? m.players[0] : m;
    if (!s) return;
    this.phone = !!s.active;
    this.x = this.phone ? clamp((Number(s.x) || 0) / 1000, -1, 1) : 0;
    this.y = this.phone ? clamp((Number(s.y) || 0) / 1000, -1, 1) : 0;
    this.at = performance.now();

    const rawName = typeof s.name === 'string' ? s.name : (typeof m.name === 'string' ? m.name : '');
    const rawAvatar = typeof s.avatar === 'string' ? s.avatar : (typeof m.avatar === 'string' ? m.avatar : '');
    const rawPid = typeof s.pid === 'string' ? s.pid : (typeof m.pid === 'string' ? m.pid : '');
    const cleanName = rawName.trim().replace(/\s+/g, ' ').slice(0, 16);
    const cleanPid = rawPid.trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 10);
    if (cleanName) this.playerName = cleanName;
    if (rawAvatar && rawAvatar.trim()) this.playerAvatar = rawAvatar.trim();
    if (cleanPid) this.playerPid = cleanPid;
  }
};

window.addEventListener('pagehide', () => {
  Pad.close();
});
