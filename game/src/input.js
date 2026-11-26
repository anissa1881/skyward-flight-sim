// Keyboard and mouse input. Keys take over the moment they are pressed; the mouse steers
// while it is moving and hands back to neutral when it rests. Every action the game needs
// is a named field, so the flight model never reads the DOM.

export const KEYS = {
  throttleUp: ['KeyW', 'ShiftLeft', 'ShiftRight'],
  throttleDown: ['KeyS', 'ControlLeft', 'ControlRight'],
  pitchUp: ['ArrowUp', 'KeyI'],
  pitchDown: ['ArrowDown', 'KeyK'],
  rollLeft: ['ArrowLeft', 'KeyA'],
  rollRight: ['ArrowRight', 'KeyD'],
  rudderLeft: ['KeyQ'],
  rudderRight: ['KeyE'],
  brakes: ['KeyB'],
  gear: ['KeyG'],
  flaps: ['KeyF'],
  camera: ['KeyV', 'KeyC'],
  pause: ['KeyP', 'Escape'],
  hud: ['KeyH'],
  sas: ['KeyX'],
};

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.mouseX = 0; // -1..1, recent mouse position relative to centre
    this.mouseY = 0;
    this.mouseActive = 0; // seconds since the mouse last moved
    this.mouseDown = false;
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.down.add(e.code);
      this.pressed.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); this.mouseDown = false; });
    window.addEventListener('mousemove', (e) => {
      this.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseY = (e.clientY / window.innerHeight) * 2 - 1;
      this.mouseActive = 0;
      this.mouseDown = true;
    });
    window.addEventListener('mousedown', () => { this.mouseDown = true; });
    window.addEventListener('mouseup', () => { this.mouseDown = false; });
  }

  is(code) { return this.down.has(code); }
  any(codes) { return codes.some((c) => this.down.has(c)); }
  /** True once for the frame the key went down; call endFrame() every tick. */
  hit(codes) { return codes.some((c) => this.pressed.has(c)); }
  endFrame(dt) {
    this.pressed.clear();
    this.mouseActive += dt;
    if (this.mouseActive > 1.2) this.mouseDown = false;
  }

  /** Stick deflection -1..1 from keys, or from the mouse when it is the last thing moved. */
  stick() {
    let pitch = 0;
    let roll = 0;
    if (this.any(KEYS.pitchUp)) pitch -= 1;
    if (this.any(KEYS.pitchDown)) pitch += 1;
    if (this.any(KEYS.rollLeft)) roll -= 1;
    if (this.any(KEYS.rollRight)) roll += 1;
    if (pitch === 0 && roll === 0 && this.mouseDown && this.mouseActive < 1.2) {
      roll = Math.max(-1, Math.min(1, this.mouseX * 1.4));
      pitch = Math.max(-1, Math.min(1, this.mouseY * 1.4));
    }
    return { pitch, roll };
  }
}
