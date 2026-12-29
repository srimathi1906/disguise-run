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
    this.walkSpeed = config.player.walkSpeed;
    this.runSpeed = config.player.runSpeed;
    this.acceleration = config.player.acceleration;
    this.friction = config.player.friction;
    this.disguises = config.player.disguises;
    this.bounds = config.canvas;

    this.disguiseKey = '1';
    this.facingAngle = -Math.PI / 2;
    this.targetAngle = -Math.PI / 2;

    this.state = 'idle'; // 'idle' | 'walk' | 'run'
    this.animTime = 0;
    this.speed = 0;
  }

  get currentDisguise() {
    return this.disguises[this.disguiseKey];
  }

  get disguised() {
    return this.currentDisguise.restrictedAccess;
  }

  setDisguise(key) {
    if (this.disguises[key] && this.disguiseKey !== key) {
      this.disguiseKey = key;
      return this.currentDisguise;
    }
    return null;
  }

  update(dt, input, solids = []) {
    // Disguise switching with keys 1, 2, 3
    if (input.wasPressed('Digit1')) this.setDisguise('1');
    if (input.wasPressed('Digit2')) this.setDisguise('2');
    if (input.wasPressed('Digit3')) this.setDisguise('3');

    const move = input.getMovementVector();
    const isMoving = move.x !== 0 || move.y !== 0;
    const isRunning = isMoving && (input.isDown('ShiftLeft') || input.isDown('ShiftRight'));
    const maxSpeed = isRunning ? this.runSpeed : this.walkSpeed;

    if (isMoving) {
      const targetVx = move.x * maxSpeed;
      const targetVy = move.y * maxSpeed;
      this.vx = this.approach(this.vx, targetVx, this.acceleration * dt);
      this.vy = this.approach(this.vy, targetVy, this.acceleration * dt);
      this.targetAngle = Math.atan2(move.y, move.x);
    } else {
      this.vx = this.approach(this.vx, 0, this.friction * dt);
      this.vy = this.approach(this.vy, 0, this.friction * dt);
    }

    // Smooth angle interpolation
    const angleDiff = this.shortestAngleDiff(this.facingAngle, this.targetAngle);
    this.facingAngle += angleDiff * Math.min(1, dt * 14);

    // Axis-separated movement & collision resolution (X)
    this.x = clamp(this.x + this.vx * dt, 0, this.bounds.width - this.width);
    for (const s of solids) {
      if (this.intersects(s)) {
        if (this.vx > 0) this.x = s.x - this.width;
        else if (this.vx < 0) this.x = s.x + s.w;
        this.vx = 0;
      }
    }

    // Axis-separated movement & collision resolution (Y)
    this.y = clamp(this.y + this.vy * dt, 0, this.bounds.height - this.height);
    for (const s of solids) {
      if (this.intersects(s)) {
        if (this.vy > 0) this.y = s.y - this.height;
        else if (this.vy < 0) this.y = s.y + s.h;
        this.vy = 0;
      }
    }

    // Animation state machine
    this.speed = Math.hypot(this.vx, this.vy);
    if (this.speed < 12) {
      this.state = 'idle';
      this.animTime += dt * 3.2;
    } else if (this.speed > this.walkSpeed + 25) {
      this.state = 'run';
      this.animTime += dt * 15;
    } else {
      this.state = 'walk';
      this.animTime += dt * 9.5;
    }
  }

  approach(current, target, delta) {
    if (current < target) return Math.min(current + delta, target);
    if (current > target) return Math.max(current - delta, target);
    return target;
  }

  shortestAngleDiff(from, to) {
    let diff = (to - from + Math.PI) % (Math.PI * 2) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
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
    const d = this.currentDisguise;

    // Animation offsets
    const stride = this.state === 'idle' ? 0 : Math.sin(this.animTime) * (this.state === 'run' ? 6 : 4);
    const armSwing = this.state === 'idle' ? Math.sin(this.animTime) * 0.6 : -stride * 0.85;
    const breathe = this.state === 'idle' ? Math.sin(this.animTime) * 0.04 : 0;
    const lean = this.state === 'run' ? 2.5 : this.state === 'walk' ? 1 : 0;

    ctx.save();

    // Soft ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 5, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Transform to player center and facing direction
    ctx.translate(cx, cy);
    ctx.rotate(this.facingAngle + Math.PI / 2);
    ctx.translate(0, -lean);
    ctx.scale(1 + breathe, 1 - breathe * 0.5);

    ctx.strokeStyle = '#0b0f19';
    ctx.lineWidth = 2.2;

    // Animated feet (left / right stride)
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(-6, 3 + stride, 4.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(6, 3 - stride, 4.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Animated hands / sleeves
    ctx.fillStyle = d.trim;
    ctx.beginPath();
    ctx.arc(-13, -1 + armSwing, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(13, -1 - armSwing, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Torso / shoulders
    ctx.fillStyle = d.suit;
    ctx.beginPath();
    ctx.roundRect(-12, -9, 24, 18, 8);
    ctx.fill();
    ctx.stroke();

    // Uniform badge stripe for guard / tech
    if (d.id === 'guard') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(4, -5, 4, 4);
    } else if (d.id === 'tech') {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-10, 1, 20, 3);
    }

    // Head
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -2, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Headgear per disguise
    if (d.hat === 'visor') {
      ctx.fillStyle = d.hatColor;
      ctx.fillRect(-6, -8.5, 12, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-4, -7.5, 8, 2);
    } else if (d.hat === 'cap') {
      ctx.fillStyle = d.hatColor;
      ctx.beginPath();
      ctx.arc(0, -2, 8.2, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-7, -11, 14, 4);
      ctx.strokeRect(-7, -11, 14, 4);
    } else if (d.hat === 'hardhat') {
      ctx.fillStyle = d.hatColor;
      ctx.beginPath();
      ctx.arc(0, -3, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-2, -10, 4, 10);
    }

    ctx.restore();
  }
}
