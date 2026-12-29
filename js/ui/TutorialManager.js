// Interactive, non-overwhelming step-by-step tutorial manager for Level 1.
// Displays one concise instruction at a time + a gentle in-world visual hint.

export class TutorialManager {
  constructor() {
    this.steps = [
      {
        id: 'move',
        title: 'STEP 1/6 • MOVE',
        instruction: 'Use WASD or Arrow keys to move around.',
        keyHint: 'WASD / ARROWS',
        target: null,
      },
      {
        id: 'switch',
        title: 'STEP 2/6 • DISGUISES',
        instruction: 'Press [1], [2], or [3] to switch disguises.',
        keyHint: '1  2  3',
        target: { x: 113, y: 457, label: 'SAFE ZONE' },
      },
      {
        id: 'identify',
        title: 'STEP 3/6 • GUARD TYPES',
        instruction: 'OFFICE SEC checks for [3] OFFICE. Head right through the door.',
        keyHint: 'PRESS 3',
        target: { x: 260, y: 270, label: 'OFFICE WING →' },
      },
      {
        id: 'match',
        title: 'STEP 4/6 • MATCH DISGUISE',
        instruction: 'SUPERVISOR ahead! Switch to [2] MAINT (or [1] GUARD).',
        keyHint: 'PRESS 2',
        target: { x: 500, y: 270, label: 'MAINT BAY →' },
      },
      {
        id: 'checkpoint',
        title: 'STEP 5/6 • CHECKPOINT',
        instruction: 'Switch to [1] GUARD to pass the Security Checkpoint.',
        keyHint: 'PRESS 1',
        target: { x: 740, y: 270, label: 'SECURITY →' },
      },
      {
        id: 'exit',
        title: 'STEP 6/6 • EXIT',
        instruction: 'All clear! Walk into the glowing green EXIT →',
        keyHint: 'GO →',
        target: { x: 902, y: 270, label: 'EXIT' },
      },
    ];

    this.reset();
  }

  reset() {
    this.currentIndex = 0;
    this.completed = false;
    this.distanceMoved = 0;
    this.lastPlayerPos = null;
    this.switchedOnce = false;
    this.initialDisguiseKey = null;
    this.pulseTime = 0;
  }

  get currentStep() {
    if (this.completed) return null;
    return this.steps[this.currentIndex];
  }

  update(dt, player, currentRoom) {
    this.pulseTime += dt;
    if (this.completed) return;

    const pos = player.getCenter();
    if (!this.lastPlayerPos) {
      this.lastPlayerPos = pos;
      this.initialDisguiseKey = player.disguiseKey;
    } else {
      this.distanceMoved += Math.hypot(pos.x - this.lastPlayerPos.x, pos.y - this.lastPlayerPos.y);
      this.lastPlayerPos = pos;
    }

    if (player.disguiseKey !== this.initialDisguiseKey) {
      this.switchedOnce = true;
    }

    const step = this.currentStep;
    const roomId = currentRoom ? currentRoom.id : '';
    const disguise = player.currentDisguise.id;

    let advance = false;
    switch (step.id) {
      case 'move':
        advance = this.distanceMoved >= 45;
        break;
      case 'switch':
        advance = this.switchedOnce;
        break;
      case 'identify':
        advance = roomId === 'office_zone';
        break;
      case 'match':
        advance = roomId === 'maint_zone' && (disguise === 'maintenance' || disguise === 'guard');
        break;
      case 'checkpoint':
        advance = roomId === 'security_zone' && disguise === 'guard';
        break;
      case 'exit':
        // Handled by scene exit trigger
        break;
    }

    if (advance) {
      this.currentIndex += 1;
      if (this.currentIndex >= this.steps.length) {
        this.completed = true;
      }
    }
  }

  render(ctx, canvasWidth) {
    const step = this.currentStep;
    if (!step) return;

    // 1. Subtle in-world target ring / directional hint
    if (step.target) {
      const pulse = 0.5 + 0.5 * Math.sin(this.pulseTime * 5);
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.globalAlpha = 0.45 + pulse * 0.4;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(step.target.x, step.target.y, 14 + pulse * 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.globalAlpha = 0.9;
      ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(step.target.label, step.target.x, step.target.y - 24);
      ctx.restore();
    }

    // 2. Compact single-step tutorial card (top-left, unobstructed)
    const x = 22;
    const y = 20;
    const h = 44;

    ctx.save();
    ctx.font = '600 11.5px system-ui, -apple-system, sans-serif';
    const textW = ctx.measureText(step.instruction).width;
    const w = Math.min(canvasWidth - 220, Math.max(290, textW + 96));

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Progress dots + step title
    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(step.title, x + 12, y + 7);

    // Step instruction
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 11.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(step.instruction, x + 12, y + 21);

    // Right-side keycap hint pill
    if (step.keyHint) {
      ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
      const kw = ctx.measureText(step.keyHint).width + 14;
      const kx = x + w - kw - 10;
      const ky = y + 12;

      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, 20, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#bae6fd';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(step.keyHint, kx + kw / 2, ky + 10.5);
    }

    ctx.restore();
  }
}
