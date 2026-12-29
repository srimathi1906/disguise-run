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
    this.screen = 'menu';
    this.progress = this.loadProgress();
    this.fpsTimer = 0;
    this.frameCount = 0;
    this.fps = 0;
    this.needsRender = true;

    this.loop = new GameLoop({
      maxDeltaTime: config.loop.maxDeltaTime,
      update: (dt) => this.update(dt),
      render: () => this.render(),
    });
  }

  start() {
    this.input.attach();
    this.onVisibilityChange = () => {
      if (document.hidden && this.screen === 'playing') this.pause();
    };
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.scene.init();
    this.loop.start();
    this.bindOverlay();
    this.showMenu();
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
    if (this.onVisibilityChange) {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (this.onCanvasClick) {
      this.canvas.removeEventListener('click', this.onCanvasClick);
    }
  }

  togglePause() {
    if (this.screen === 'playing') {
      this.pause();
    } else if (this.screen === 'paused') {
      this.resume();
    }
  }

  loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem('disguise-run-progress'));
      return {
        currentLevel: saved?.currentLevel === 2 ? 2 : 1,
        unlockedLevel: saved?.unlockedLevel === 2 ? 2 : 1,
        highScore: Number(saved?.highScore) || 0,
      };
    } catch {
      return { currentLevel: 1, unlockedLevel: 1, highScore: 0 };
    }
  }

  saveProgress() {
    try {
      localStorage.setItem('disguise-run-progress', JSON.stringify(this.progress));
    } catch {
      // Keep the in-memory progress available when storage is blocked.
    }
  }

  bindOverlay() {
    this.overlay = document.getElementById('game-overlay');
    this.overlayEyebrow = document.getElementById('overlay-eyebrow');
    this.overlayTitle = document.getElementById('overlay-title');
    this.overlayMessage = document.getElementById('overlay-message');
    this.overlayActions = document.getElementById('overlay-actions');

    this.overlayActions.addEventListener('click', (event) => {
      const action = event.target.closest('button')?.dataset.action;
      if (action) this.performAction(action);
    });
  }

  setOverlay({ eyebrow, title, message, buttons }) {
    this.needsRender = true;
    this.overlayEyebrow.textContent = eyebrow;
    this.overlayTitle.textContent = title;
    this.overlayMessage.textContent = message;
    this.overlayActions.replaceChildren();

    for (const button of buttons) {
      const element = document.createElement('button');
      element.type = 'button';
      element.className = `menu-button${button.primary ? ' primary' : ''}${button.danger ? ' danger' : ''}`;
      element.dataset.action = button.action;
      element.textContent = button.label;
      this.overlayActions.appendChild(element);
    }

    this.overlay.classList.add('is-visible');
  }

  hideOverlay() {
    this.overlay.classList.remove('is-visible');
    this.needsRender = true;
  }

  showMenu() {
    this.screen = 'menu';
    this.paused = false;
    this.setOverlay({
      eyebrow: 'STEALTH ACTION',
      title: 'DISGUISE RUN',
      message: `Blend in. Stay unnoticed. Reach the exit.${this.progress.highScore ? `  Best score: ${this.progress.highScore}` : ''}`,
      buttons: [
        { label: 'PLAY', action: 'play', primary: true },
        ...(this.progress.unlockedLevel > 1
          ? [{ label: 'CONTINUE', action: 'continue' }]
          : []),
      ],
    });
    this.updateHud();
  }

  startGame(level = 1) {
    this.progress.currentLevel = level;
    this.saveProgress();
    this.scene.init(level);
    this.screen = 'playing';
    this.paused = false;
    this.needsRender = true;
    this.hideOverlay();
    this.updateHud();
  }

  pause() {
    this.screen = 'paused';
    this.paused = true;
    this.needsRender = true;
    this.setOverlay({
      eyebrow: `LEVEL ${this.scene.level}`,
      title: 'PAUSED',
      message: 'Your progress is saved. Resume when ready.',
      buttons: [
        { label: 'RESUME', action: 'resume', primary: true },
        { label: 'RESTART', action: 'restart' },
        { label: 'MAIN MENU', action: 'menu' },
      ],
    });
    this.updateHud();
  }

  resume() {
    this.screen = 'playing';
    this.paused = false;
    this.needsRender = true;
    this.hideOverlay();
    this.updateHud();
  }

  restart() {
    this.startGame(this.scene.level);
  }

  showGameOver() {
    this.screen = 'gameover';
    this.paused = true;
    this.needsRender = true;
    this.setOverlay({
      eyebrow: `LEVEL ${this.scene.level} - GAME OVER`,
      title: 'CAUGHT',
      message: this.scene.failReason || 'Security detected you.',
      buttons: [
        { label: 'RESTART', action: 'restart', primary: true },
        { label: 'MAIN MENU', action: 'menu' },
      ],
    });
    this.updateHud();
  }

  showLevelComplete() {
    this.screen = 'complete';
    this.paused = true;
    this.needsRender = true;
    this.progress.highScore = Math.max(this.progress.highScore, this.scene.finalScore);
    if (this.scene.level === 1) {
      this.progress.unlockedLevel = 2;
      this.progress.currentLevel = 2;
    }
    this.saveProgress();
    this.setOverlay({
      eyebrow: `LEVEL ${this.scene.level} COMPLETE`,
      title: 'MISSION COMPLETE',
      message: `Final score: ${this.scene.finalScore}  |  Time: ${this.scene.elapsedTime.toFixed(1)}s`,
      buttons: [
        ...(this.scene.level === 1
          ? [{ label: 'NEXT LEVEL', action: 'next', primary: true }]
          : [{ label: 'PLAY AGAIN', action: 'restart', primary: true }]),
        { label: 'RESTART', action: 'restart' },
        { label: 'MAIN MENU', action: 'menu' },
      ],
    });
    this.updateHud();
  }

  performAction(action) {
    if (action === 'play') this.startGame(1);
    else if (action === 'continue') this.startGame(this.progress.currentLevel);
    else if (action === 'resume') this.resume();
    else if (action === 'restart') this.restart();
    else if (action === 'next') this.startGame(2);
    else if (action === 'menu') this.showMenu();
  }

  update(dt) {
    if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
      this.togglePause();
    }

    if (this.screen === 'playing') {
      this.scene.update(dt, this.input);
      this.needsRender = true;
      if (this.scene.failed) this.showGameOver();
      else if (this.scene.completed) this.showLevelComplete();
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
    if (!this.needsRender) return;
    this.renderer.clear();
    this.scene.render(this.renderer);
    this.needsRender = false;
  }

  updateHud() {
    if (this.hud.fps) {
      this.hud.fps.textContent = `FPS: ${this.fps}`;
    }
    if (this.hud.status) {
      this.hud.status.textContent = this.screen === 'playing' ? 'RUNNING' : this.screen.toUpperCase();
    }
  }
}
