import { Player } from '../entities/Player.js';
import { Guard } from '../entities/Guard.js';
import { FacilityMap } from '../world/FacilityMap.js';

export class GameScene {
  constructor(config) {
    this.config = config;
    this.map = null;
    this.player = null;
    this.guards = [];
    this.activePrompt = null;
    this.toastText = '';
    this.toastTimer = 0;

    // Detection & failure state
    this.suspicion = 0; // 0..1 global exposure meter
    this.failed = false;
    this.failReason = '';
    this.graceTimer = 1.0; // Brief spawn grace period
  }

  init() {
    this.map = new FacilityMap(this.config.canvas.width, this.config.canvas.height);

    // Spawn player in the public lobby
    this.player = new Player({
      x: 138,
      y: 420,
      config: this.config,
    });

    // Spawn specialized guard types matching the facility's patrol zones
    const zoneTypes = {
      'PATROL A': 'office_sec',
      'PATROL B': 'security',
      'PATROL C': 'supervisor',
    };

    this.guards = this.map.patrolZones.map(
      (zone) =>
        new Guard({
          type: zoneTypes[zone.label] || 'security',
          waypoints: zone.points,
        })
    );

    this.suspicion = 0;
    this.failed = false;
    this.failReason = '';
    this.graceTimer = 1.0;
    this.toastText = '';
    this.toastTimer = 0;
  }

  update(dt, input) {
    // Allow quick restart when caught
    if (this.failed) {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasPressed('Space')) {
        this.init();
      }
      return;
    }

    if (this.graceTimer > 0) {
      this.graceTimer = Math.max(0, this.graceTimer - dt);
    }

    const prevDisguise = this.player.disguiseKey;
    this.map.update(dt, this.player);
    const solids = this.map.getSolidRects();
    this.player.update(dt, input, solids);

    if (this.player.disguiseKey !== prevDisguise) {
      this.showToast(`DISGUISE: ${this.player.currentDisguise.name}`);
    }

    // Walls + closed doors block guard line of sight (props like desks do not fully hide)
    const visionOccluders = [
      ...this.map.walls,
      ...this.map.doors.filter((d) => d.openAmount < 0.7),
    ];

    const center = this.player.getCenter();
    const currentRoom = this.map.getRoomAt(center.x, center.y);

    let maxGuardSuspicion = 0;
    let alertingGuard = null;

    for (const guard of this.guards) {
      if (this.graceTimer <= 0) {
        guard.update(dt, this.player, visionOccluders);
      }
      if (guard.suspicion > maxGuardSuspicion) {
        maxGuardSuspicion = guard.suspicion;
      }
      if (guard.alertState === 'alert') {
        alertingGuard = guard;
      }
    }

    // Restricted area exposure check (slowly builds suspicion if unauthorized inside a restricted room)
    const inRestrictedWrongDisguise =
      currentRoom &&
      currentRoom.restricted &&
      currentRoom.allowedDisguises &&
      !currentRoom.allowedDisguises.includes(this.player.currentDisguise.id);

    if (this.graceTimer <= 0 && inRestrictedWrongDisguise) {
      this.suspicion = Math.min(1, this.suspicion + dt * 0.22);
    } else {
      this.suspicion = Math.max(0, this.suspicion - dt * 0.35);
    }

    // Effective exposure is the higher of guard suspicion or restricted-area exposure
    const effectiveSuspicion = Math.max(this.suspicion, maxGuardSuspicion);

    if (alertingGuard) {
      this.failed = true;
      this.failReason = `Spotted by ${alertingGuard.typeConfig.label} wearing ${this.player.currentDisguise.name}`;
      return;
    }

    if (effectiveSuspicion >= 1) {
      this.failed = true;
      this.failReason = currentRoom
        ? `Unauthorized entry detected in ${currentRoom.name}`
        : 'Security breach detected';
      return;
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

    for (const guard of this.guards) {
      guard.render(renderer);
    }

    this.player.render(renderer);

    const maxGuardSuspicion = this.guards.reduce((m, g) => Math.max(m, g.suspicion), 0);
    const effectiveSuspicion = Math.max(this.suspicion, maxGuardSuspicion);

    this.drawPrompt(renderer.ctx);
    this.drawToast(renderer.ctx, renderer.width);
    this.drawDisguiseHud(renderer.ctx, renderer.height);
    this.drawSuspicionBar(renderer.ctx, renderer.width, effectiveSuspicion);

    if (this.failed) {
      this.drawFailureOverlay(renderer.ctx, renderer.width, renderer.height);
    }
  }

  drawSuspicionBar(ctx, canvasWidth, value) {
    const barW = 160;
    const barH = 12;
    const x = canvasWidth - barW - 22;
    const y = 24;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = value > 0.65 ? '#ef4444' : value > 0.25 ? '#f59e0b' : 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 6, barW + 12, barH + 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 8px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`SUSPICION  ${Math.round(value * 100)}%`, x, y - 2);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y + 10, barW, 6);

    const fillColor = value > 0.65 ? '#ef4444' : value > 0.25 ? '#f59e0b' : '#22c55e';
    ctx.fillStyle = fillColor;
    ctx.fillRect(x, y + 10, barW * value, 6);
    ctx.restore();
  }

  drawFailureOverlay(ctx, width, height) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 12, 18, 0.78)';
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#ef4444';
    ctx.font = '800 48px system-ui, sans-serif';
    ctx.fillText('CAUGHT!', width / 2, height / 2 - 28);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(this.failReason, width / 2, height / 2 + 12);

    ctx.fillStyle = '#facc15';
    ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('Press R, Enter, or Space to retry', width / 2, height / 2 + 48);
    ctx.restore();
  }

  drawDisguiseHud(ctx, canvasHeight) {
    const keys = ['1', '2', '3'];
    const slotW = 86;
    const slotH = 38;
    const gap = 8;
    const startX = 22;
    const startY = canvasHeight - slotH - 18;

    const center = this.player.getCenter();
    const room = this.map.getRoomAt(center.x, center.y);
    const isAllowed =
      !room || !room.allowedDisguises || room.allowedDisguises.includes(this.player.currentDisguise.id);

    ctx.save();
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const d = this.player.disguises[key];
      const active = this.player.disguiseKey === key;
      const x = startX + i * (slotW + gap);

      ctx.fillStyle = active ? 'rgba(15, 23, 42, 0.96)' : 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = active ? d.accent : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = active ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.roundRect(x, startY, slotW, slotH, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = d.suit;
      ctx.beginPath();
      ctx.arc(x + 15, startY + slotH / 2, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = active ? '#f8fafc' : '#94a3b8';
      ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`[${key}] ${d.short}`, x + 28, startY + slotH / 2 - 4);

      ctx.fillStyle = active ? d.accent : '#64748b';
      ctx.font = '600 8px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(active ? 'ACTIVE' : 'SWITCH', x + 28, startY + slotH / 2 + 8);
    }

    const badgeX = startX + keys.length * (slotW + gap) + 6;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = isAllowed ? '#22c55e' : '#ef4444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(badgeX, startY + 6, 126, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isAllowed ? '#4ade80' : '#f87171';
    ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isAllowed ? 'ACCESS: ALLOWED' : 'ACCESS: RESTRICTED', badgeX + 63, startY + 19);

    ctx.restore();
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
