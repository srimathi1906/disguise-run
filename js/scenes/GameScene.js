import { Player } from '../entities/Player.js';
import { FacilityMap } from '../world/FacilityMap.js';

export class GameScene {
  constructor(config) {
    this.config = config;
    this.map = null;
    this.player = null;
    this.activePrompt = null;
    this.toastText = '';
    this.toastTimer = 0;
  }

  init() {
    this.map = new FacilityMap(this.config.canvas.width, this.config.canvas.height);

    // Spawn player in the public lobby
    this.player = new Player({
      x: 138,
      y: 420,
      config: this.config,
    });
  }

  update(dt, input) {
    const prevDisguise = this.player.disguiseKey;
    this.map.update(dt, this.player);
    this.player.update(dt, input, this.map.getSolidRects());

    if (this.player.disguiseKey !== prevDisguise) {
      this.showToast(`DISGUISE: ${this.player.currentDisguise.name}`);
    }

    this.activePrompt = this.map.getInteractiveNear(this.player);
    if (this.activePrompt && input.wasPressed('Space')) {
      this.showToast(this.activePrompt.message);
    }

    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
    }
  }

  showToast(text) {
    this.toastText = text;
    this.toastTimer = 2.4;
  }

  render(renderer) {
    this.map.render(renderer);
    this.player.render(renderer);
    this.drawPrompt(renderer.ctx);
    this.drawToast(renderer.ctx, renderer.width);
  }

  drawPrompt(ctx) {
    if (!this.activePrompt) return;
    const x = this.player.x + this.player.width / 2;
    const y = this.player.y - 18;
    const text = `[SPACE] ${this.activePrompt.label}`;

    ctx.save();
    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    const padX = 8;
    const w = ctx.measureText(text).width + padX * 2;
    const h = 20;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  drawToast(ctx, canvasWidth) {
    if (this.toastTimer <= 0 || !this.toastText) return;
    const alpha = Math.min(1, this.toastTimer * 1.5);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    const w = ctx.measureText(this.toastText).width + 24;
    const x = (canvasWidth - w) / 2;
    const y = 26;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 28, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.toastText, canvasWidth / 2, y + 14.5);
    ctx.restore();
  }
}
