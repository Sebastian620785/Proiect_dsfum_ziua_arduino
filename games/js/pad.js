const PAD_TIMEOUT_MS = 250;
const PAD_DEAD = 0.06;
const PAD_FULL = 0.85;
const WIFI_URL = 'http://localhost:8766/stream';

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

  async connect() {
    if (!('serial' in navigator)) {
      alert('Browserul nu poate citi portul USB. Deschide jocul în Chrome sau Edge.');
      return;
    }
    try {
      const port = await navigator.serial.requestPort();
      await this.start(port);
    } catch (e) {
    }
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
    if (!('serial' in navigator) || this.open) return;
    try {
      const ports = await navigator.serial.getPorts();
      if (ports.length) await this.start(ports[0]);
    } catch (e) {
    }
  },

  async start(port) {
    if (this.open) return;
    await port.open({ baudRate: 115200 });
    this.open = true;
    const decoder = new TextDecoderStream();
    port.readable.pipeTo(decoder.writable).catch(() => {});
    const reader = decoder.readable.getReader();
    let buf = '';
    let skip = false;
    try {
      while (true) {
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
    }
    this.open = false;
    this.phone = false;
    try {
      await port.close();
    } catch (e) {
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
  }
};
