import { Entity } from './Entity.js';
import { clamp } from '../utils/helpers.js';

export class Player extends Entity {
  constructor({ x, y, config }) {
    super({
      x,
      y,
      width: config.player.width,
      height: config.player.height,
    });
    this.speed = config.player.speed;
    this.colors = config.player.colors;
    this.bounds = config.canvas;
    this.disguised = false;
  }

  update(dt, input) {
    if (input.wasPressed('KeyE')) {
      this.disguised = !this.disguised;
    }

    const move = input.getMovementVector();
    this.vx = move.x * this.speed;
    this.vy = move.y * this.speed;

    this.x = clamp(this.x + this.vx * dt, 0, this.bounds.width - this.width);
    this.y = clamp(this.y + this.vy * dt, 0, this.bounds.height - this.height);
  }

  render(renderer) {
    const { ctx } = renderer;
    ctx.save();

    ctx.fillStyle = this.disguised ? this.colors.disguised : this.colors.default;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, 8);
    ctx.fill();

    ctx.strokeStyle = this.disguised ? '#e6fffa' : '#d6e4ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#0f121a';
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      this.disguised ? 'D' : 'P',
      this.x + this.width / 2,
      this.y + this.height / 2 + 1
    );

    ctx.restore();
  }
}
