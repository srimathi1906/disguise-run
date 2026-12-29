const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

export class InputHandler {
  constructor(target = window) {
    this.target = target;
    this.pressedKeys = new Set();
    this.justPressedKeys = new Set();
    this.attached = false;

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onBlur = this.onBlur.bind(this);
  }

  attach() {
    if (this.attached) return;
    this.target.addEventListener('keydown', this.onKeyDown);
    this.target.addEventListener('keyup', this.onKeyUp);
    this.target.addEventListener('blur', this.onBlur);
    this.attached = true;
    this.bindTouchControls();
  }

  bindTouchControls() {
    const controls = document.querySelectorAll('[data-control]');
    for (const control of controls) {
      const code = control.dataset.control;
      const press = (event) => {
        event.preventDefault();
        if (!this.pressedKeys.has(code)) this.justPressedKeys.add(code);
        this.pressedKeys.add(code);
        control.classList.add('is-active');
      };
      const release = (event) => {
        event.preventDefault();
        this.pressedKeys.delete(code);
        control.classList.remove('is-active');
      };
      control.addEventListener('pointerdown', press);
      control.addEventListener('pointerup', release);
      control.addEventListener('pointercancel', release);
      control.addEventListener('pointerleave', release);
    }
  }

  detach() {
    if (!this.attached) return;
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    this.target.removeEventListener('blur', this.onBlur);
    this.attached = false;
    this.reset();
  }

  onKeyDown(event) {
    if (PREVENT_DEFAULT_KEYS.has(event.code)) {
      event.preventDefault();
    }

    if (!this.pressedKeys.has(event.code)) {
      this.justPressedKeys.add(event.code);
    }
    this.pressedKeys.add(event.code);
  }

  onKeyUp(event) {
    this.pressedKeys.delete(event.code);
  }

  onBlur() {
    this.reset();
  }

  isDown(code) {
    return this.pressedKeys.has(code);
  }

  wasPressed(code) {
    return this.justPressedKeys.has(code);
  }

  getMovementVector() {
    let x = 0;
    let y = 0;

    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;

    // Normalize diagonal movement
    if (x !== 0 && y !== 0) {
      const length = Math.hypot(x, y);
      x /= length;
      y /= length;
    }

    return { x, y };
  }

  endFrame() {
    this.justPressedKeys.clear();
  }

  reset() {
    this.pressedKeys.clear();
    this.justPressedKeys.clear();
  }
}
