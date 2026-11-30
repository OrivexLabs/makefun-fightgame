// Keyboard + mouse input with press buffering, so an attack pressed a
// few frames before it can come out still fires (responsive inputs).
import { CONTROLS } from './config.js';

const BUFFER_FRAMES = 9;

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Map(); // code -> frame number of the press
    this.frame = 0;
    this.mouse = { x: 0, y: 0, clicked: false };
    this.onFirstGesture = null;
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        this.down.add(e.code);
        this.pressed.set(e.code, this.frame);
        if (this.onFirstGesture) this.onFirstGesture();
      }
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => {
      this.down.clear();
    });
    window.addEventListener('mousedown', (e) => {
      const rect = e.target.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
      this.mouse.clicked = true;
      if (this.onFirstGesture) this.onFirstGesture();
    });
  }

  tick() {
    this.frame++;
    // Drop stale buffered presses.
    for (const [code, at] of this.pressed) {
      if (this.frame - at > BUFFER_FRAMES) this.pressed.delete(code);
    }
  }

  held(code) { return this.down.has(code); }

  // True once for a buffered press; consumes it.
  consume(code) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  consumeClick() {
    const c = this.mouse.clicked;
    this.mouse.clicked = false;
    return c;
  }

  // Per-player control state for one frame.
  playerState(which) {
    const map = CONTROLS[which];
    const state = {
      left: this.held(map.left),
      right: this.held(map.right),
      jump: this.consume(map.jump),
      block: this.held(map.block),
      jab: this.consume(map.jab),
      kick: this.consume(map.kick),
      special: this.consume(map.special),
    };
    return state;
  }
}
