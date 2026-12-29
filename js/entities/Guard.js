import { Entity } from './Entity.js';

export class Guard extends Entity {
  constructor({ waypoints, speed = 68, visionRange = 125, visionAngle = Math.PI / 3 }) {
    const start = waypoints[0];
    super({ x: start.x, y: start.y, width: 26, height: 26 });

    this.waypoints = waypoints;
    this.waypointIndex = 1 % waypoints.length;
    this.speed = speed;
    this.visionRange = visionRange;
    this.visionAngle = visionAngle;
    this.facingAngle = 0;
    this.animTime = 0;

    // Recognition state: 'clear' | 'suspicious' | 'alert'
    this.alertState = 'clear';
    this.suspicion = 0; // 0..1
  }

  update(dt, player, currentRoom) {
    // Move along patrol loop
    const target = this.waypoints[this.waypointIndex];
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 4) {
      this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
    } else {
      const moveAngle = Math.atan2(dy, dx);
      this.x += Math.cos(moveAngle) * this.speed * dt;
      this.y += Math.sin(moveAngle) * this.speed * dt;
      this.facingAngle = moveAngle;
    }

    this.animTime += dt * 7;

    // Check vision cone & disguise recognition rules
    const playerCenter = player.getCenter();
    const pdx = playerCenter.x - this.x;
    const pdy = playerCenter.y - this.y;
    const pDist = Math.hypot(pdx, pdy);

    let seesPlayer = false;
    if (pDist <= this.visionRange) {
      const angleToPlayer = Math.atan2(pdy, pdx);
      let diff = (angleToPlayer - this.facingAngle + Math.PI) % (Math.PI * 2) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) <= this.visionAngle / 2) {
        seesPlayer = true;
      }
    }

    const allowed =
      !currentRoom ||
      !currentRoom.allowedDisguises ||
      currentRoom.allowedDisguises.includes(player.currentDisguise.id);

    if (seesPlayer && !allowed) {
      this.suspicion = Math.min(1, this.suspicion + dt * 1.4);
      this.alertState = this.suspicion >= 0.9 ? 'alert' : 'suspicious';
    } else {
      this.suspicion = Math.max(0, this.suspicion - dt * 0.9);
      this.alertState = this.suspicion > 0.15 ? 'suspicious' : 'clear';
    }
  }

  render(renderer) {
    const { ctx } = renderer;

    ctx.save();

    // Vision cone
    const coneColor =
      this.alertState === 'alert'
        ? 'rgba(239, 68, 68, 0.30)'
        : this.alertState === 'suspicious'
          ? 'rgba(245, 158, 11, 0.25)'
          : 'rgba(250, 204, 21, 0.14)';

    ctx.fillStyle = coneColor;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.arc(
      this.x,
      this.y,
      this.visionRange,
      this.facingAngle - this.visionAngle / 2,
      this.facingAngle + this.visionAngle / 2
    );
    ctx.closePath();
    ctx.fill();

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(this.x + 2, this.y + 5, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Guard body
    const stride = Math.sin(this.animTime) * 3.5;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.facingAngle + Math.PI / 2);

    ctx.strokeStyle = '#0b0f19';
    ctx.lineWidth = 2;

    // Feet
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(-5, 3 + stride, 4, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(5, 3 - stride, 4, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shoulders (dark security uniform)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-12, -9, 24, 17, 7);
    ctx.fill();
    ctx.stroke();

    // Head + security cap
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(0, -2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -2, 7.5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-6, -10.5, 12, 3.5);

    ctx.restore();

    // Floating alert icon (?, !)
    if (this.alertState !== 'clear') {
      ctx.save();
      const icon = this.alertState === 'alert' ? '!' : '?';
      ctx.font = '800 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = this.alertState === 'alert' ? '#ef4444' : '#facc15';
      ctx.strokeStyle = '#0b0f19';
      ctx.lineWidth = 3;
      ctx.strokeText(icon, this.x, this.y - 16);
      ctx.fillText(icon, this.x, this.y - 16);
      ctx.restore();
    }
  }
}
