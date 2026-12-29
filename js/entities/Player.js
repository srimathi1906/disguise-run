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
    this.facingAngle = -Math.PI / 2;
  }

  update(dt, input, solids = []) {
    if (input.wasPressed('KeyE')) {
      this.disguised = !this.disguised;
    }

    const move = input.getMovementVector();
    this.vx = move.x * this.speed;
    this.vy = move.y * this.speed;

    if (move.x !== 0 || move.y !== 0) {
      this.facingAngle = Math.atan2(move.y, move.x);
    }

    // Move & resolve X axis collisions
    this.x = clamp(this.x + this.vx * dt, 0, this.bounds.width - this.width);
    for (const s of solids) {
      if (this.intersects(s)) {
        if (this.vx > 0) this.x = s.x - this.width;
        else if (this.vx < 0) this.x = s.x + s.w;
      }
    }

    // Move & resolve Y axis collisions
    this.y = clamp(this.y + this.vy * dt, 0, this.bounds.height - this.height);
    for (const s of solids) {
      if (this.intersects(s)) {
        if (this.vy > 0) this.y = s.y - this.height;
        else if (this.vy < 0) this.y = s.y + s.h;
      }
    }
  }

  intersects(rect) {
    return (
      this.x < rect.x + rect.w &&
      this.x + this.width > rect.x &&
      this.y < rect.y + rect.h &&
      this.y + this.height > rect.y
    );
  }

  render(renderer) {
    const { ctx } = renderer;
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;

    ctx.save();

    // Soft ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 5, this.width * 0.45, this.height * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotate character toward facing direction
    ctx.translate(cx, cy);
    ctx.rotate(this.facingAngle + Math.PI / 2);

    // Shoulders / torso
    ctx.fillStyle = this.disguised ? this.colors.disguised : this.colors.default;
    ctx.strokeStyle = '#0b0f19';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-14, -10, 28, 20, 9);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -1, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Disguise cap vs stealth visor
    if (this.disguised) {
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(0, -2, 8.5, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(-7, -10, 14, 4);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-6, -8, 12, 4);
    }

    ctx.restore();
  }
}
