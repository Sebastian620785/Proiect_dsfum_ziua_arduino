const Input = {
  keys: new Set(),
  x: 0,
  y: 0,
  source: 'TASTATURĂ',

  init() {
    addEventListener('keydown', e => this.keys.add(e.code));
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  },

  has(...codes) {
    return codes.some(c => this.keys.has(c)) ? 1 : 0;
  },

  update(dt) {
    const tx = this.has('ArrowRight', 'KeyD') - this.has('ArrowLeft', 'KeyA');
    const ty = this.has('ArrowUp', 'KeyW') - this.has('ArrowDown', 'KeyS');
    this.x = approach(this.x, tx, 8, dt);
    this.y = approach(this.y, ty, 8, dt);
  }
};
