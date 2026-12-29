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

    this.disguiseKey = '3'; // Start as Office Employee in the Lobby
    this.facingAngle = -Math.PI / 2;
    this.targetAngle = -Math.PI / 2;

    this.state = 'idle'; // 'idle' | 'walk' | 'run'
    this.animTime = 0;
    this.speed = 0;

    // Smooth disguise switching animation timer (1 -> 0)
    this.switchAnim = 0;
    this.switchColor = this.currentDisguise.accent;
  }

  get currentDisguise() {
    return this.disguises[this.disguiseKey];
  }

  get disguised() {
    return this.currentDisguise.restrictedAccess;
  }

  getCenter() {
    return {
      x: this.x + this.width / 2,
      y: this.y + this.height / 2,
    };
  }

  setDisguise(key) {
    if (this.disguises[key] && this.disguiseKey !== key) {
      this.disguiseKey = key;
      this.switchAnim = 1;
      this.switchColor = this.currentDisguise.accent;
      return this.currentDisguise;
    }
    return null;
  }

  update(dt, input, solids = []) {
    // Immediate, reliable disguise switching with keys 1, 2, 3
    if (input.wasPressed('Digit1')) this.setDisguise('1');
    if (input.wasPressed('Digit2')) this.setDisguise('2');
    if (input.wasPressed('Digit3')) this.setDisguise('3');

    if (this.switchAnim > 0) {
      this.switchAnim = Math.max(0, this.switchAnim - dt * 2.8);
    }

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

    // Switch animation pop + expanding ring
    const popScale = this.switchAnim > 0 ? 1 + Math.sin(this.switchAnim * Math.PI) * 0.24 : 1;
    const spinOffset = this.switchAnim > 0 ? this.switchAnim * Math.PI * 0.45 : 0;

    ctx.save();

    // Expanding feedback ring on disguise switch
    if (this.switchAnim > 0) {
      const progress = 1 - this.switchAnim;
      ctx.save();
      ctx.strokeStyle = this.switchColor;
      ctx.globalAlpha = this.switchAnim * 0.9;
      ctx.lineWidth = 3 * this.switchAnim + 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 14 + progress * 34, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = this.switchColor;
      ctx.globalAlpha = this.switchAnim * 0.22;
      ctx.beginPath();
      ctx.arc(cx, cy, 14 + progress * 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Soft ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 5, 13 * popScale, 10 * popScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Transform to player center and facing direction
    ctx.translate(cx, cy);
    ctx.rotate(this.facingAngle + Math.PI / 2 + spinOffset);
    ctx.translate(0, -lean);
    ctx.scale((1 + breathe) * popScale, (1 - breathe * 0.5) * popScale);

    ctx.strokeStyle = '#0b0f19';
    ctx.lineWidth = 2.2;

    // Animated feet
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

    // Outfit details per disguise
    if (d.id === 'guard') {
      // Gold badge & belt
      ctx.fillStyle = '#facc15';
      ctx.fillRect(4, -5, 4.5, 4.5);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-10, 4, 20, 2.5);
    } else if (d.id === 'maintenance') {
      // High-vis reflective stripes
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-10, 0, 20, 3);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-10, -3, 20, 1.5);
    } else if (d.id === 'office') {
      // Collar & tie
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-4, -9, 8, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-1.5, -8, 3, 9);
    }

    // Head
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -2, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Headgear per disguise
    if (d.hat === 'cap') {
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
    } else {
      // Office hair
      ctx.fillStyle = d.hatColor;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0.15 * Math.PI, 0.85 * Math.PI, false);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -3, 7.6, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
    }

    ctx.restore();
  }
}
