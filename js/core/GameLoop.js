export class GameLoop {
  constructor({ update, render, maxDeltaTime = 0.05 }) {
    this.update = update;
    this.render = render;
    this.maxDeltaTime = maxDeltaTime;

    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.tick = this.tick.bind(this);
    this.accumulator = 0;
    this.fixedDt = 1 / 60;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  tick(now) {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), this.maxDeltaTime);

    this.accumulator += dt;
    while (this.accumulator >= this.fixedDt) {
      this.update(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }
    this.render();

    this.rafId = requestAnimationFrame(this.tick);
  }
}
