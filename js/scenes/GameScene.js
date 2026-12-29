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
  }

  update(dt, input) {
    const prevDisguise = this.player.disguiseKey;
    this.map.update(dt, this.player);
    this.player.update(dt, input, this.map.getSolidRects());

    if (this.player.disguiseKey !== prevDisguise) {
      this.showToast(`DISGUISE: ${this.player.currentDisguise.name}`);
    }

    const center = this.player.getCenter();
    const currentRoom = this.map.getRoomAt(center.x, center.y);

    for (const guard of this.guards) {
      guard.update(dt, this.player, currentRoom);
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
    const isAlert = this.guards.some((g) => g.alertState === 'alert');
    this.drawPrompt(renderer.ctx);
    this.drawToast(renderer.ctx, renderer.width);
    this.drawDisguiseHud(renderer.ctx, renderer.height);

    if (isAlert) {
      this.drawAlertBanner(renderer.ctx, renderer.width);
    }
  }

  drawAlertBanner(ctx, canvasWidth) {
    ctx.save();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.92)';
    ctx.beginPath();
    ctx.roundRect(canvasWidth / 2 - 120, 62, 240, 26, 6);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SPOTTED! SWITCH DISGUISE', canvasWidth / 2, 75.5);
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

      // Color swatch dot
      ctx.fillStyle = d.suit;
      ctx.beginPath();
      ctx.arc(x + 15, startY + slotH / 2, 7, 0, Math.PI * 2);
      ctx.fill();

      // Key & label
      ctx.fillStyle = active ? '#f8fafc' : '#94a3b8';
      ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`[${key}] ${d.short}`, x + 28, startY + slotH / 2 - 4);

      ctx.fillStyle = active ? d.accent : '#64748b';
      ctx.font = '600 8px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(active ? 'ACTIVE' : 'SWITCH', x + 28, startY + slotH / 2 + 8);
    }

    // Room clearance badge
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
