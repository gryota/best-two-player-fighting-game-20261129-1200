// Ember Clash — input.js
// Keyboard + mouse. P1: WASD gerak, F/G/H jurus. P2: panah, J/K/L jurus.
// Menyimpan state tombol (held) dan tepi tekan (pressed, sekali per frame).

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  light: 'KeyJ', heavy: 'KeyK', special: 'KeyL',
};

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = false;
    this.anyKey = false;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
      this.anyKey = true;
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => { this.held.clear(); this.pressed.clear(); });

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
      this.clicked = true;
    });
  }

  // Dipanggil di akhir tiap frame: tepi tekan hanya hidup satu frame.
  endFrame() {
    this.pressed.clear();
    this.clicked = false;
    this.anyKey = false;
  }

  isHeld(code) { return this.held.has(code); }
  wasPressed(code) { return this.pressed.has(code); }

  // Arah gerak -1/0/1 untuk satu pemain, dari mapping tombolnya.
  axis(map) {
    let a = 0;
    if (this.isHeld(map.left)) a -= 1;
    if (this.isHeld(map.right)) a += 1;
    return a;
  }
}
