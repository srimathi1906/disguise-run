import { GameLoop } from './GameLoop.js';
import { InputHandler } from './InputHandler.js';
import { Renderer } from './Renderer.js';
import { GameScene } from '../scenes/GameScene.js';

export class Engine {
  constructor(canvas, config, hud = {}) {
    this.canvas = canvas;
    this.config = config;
    this.hud = hud;

    this.renderer = new Renderer(canvas, config.canvas);
    this.input = new InputHandler();
    this.scene = new GameScene(config);

    this.paused = false;
    this.fpsTimer = 0;
    this.frameCount = 0;
    this.fps = 0;

    this.loop = new GameLoop({
      maxDeltaTime: config.loop.maxDeltaTime,
      update: (dt) => this.update(dt),
      render: () => this.render(),
    });
  }

  start() {
    this.input.attach();
    this.scene.init();
    this.loop.start();
    this.updateHud();

    this.onCanvasClick = (event) => {
      if (typeof this.scene.handleClick !== 'function') return;
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const x = (event.clientX - rect.left) * scaleX;
      const y = (event.clientY - rect.top) * scaleY;
      this.scene.handleClick(x, y);
    };
    this.canvas.addEventListener('click', this.onCanvasClick);
  }

  stop() {
    this.loop.stop();
    this.input.detach();
    if (this.onCanvasClick) {
      this.canvas.removeEventListener('click', this.onCanvasClick);
    }
  }

  togglePause() {
    this.paused = !this.paused;
    this.updateHud();
  }

  update(dt) {
    if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
      this.togglePause();
    }

    if (!this.paused) {
      this.scene.update(dt, this.input);
    }

    this.input.endFrame();

    // Update FPS counter once per second
    this.frameCount += 1;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 1) {
      this.fps = Math.round(this.frameCount / this.fpsTimer);
      this.frameCount = 0;
      this.fpsTimer = 0;
      this.updateHud();
    }
  }

  render() {
    this.renderer.clear();
    this.scene.render(this.renderer);

    if (this.paused) {
      this.renderer.drawOverlayText('PAUSED', 'Press P or Esc to resume');
    }
  }

  updateHud() {
    if (this.hud.fps) {
      this.hud.fps.textContent = `FPS: ${this.fps}`;
    }
    if (this.hud.status) {
      this.hud.status.textContent = this.paused ? 'PAUSED' : 'RUNNING';
    }
  }
}
