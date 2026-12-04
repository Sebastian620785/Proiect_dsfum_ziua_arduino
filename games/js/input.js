const Input = {
  keys: new Set(),
  x: 0,
  y: 0,
  flapQueued: false,
  phone: false,
  source: 'TASTATURĂ',

  init() {
    addEventListener('keydown', e => {
      if (!e.repeat && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
        this.flapQueued = true;
      }
      this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => {
      this.keys.clear();
      this.flapQueued = false;
    });
  },

  consumeFlap() {
    const f = this.flapQueued;
    this.flapQueued = false;
    return f;
  },

  has(...codes) {
    return codes.some(c => this.keys.has(c)) ? 1 : 0;
  },

  update(dt) {
    const kx = this.has('ArrowRight', 'KeyD') - this.has('ArrowLeft', 'KeyA');
    const ky = this.has('ArrowUp', 'KeyW', 'Space') - this.has('ArrowDown', 'KeyS');
    this.phone = Pad.fresh() && !kx && !ky;
    if (this.phone) {
      this.x = approach(this.x, shapeAxis(Pad.x), 18, dt);
      this.y = approach(this.y, shapeAxis(Pad.y), 18, dt);
      this.source = 'TELEFON';
    } else {
      this.x = approach(this.x, kx, 8, dt);
      this.y = approach(this.y, ky, 8, dt);
      this.source = 'TASTATURĂ';
    }
  }
};
