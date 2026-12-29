import { Player } from '../entities/Player.js';
import { Guard } from '../entities/Guard.js';
import { FacilityMap } from '../world/FacilityMap.js';
import { Level2Map } from '../world/Level2Map.js';
import { TutorialManager } from '../ui/TutorialManager.js';
import { SoundManager } from '../core/SoundManager.js';

export class GameScene {
  constructor(config) {
    this.config = config;
    this.map = null;
    this.player = null;
    this.guards = [];
    this.tutorial = new TutorialManager();
    this.sound = new SoundManager();
    this.activePrompt = null;
    this.toastText = '';
    this.toastTimer = 0;

    // Detection, failure, win & scoring state
    this.level = 1;
    this.suspicion = 0;
    this.maxSuspicionReached = 0;
    this.elapsedTime = 0;
    this.timeLimit = 65; // Level 2 countdown seconds
    this.timeRemaining = 65;
    this.penaltyCooldown = 0;
    this.penaltiesTaken = 0;
    this.score = 0;
    this.finalScore = 0;
    this.visitedRooms = new Set();
    this.passedGuards = new Set();
    this.particles = [];
    this.endButtons = [];
    this.failed = false;
    this.completed = false;
    this.failReason = '';
    this.graceTimer = 1.0;
  }

  init(level = this.level) {
    this.level = level;
    this.map =
      level === 2
        ? new Level2Map(this.config.canvas.width, this.config.canvas.height)
        : new FacilityMap(this.config.canvas.width, this.config.canvas.height);

    // Spawn player in start bay
    this.player = new Player({
      x: level === 2 ? 78 : 96,
      y: 256,
      config: this.config,
    });

    // Guards
    this.guards = this.map.patrolZones.map((zone) => {
      const g = new Guard({
        type: zone.type,
        waypoints: zone.points,
      });
      g.speed = level === 2 ? g.speed : Math.max(46, g.speed - 18);
      return g;
    });

    this.suspicion = 0;
    this.maxSuspicionReached = 0;
    this.elapsedTime = 0;
    this.timeLimit = 65;
    this.timeRemaining = this.timeLimit;
    this.penaltyCooldown = 0;
    this.penaltiesTaken = 0;
    this.score = 0;
    this.finalScore = 0;
    this.visitedRooms = new Set();
    this.passedGuards = new Set();
    this.particles = [];
    this.endButtons = [];
    this.failed = false;
    this.completed = false;
    this.failReason = '';
    this.graceTimer = 1.0;
    this.toastText = '';
    this.toastTimer = 0;
    this.tutorial.reset();
  }

  handleClick(x, y) {
    if (!this.failed && !this.completed) return;
    for (const btn of this.endButtons) {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
        btn.action();
        return;
      }
    }
  }

  spawnVictoryConfetti() {
    const colors = ['#4ade80', '#38bdf8', '#facc15', '#f472b6', '#ffffff'];
    this.particles = [];
    for (let i = 0; i < 65; i++) {
      this.particles.push({
        x: this.config.canvas.width / 2 + (Math.random() - 0.5) * 260,
        y: this.config.canvas.height / 2 + 20,
        vx: (Math.random() - 0.5) * 320,
        vy: -140 - Math.random() * 240,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        life: 2.2 + Math.random() * 1.4,
      });
    }
  }

  addScore(points, label = '') {
    this.score = Math.max(0, this.score + points);
    if (label) {
      const sign = points >= 0 ? '+' : '';
      this.showToast(`${sign}${points} ${label}`);
    }
  }

  computeScore() {
    const base = 1000;
    const timeBonus =
      this.level === 2
        ? Math.round(this.timeRemaining * 25)
        : Math.max(0, Math.round((60 - this.elapsedTime) * 10));
    const stealthBonus = Math.round((1 - this.maxSuspicionReached) * 500);
    const cleanBonus = this.penaltiesTaken === 0 ? 400 : 0;
    return this.score + base + timeBonus + stealthBonus + cleanBonus;
  }

  getTutorialHint(currentRoom) {
    if (!currentRoom) return 'Use WASD or Arrow keys to move through the facility.';
    switch (currentRoom.id) {
      case 'start':
        return 'LEVEL 1 TRAINING: Walk right into the Office Wing as [3] OFFICE EMPLOYEE.';
      case 'office_zone':
        return this.player.currentDisguise.id === 'maintenance'
          ? 'Switch to [3] OFFICE or [1] GUARD to pass OFFICE SEC safely!'
          : 'Great! Next, use the green SAFE zone and press [2] for MAINTENANCE.';
      case 'maint_zone':
        return this.player.currentDisguise.id === 'office'
          ? 'Press [2] MAINT (or [1] GUARD) to pass the SUPERVISOR safely!'
          : 'Nice! Switch to [1] GUARD before entering the Security Exit.';
      case 'security_zone':
        return this.player.currentDisguise.id === 'guard'
          ? 'Perfect! Walk straight into the glowing green EXIT →'
          : 'Press [1] GUARD immediately to pass SECURITY and reach the EXIT!';
      default:
        return '';
    }
  }

  update(dt, input) {
    if (this.failed || this.completed) {
      // Animate victory confetti
      for (const p of this.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        p.life -= dt;
      }
      this.particles = this.particles.filter((p) => p.life > 0);

      if (input.wasPressed('KeyR')) {
        this.init(this.level);
      } else if (this.completed && input.wasPressed('Enter')) {
        this.init(this.level === 1 ? 2 : 1);
      } else if (this.failed && (input.wasPressed('Enter') || input.wasPressed('Space'))) {
        this.init(this.level);
      }
      return;
    }

    this.elapsedTime += dt;

    if (this.level === 2) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.penaltyCooldown > 0) {
        this.penaltyCooldown = Math.max(0, this.penaltyCooldown - dt);
      }
      if (this.timeRemaining <= 0) {
        this.failed = true;
        this.sound.playAlert();
        this.failReason = 'Time expired before reaching the Core Exit!';
        return;
      }
    }

    if (this.graceTimer > 0) {
      this.graceTimer = Math.max(0, this.graceTimer - dt);
    }

    const prevDisguise = this.player.disguiseKey;
    this.map.update(dt, this.player);
    this.player.update(dt, input, this.map.getSolidRects());

    if (this.player.disguiseKey !== prevDisguise) {
      this.sound.playDisguiseSwitch();
      this.showToast(`DISGUISE: ${this.player.currentDisguise.name}`);
    }

    // Unlock audio & play rhythmic footsteps while moving
    if (this.player.state === 'walk' || this.player.state === 'run') {
      this.sound.unlock();
      this.sound.playFootstep(this.player.state === 'run');
    }

    const visionOccluders = [
      ...this.map.walls,
      ...this.map.doors.filter((d) => d.openAmount < 0.7),
    ];

    const center = this.player.getCenter();
    const currentRoom = this.map.getRoomAt(center.x, center.y);

    // Checkpoint scoring: +150 for each new sector/room entered
    if (currentRoom && !this.visitedRooms.has(currentRoom.id)) {
      this.visitedRooms.add(currentRoom.id);
      if (currentRoom.id !== 'start' && currentRoom.id !== 'west_entry') {
        this.addScore(150, `CHECKPOINT: ${currentRoom.name}`);
      }
    }

    if (this.level === 1) {
      this.tutorial.update(dt, this.player, currentRoom);
    }

    // Level 1 complete check
    if (this.map.isInExit(center.x, center.y)) {
      this.completed = true;
      this.finalScore = this.computeScore();
      this.spawnVictoryConfetti();
      this.sound.playVictory();
      return;
    }

    let maxGuardSuspicion = 0;
    let alertingGuard = null;

    for (const guard of this.guards) {
      if (this.graceTimer <= 0) {
        guard.update(dt, this.player, visionOccluders);

        // Successful disguise pass bonus (+100 once per guard)
        if (
          guard.seesPlayer &&
          guard.recognizesDisguise(this.player.currentDisguise.id) &&
          !this.passedGuards.has(guard)
        ) {
          this.passedGuards.add(guard);
          this.addScore(100, `BLENDED PAST ${guard.typeConfig.label}`);
        }

        // Coordinate security alert in Level 2: if a guard is very suspicious, notify other guards to look toward the spot
        if (this.level === 2 && guard.suspicion > 0.55 && guard.seesPlayer) {
          for (const other of this.guards) {
            if (other !== guard) {
              other.investigate(center.x, center.y);
            }
          }
        }
      }
      if (guard.suspicion > maxGuardSuspicion) {
        maxGuardSuspicion = guard.suspicion;
      }
      if (guard.alertState === 'alert') {
        alertingGuard = guard;
      }
    }

    // Gentle restricted-area exposure for training
    const inRestrictedWrongDisguise =
      currentRoom &&
      currentRoom.restricted &&
      currentRoom.allowedDisguises &&
      !currentRoom.allowedDisguises.includes(this.player.currentDisguise.id);

    if (this.graceTimer <= 0 && inRestrictedWrongDisguise) {
      this.suspicion = Math.min(1, this.suspicion + dt * 0.14);
    } else {
      this.suspicion = Math.max(0, this.suspicion - dt * 0.45);
    }

    const effectiveSuspicion = Math.max(this.suspicion, maxGuardSuspicion);
    this.maxSuspicionReached = Math.max(this.maxSuspicionReached, effectiveSuspicion);

    // Subtle rising tension tick while player still has time to escape
    if (effectiveSuspicion > 0.18 && effectiveSuspicion < 0.98) {
      this.sound.playSuspicionTick(effectiveSuspicion);
    }

    // Time & score penalty when guard suspicion spikes (with fair 3s recovery cooldown)
    if (effectiveSuspicion > 0.45 && this.penaltyCooldown <= 0) {
      this.penaltyCooldown = 3.0;
      this.penaltiesTaken += 1;
      if (this.level === 2) {
        this.timeRemaining = Math.max(0, this.timeRemaining - 4);
        this.addScore(-75, 'MISTAKE (-4s)');
      } else {
        this.addScore(-75, 'SPOTTED PENALTY');
      }
    }

    if (alertingGuard) {
      this.failed = true;
      this.sound.playAlert();
      this.failReason = `Spotted by ${alertingGuard.typeConfig.label} wearing ${this.player.currentDisguise.name}`;
      return;
    }

    if (effectiveSuspicion >= 1) {
      this.failed = true;
      this.sound.playAlert();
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
    this.toastTimer = 2.6;
  }

  render(renderer) {
    this.map.render(renderer);

    for (const guard of this.guards) {
      guard.render(renderer);
    }

    this.player.render(renderer);

    const maxGuardSuspicion = this.guards.reduce((m, g) => Math.max(m, g.suspicion), 0);
    const effectiveSuspicion = Math.max(this.suspicion, maxGuardSuspicion);
    this.maxSuspicionReached = Math.max(this.maxSuspicionReached, effectiveSuspicion);

    // Subtle pulsing security light overlay when suspicion is elevated
    if (effectiveSuspicion > 0.2 && !this.failed && !this.completed) {
      const pulse = 0.06 + 0.08 * Math.abs(Math.sin(performance.now() * 0.006));
      renderer.ctx.save();
      renderer.ctx.fillStyle =
        effectiveSuspicion > 0.6
          ? `rgba(239, 68, 68, ${pulse})`
          : `rgba(245, 158, 11, ${pulse * 0.7})`;
      renderer.ctx.fillRect(0, 0, renderer.width, renderer.height);
      renderer.ctx.restore();
    }

    if (this.level === 1) {
      this.tutorial.render(renderer.ctx, renderer.width);
    } else if (this.level === 2) {
      this.drawCountdownHud(renderer.ctx, renderer.width);
    }
    this.drawPrompt(renderer.ctx);
    this.drawToast(renderer.ctx, renderer.width);
    this.drawDisguiseHud(renderer.ctx, renderer.height);
    this.drawSuspicionBar(renderer.ctx, renderer.width, effectiveSuspicion);
    this.drawScoreHud(renderer.ctx, renderer.width);

    if (this.failed) {
      this.drawEndOverlay(
        renderer.ctx,
        renderer.width,
        renderer.height,
        'CAUGHT!',
        '#ef4444',
        this.failReason,
        [
          {
            label: 'RESTART LEVEL 1 (R)',
            color: '#facc15',
            action: () => this.init(),
          },
        ]
      );
    } else if (this.completed) {
      this.drawEndOverlay(
        renderer.ctx,
        renderer.width,
        renderer.height,
        'LEVEL 1 COMPLETE!',
        '#4ade80',
        `Final Score: ${this.finalScore}  •  Time: ${this.elapsedTime.toFixed(1)}s  •  Peak Suspicion: ${Math.round(this.maxSuspicionReached * 100)}%`,
        [
          {
            label: this.level === 1 ? 'LEVEL 2 → (ENTER)' : 'PLAY LEVEL 1 (ENTER)',
            color: '#4ade80',
            action: () => {
              this.init(this.level === 1 ? 2 : 1);
            },
          },
          {
            label: `RESTART LEVEL ${this.level} (R)`,
            color: '#94a3b8',
            action: () => this.init(this.level),
          },
        ]
      );
    }
  }

  drawCountdownHud(ctx, canvasWidth) {
    const t = this.timeRemaining;
    const mins = Math.floor(t / 60);
    const secs = Math.floor(t % 60);
    const text = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const urgent = t <= 10;
    const warn = t <= 20 && !urgent;

    ctx.save();
    const w = 134;
    const h = 34;
    const x = canvasWidth / 2 - w / 2;
    const y = 18;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = urgent ? '#ef4444' : warn ? '#f59e0b' : '#38bdf8';
    ctx.lineWidth = urgent ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = urgent ? '#f87171' : warn ? '#fcd34d' : '#f8fafc';
    ctx.font = '800 17px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvasWidth / 2, y + h / 2 + 1);
    ctx.restore();
  }

  drawTutorialBanner(ctx, canvasWidth, text) {
    if (!text) return;
    ctx.save();
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    const w = Math.min(canvasWidth - 220, ctx.measureText(text).width + 28);
    const x = 22;
    const y = 24;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 28, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 14, y + 14.5);
    ctx.restore();
  }

  drawScoreHud(ctx, canvasWidth) {
    const w = 160;
    const h = 24;
    const x = canvasWidth - w - 22;
    const y = 58;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 6, y, w + 12, h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCORE', x + 2, y + h / 2 + 0.5);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(String(this.score), x + w - 2, y + h / 2 + 0.5);
    ctx.restore();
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

  drawEndOverlay(ctx, width, height, title, color, subtitle, buttons = []) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 12, 18, 0.82)';
    ctx.fillRect(0, 0, width, height);

    // Draw confetti particles behind text
    for (const p of this.particles) {
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size * 0.7);
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = color;
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText(title, width / 2, height / 2 - 48);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(subtitle, width / 2, height / 2 - 6);

    // Render clickable buttons
    this.endButtons = [];
    const btnW = 196;
    const btnH = 38;
    const gap = 14;
    const totalW = buttons.length * btnW + Math.max(0, buttons.length - 1) * gap;
    const startX = width / 2 - totalW / 2;
    const btnY = height / 2 + 28;

    buttons.forEach((btn, i) => {
      const bx = startX + i * (btnW + gap);
      this.endButtons.push({ x: bx, y: btnY, w: btnW, h: btnH, action: btn.action });

      ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
      ctx.strokeStyle = btn.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, btnY, btnW, btnH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = btn.color;
      ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(btn.label, bx + btnW / 2, btnY + btnH / 2 + 0.5);
    });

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
    const w = ctx.measureText(text).width + 16;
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
    const y = 60;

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
