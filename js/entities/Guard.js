import { Entity } from './Entity.js';
import { hasLineOfSight } from '../utils/helpers.js';

export const GUARD_TYPES = {
  security: {
    id: 'security',
    label: 'SECURITY',
    uniform: '#1e293b',
    trim: '#0f172a',
    hatColor: '#0f172a',
    hat: 'cap',
    acceptedDisguises: ['guard'],
    visionRange: 130,
    visionAngle: Math.PI / 3,
    speed: 62,
  },
  supervisor: {
    id: 'supervisor',
    label: 'SUPERVISOR',
    uniform: '#9a3412',
    trim: '#7c2d12',
    hatColor: '#f8fafc',
    hat: 'hardhat',
    acceptedDisguises: ['maintenance', 'guard'],
    visionRange: 120,
    visionAngle: Math.PI / 3,
    speed: 68,
  },
  office_sec: {
    id: 'office_sec',
    label: 'OFFICE SEC',
    uniform: '#334155',
    trim: '#1e293b',
    hatColor: '#475569',
    hat: 'earpiece',
    acceptedDisguises: ['office', 'guard'],
    visionRange: 125,
    visionAngle: (Math.PI * 70) / 180,
    speed: 72,
  },
};

export class Guard extends Entity {
  constructor({ type = 'security', waypoints, patrolMode = 'pingpong' }) {
    const start = waypoints[0];
    const typeConfig = GUARD_TYPES[type] || GUARD_TYPES.security;
    super({ x: start.x, y: start.y, width: 26, height: 26 });

    this.type = typeConfig.id;
    this.typeConfig = typeConfig;
    this.waypoints = waypoints;
    this.patrolMode = patrolMode; // 'pingpong' | 'loop'
    this.patrolDir = 1;
    this.waypointIndex = waypoints.length > 1 ? 1 : 0;
    this.speed = typeConfig.speed;
    this.visionRange = typeConfig.visionRange;
    this.visionAngle = typeConfig.visionAngle;
    this.facingAngle = 0;
    this.animTime = 0;

    // Waypoint pause & scan timer
    this.scanTimer = 0;
    this.scanBaseAngle = 0;

    // Investigation target (coordinated security alert)
    this.investigateTarget = null;
    this.investigateTimer = 0;

    // Recognition state: 'clear' | 'suspicious' | 'alert'
    this.alertState = 'clear';
    this.suspicion = 0; // 0..1
  }

  investigate(x, y) {
    if (this.alertState === 'alert') return;
    this.investigateTarget = { x, y };
    this.investigateTimer = 3.5;
  }

  recognizesDisguise(disguiseId) {
    return this.typeConfig.acceptedDisguises.includes(disguiseId);
  }

  update(dt, player, occluders = []) {
    // Pause patrol slightly when actively suspicious/alerting
    const moveScale = this.alertState === 'alert' ? 0 : this.alertState === 'suspicious' ? 0.35 : 1;

    if (this.investigateTarget && this.alertState !== 'alert') {
      this.investigateTimer -= dt;
      const idx = this.investigateTarget.x - this.x;
      const idy = this.investigateTarget.y - this.y;
      const idist = Math.hypot(idx, idy);
      if (idist > 14 && moveScale > 0) {
        const a = Math.atan2(idy, idx);
        this.x += Math.cos(a) * this.speed * 0.9 * dt;
        this.y += Math.sin(a) * this.speed * 0.9 * dt;
        this.facingAngle = a;
      } else {
        this.facingAngle += Math.sin(this.animTime * 0.8) * dt * 1.8;
      }
      if (this.investigateTimer <= 0) {
        this.investigateTarget = null;
      }
    } else if (this.scanTimer > 0 && this.alertState === 'clear') {
      this.scanTimer -= dt;
      this.facingAngle = this.scanBaseAngle + Math.sin(this.scanTimer * 3.5) * 0.55;
    } else {
      const target = this.waypoints[this.waypointIndex];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 4) {
        if (this.patrolMode === 'pingpong' && this.waypoints.length > 1) {
          if (this.waypointIndex === this.waypoints.length - 1) this.patrolDir = -1;
          else if (this.waypointIndex === 0) this.patrolDir = 1;
          this.waypointIndex += this.patrolDir;
        } else {
          this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
        }
        this.scanTimer = 0.9;
        this.scanBaseAngle = this.facingAngle;
      } else if (moveScale > 0) {
        const moveAngle = Math.atan2(dy, dx);
        this.x += Math.cos(moveAngle) * this.speed * moveScale * dt;
        this.y += Math.sin(moveAngle) * this.speed * moveScale * dt;
        this.facingAngle = moveAngle;
      }
    }

    this.animTime += dt * (moveScale > 0 ? 7 : 2);

    // Detection cone + line-of-sight occlusion check
    const playerCenter = player.getCenter();
    const pdx = playerCenter.x - this.x;
    const pdy = playerCenter.y - this.y;
    const pDist = Math.hypot(pdx, pdy);

    let seesPlayer = false;
    if (pDist <= this.visionRange) {
      const angleToPlayer = Math.atan2(pdy, pdx);
      let diff = (angleToPlayer - this.facingAngle + Math.PI) % (Math.PI * 2) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      if (
        Math.abs(diff) <= this.visionAngle / 2 &&
        hasLineOfSight(this.x, this.y, playerCenter.x, playerCenter.y, occluders)
      ) {
        seesPlayer = true;
      }
    }

    this.seesPlayer = seesPlayer;
    const validDisguise = this.recognizesDisguise(player.currentDisguise.id);

    if (seesPlayer && !validDisguise) {
      // Closer players get recognized faster
      const distanceBoost = 1 + (1 - pDist / this.visionRange) * 0.8;
      this.suspicion = Math.min(1, this.suspicion + dt * 0.95 * distanceBoost);
      this.alertState = this.suspicion >= 0.98 ? 'alert' : 'suspicious';

      // Track the player while suspicious/alert
      this.facingAngle = Math.atan2(pdy, pdx);
    } else {
      this.suspicion = Math.max(0, this.suspicion - dt * 0.75);
      this.alertState = this.suspicion > 0.12 ? 'suspicious' : 'clear';
    }
  }

  render(renderer) {
    const { ctx } = renderer;
    const cfg = this.typeConfig;

    ctx.save();

    // Vision cone
    const coneColor =
      this.alertState === 'alert'
        ? 'rgba(239, 68, 68, 0.34)'
        : this.alertState === 'suspicious'
          ? 'rgba(245, 158, 11, 0.26)'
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

    // Subtle cone outline when suspicious/alert
    if (this.alertState !== 'clear') {
      ctx.strokeStyle = this.alertState === 'alert' ? '#ef4444' : '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(this.x + 2, this.y + 5, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Guard body
    const stride = this.alertState === 'alert' ? 0 : Math.sin(this.animTime) * 3.5;
    ctx.save();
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

    // Shoulders
    ctx.fillStyle = cfg.uniform;
    ctx.beginPath();
    ctx.roundRect(-12, -9, 24, 17, 7);
    ctx.fill();
    ctx.stroke();

    // Type-specific uniform detail
    if (cfg.id === 'security') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(4, -5, 4, 4);
    } else if (cfg.id === 'supervisor') {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-10, 0, 20, 2.5);
    } else if (cfg.id === 'office_sec') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-3.5, -9, 7, 4.5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-1, -7.5, 2, 7);
    }

    // Head
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(0, -2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Headgear per guard type
    if (cfg.hat === 'cap') {
      ctx.fillStyle = cfg.hatColor;
      ctx.beginPath();
      ctx.arc(0, -2, 7.5, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-6, -10.5, 12, 3.5);
    } else if (cfg.hat === 'hardhat') {
      ctx.fillStyle = cfg.hatColor;
      ctx.beginPath();
      ctx.arc(0, -3, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Hair + earpiece dot
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, -3, 7, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(7.5, -2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Small type label below guard
    ctx.font = '700 8px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.fillText(cfg.label, this.x, this.y + 15);

    // Suspicion bar + arc gauge & floating ?, ! above guard
    if (this.suspicion > 0.05) {
      ctx.save();
      const barColor = this.alertState === 'alert' ? '#ef4444' : this.suspicion > 0.55 ? '#f97316' : '#facc15';

      // Radial arc around guard
      ctx.strokeStyle = barColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(
        this.x,
        this.y,
        19,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * this.suspicion
      );
      ctx.stroke();

      // Horizontal suspicion bar above guard
      const bw = 36;
      const bh = 5;
      const bx = this.x - bw / 2;
      const by = this.y - 28;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = barColor;
      ctx.fillRect(bx, by, bw * this.suspicion, bh);

      const icon = this.alertState === 'alert' ? '!' : '?';
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = barColor;
      ctx.strokeStyle = '#0b0f19';
      ctx.lineWidth = 3;
      ctx.strokeText(icon, this.x, by - 2);
      ctx.fillText(icon, this.x, by - 2);
      ctx.restore();
    }

    ctx.restore();
  }
}
