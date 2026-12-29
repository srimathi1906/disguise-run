// Security Facility Interior — stylized cartoon top-down map (960 x 540)

export class FacilityMap {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.wallThickness = 14;

    this.rooms = [
      {
        id: 'lobby',
        name: 'LOBBY',
        x: 14,
        y: 280,
        w: 300,
        h: 246,
        floor: '#323b4e',
        tile: '#3a455c',
        tileSize: 32,
        restricted: false,
        allowedDisguises: ['guard', 'maintenance', 'office'],
      },
      {
        id: 'control',
        name: 'CONTROL ROOM',
        x: 14,
        y: 14,
        w: 380,
        h: 252,
        floor: '#232c3d',
        tile: '#2a354a',
        tileSize: 28,
        restricted: true,
        accent: '#f59e0b',
        allowedDisguises: ['guard'],
      },
      {
        id: 'hallway',
        name: 'MAIN CORRIDOR',
        x: 328,
        y: 196,
        w: 310,
        h: 150,
        floor: '#2f3849',
        tile: '#364154',
        tileSize: 30,
        restricted: false,
        allowedDisguises: ['guard', 'maintenance', 'office'],
      },
      {
        id: 'breakroom',
        name: 'BREAK ROOM',
        x: 652,
        y: 14,
        w: 294,
        h: 252,
        floor: '#34414f',
        tile: '#3e4d5e',
        tileSize: 26,
        restricted: false,
        allowedDisguises: ['guard', 'maintenance', 'office'],
      },
      {
        id: 'checkpoint',
        name: 'CHECKPOINT A',
        x: 328,
        y: 360,
        w: 310,
        h: 166,
        floor: '#2b3242',
        tile: '#333b4d',
        tileSize: 24,
        restricted: false,
        checkpoint: true,
        allowedDisguises: ['guard', 'maintenance', 'office'],
      },
      {
        id: 'vault',
        name: 'VAULT SECTOR',
        x: 652,
        y: 280,
        w: 294,
        h: 246,
        floor: '#1f2330',
        tile: '#272c3c',
        tileSize: 24,
        restricted: true,
        accent: '#ef4444',
        allowedDisguises: ['guard'],
      },
      {
        id: 'north_wing',
        name: 'SERVER HALL',
        x: 408,
        y: 14,
        w: 230,
        h: 168,
        floor: '#252e40',
        tile: '#2c374d',
        tileSize: 24,
        restricted: true,
        accent: '#f59e0b',
        allowedDisguises: ['guard', 'maintenance'],
      },
    ];

    // Solid wall segments (collision + drawing)
    const t = this.wallThickness;
    this.walls = [
      // Outer perimeter
      { x: 0, y: 0, w: width, h: t },
      { x: 0, y: height - t, w: width, h: t },
      { x: 0, y: 0, w: t, h: height },
      { x: width - t, y: 0, w: t, h: height },

      // Horizontal wall separating Control/North Wing from Lobby/Corridor (y = 266)
      { x: 14, y: 266, w: 120, h: t },
      // Gap at x=134..204 (door to control)
      { x: 204, y: 266, w: 124, h: t },

      // Horizontal wall separating North Wing from Main Corridor (y = 182)
      { x: 408, y: 182, w: 72, h: t },
      // Gap at x=480..550 (door to server hall)
      { x: 550, y: 182, w: 88, h: t },

      // Vertical wall separating Lobby & Checkpoint (x = 314)
      { x: 314, y: 266, w: t, h: 142 },
      // Gap at y=408..478 (checkpoint entry door)
      { x: 314, y: 478, w: t, h: 48 },

      // Vertical wall separating Control & North Wing (x = 394)
      { x: 394, y: 14, w: t, h: 76 },
      // Gap at y=90..152 (door)
      { x: 394, y: 152, w: t, h: 114 },

      // Vertical wall separating Corridor/North Wing from Break Room & Vault (x = 638)
      { x: 638, y: 14, w: t, h: 112 },
      // Gap at y=126..196 (door to breakroom)
      { x: 638, y: 196, w: t, h: 194 },
      // Gap at y=390..460 (door to vault)
      { x: 638, y: 460, w: t, h: 66 },

      // Horizontal wall between Main Corridor and Checkpoint A (y = 346)
      { x: 328, y: 346, w: 112, h: t },
      // Gap at x=440..520 (checkpoint gate)
      { x: 520, y: 346, w: 118, h: t },

      // Horizontal wall between Break Room and Vault (y = 266)
      { x: 652, y: 266, w: 112, h: t },
      // Gap at x=764..834 (vault north door)
      { x: 834, y: 266, w: 112, h: t },
    ];

    // Sliding doors (some restricted, requiring disguise to open)
    this.doors = [
      { x: 134, y: 268, w: 70, h: 10, orientation: 'h', restricted: true, openAmount: 0 },
      { x: 480, y: 184, w: 70, h: 10, orientation: 'h', restricted: true, openAmount: 0 },
      { x: 396, y: 90, w: 10, h: 62, orientation: 'v', restricted: true, openAmount: 0 },
      { x: 316, y: 408, w: 10, h: 70, orientation: 'v', restricted: false, openAmount: 0 },
      { x: 440, y: 348, w: 80, h: 10, orientation: 'h', restricted: false, checkpoint: true, openAmount: 0 },
      { x: 640, y: 126, w: 10, h: 70, orientation: 'v', restricted: false, openAmount: 0 },
      { x: 640, y: 390, w: 10, h: 70, orientation: 'v', restricted: true, openAmount: 0 },
      { x: 764, y: 268, w: 70, h: 10, orientation: 'h', restricted: true, openAmount: 0 },
    ];

    // Security checkpoint elements
    this.checkpoints = [
      { x: 432, y: 378, w: 96, h: 18 },
    ];

    // Guard patrol areas (readability layer: paths + zones)
    this.patrolZones = [
      {
        label: 'PATROL A',
        color: '#f59e0b',
        points: [
          { x: 365, y: 235 },
          { x: 600, y: 235 },
          { x: 600, y: 312 },
          { x: 365, y: 312 },
        ],
      },
      {
        label: 'PATROL B',
        color: '#ef4444',
        points: [
          { x: 710, y: 340 },
          { x: 890, y: 340 },
          { x: 890, y: 470 },
          { x: 710, y: 470 },
        ],
      },
      {
        label: 'PATROL C',
        color: '#f59e0b',
        points: [
          { x: 95, y: 120 },
          { x: 330, y: 120 },
          { x: 330, y: 220 },
          { x: 95, y: 220 },
        ],
      },
    ];

    // Decorative props (cartoon flat-shaded with outlines & shadows)
    this.props = [
      // Lobby
      { type: 'mat', x: 110, y: 486, w: 96, h: 28 },
      { type: 'desk', x: 56, y: 325, w: 120, h: 38, color: '#6b4f3b', label: 'RECEPTION' },
      { type: 'chair', x: 108, y: 298, r: 11 },
      { type: 'bench', x: 196, y: 430, w: 78, h: 22 },
      { type: 'plant', x: 42, y: 494, r: 16 },
      { type: 'plant', x: 284, y: 300, r: 14 },

      // Checkpoint A
      { type: 'scanner', x: 346, y: 416, w: 54, h: 34 },
      { type: 'desk', x: 544, y: 432, w: 76, h: 38, color: '#475569', label: 'SEC' },
      { type: 'plant', x: 606, y: 496, r: 14 },

      // Control Room
      { type: 'console', x: 42, y: 36, w: 150, h: 32 },
      { type: 'console', x: 220, y: 36, w: 140, h: 32 },
      { type: 'desk', x: 140, y: 145, w: 110, h: 40, color: '#3b4a62' },
      { type: 'chair', x: 168, y: 198, r: 10 },
      { type: 'chair', x: 222, y: 198, r: 10 },

      // Server Hall (North Wing)
      { type: 'server', x: 428, y: 36, w: 46, h: 26 },
      { type: 'server', x: 492, y: 36, w: 46, h: 26 },
      { type: 'server', x: 556, y: 36, w: 46, h: 26 },
      { type: 'server', x: 428, y: 110, w: 46, h: 26 },
      { type: 'server', x: 556, y: 110, w: 46, h: 26 },

      // Break Room
      { type: 'table', x: 775, y: 120, r: 34 },
      { type: 'chair', x: 730, y: 120, r: 11 },
      { type: 'chair', x: 820, y: 120, r: 11 },
      { type: 'chair', x: 775, y: 74, r: 11 },
      { type: 'chair', x: 775, y: 166, r: 11 },
      { type: 'vending', x: 878, y: 34, w: 44, h: 66 },
      { type: 'coffee', x: 672, y: 34, w: 68, h: 30 },
      { type: 'plant', x: 912, y: 232, r: 15 },

      // Vault Sector
      { type: 'vaultCore', x: 774, y: 382, r: 32 },
      { type: 'crate', x: 672, y: 472, w: 34, h: 34 },
      { type: 'crate', x: 712, y: 480, w: 28, h: 28 },
      { type: 'crate', x: 888, y: 304, w: 34, h: 34 },
    ];

    this.time = 0;
  }

  update(dt, player) {
    this.time += dt;

    // Smoothly open/close doors when the player is near
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;

    for (const door of this.doors) {
      const dx = px - (door.x + door.w / 2);
      const dy = py - (door.y + door.h / 2);
      const dist = Math.hypot(dx, dy);

      const canOpen = !door.restricted || player.disguised;
      const target = dist < 58 && canOpen ? 1 : 0;
      door.openAmount += (target - door.openAmount) * Math.min(1, dt * 8);
    }
  }

  getSolidRects() {
    const solids = [...this.walls];
    for (const door of this.doors) {
      if (door.openAmount < 0.75) {
        solids.push(door);
      }
    }
    // Include solid decorative props for environment collision
    for (const p of this.props) {
      if (p.type === 'mat') continue;
      if (p.r) {
        solids.push({ x: p.x - p.r * 0.8, y: p.y - p.r * 0.8, w: p.r * 1.6, h: p.r * 1.6 });
      } else {
        solids.push({ x: p.x, y: p.y, w: p.w, h: p.h });
      }
    }
    return solids;
  }

  getRoomAt(x, y) {
    for (const room of this.rooms) {
      if (x >= room.x && x <= room.x + room.w && y >= room.y && y <= room.y + room.h) {
        return room;
      }
    }
    return null;
  }

  getInteractiveNear(player) {
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;

    const interactables = [
      { x: 774, y: 382, r: 58, label: 'INSPECT VAULT CORE', message: 'Vault Core locked! Need security clearance.' },
      { x: 117, y: 52, r: 56, label: 'USE CONSOLE', message: 'Cameras paused briefly (placeholder).' },
      { x: 290, y: 52, r: 56, label: 'CHECK LOGS', message: 'Patrol schedules downloaded.' },
      { x: 706, y: 49, r: 50, label: 'POUR COFFEE', message: 'Fresh espresso! +1 stealth morale.' },
      { x: 900, y: 67, r: 54, label: 'VENDING MACHINE', message: 'Grabbed a quick snack.' },
      { x: 116, y: 344, r: 56, label: 'CHECK DESK', message: 'Visitor badge spotted.' },
    ];

    for (const item of interactables) {
      if (Math.hypot(px - item.x, py - item.y) <= item.r) {
        return item;
      }
    }
    return null;
  }

  render(renderer) {
    const { ctx } = renderer;

    this.drawFloors(ctx);
    this.drawPatrolZones(ctx);
    this.drawCheckpoints(ctx);
    this.drawProps(ctx);
    this.drawDoors(ctx);
    this.drawWalls(ctx);
    this.drawRoomLabels(ctx);
  }

  drawFloors(ctx) {
    for (const room of this.rooms) {
      // Base fill
      ctx.fillStyle = room.floor;
      ctx.fillRect(room.x, room.y, room.w, room.h);

      // Subtle checkerboard tile pattern
      ctx.fillStyle = room.tile;
      const s = room.tileSize;
      for (let y = room.y; y < room.y + room.h; y += s) {
        for (let x = room.x; x < room.x + room.w; x += s) {
          const checker = (((x - room.x) / s) + ((y - room.y) / s)) % 2 === 0;
          if (checker) {
            const w = Math.min(s, room.x + room.w - x);
            const h = Math.min(s, room.y + room.h - y);
            ctx.fillRect(x, y, w, h);
          }
        }
      }

      // Restricted zone border & hazard tint
      if (room.restricted) {
        ctx.save();
        ctx.strokeStyle = room.accent || '#ef4444';
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 4;
        ctx.strokeRect(room.x + 4, room.y + 4, room.w - 8, room.h - 8);
        ctx.restore();
      }

      // Checkpoint hazard stripes
      if (room.checkpoint) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(room.x + 6, room.y + 6, room.w - 12, 10);
        ctx.clip();
        ctx.fillStyle = '#eab308';
        ctx.fillRect(room.x + 6, room.y + 6, room.w - 12, 10);
        ctx.strokeStyle = '#1e2430';
        ctx.lineWidth = 6;
        for (let i = -20; i < room.w + 20; i += 20) {
          ctx.beginPath();
          ctx.moveTo(room.x + i, room.y + 18);
          ctx.lineTo(room.x + i + 12, room.y + 4);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  drawPatrolZones(ctx) {
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 3);

    for (const zone of this.patrolZones) {
      ctx.save();
      ctx.strokeStyle = zone.color;
      ctx.globalAlpha = 0.22 + pulse * 0.08;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -this.time * 18;

      ctx.beginPath();
      zone.points.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.stroke();

      // Waypoint dots
      ctx.setLineDash([]);
      ctx.fillStyle = zone.color;
      for (const p of zone.points) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawCheckpoints(ctx) {
    const blink = Math.sin(this.time * 4) > 0;
    for (const cp of this.checkpoints) {
      ctx.save();
      // Floor scanner pad
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.fillRect(cp.x, cp.y, cp.w, cp.h);
      ctx.strokeRect(cp.x, cp.y, cp.w, cp.h);

      // Left & right arch pillars
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.fillRect(cp.x - 10, cp.y - 4, 12, cp.h + 8);
      ctx.strokeRect(cp.x - 10, cp.y - 4, 12, cp.h + 8);
      ctx.fillRect(cp.x + cp.w - 2, cp.y - 4, 12, cp.h + 8);
      ctx.strokeRect(cp.x + cp.w - 2, cp.y - 4, 12, cp.h + 8);

      // Status LEDs
      ctx.fillStyle = blink ? '#38bdf8' : '#0ea5e9';
      ctx.beginPath();
      ctx.arc(cp.x - 4, cp.y + cp.h / 2, 3, 0, Math.PI * 2);
      ctx.arc(cp.x + cp.w + 4, cp.y + cp.h / 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawProps(ctx) {
    for (const prop of this.props) {
      ctx.save();
      switch (prop.type) {
        case 'mat':
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(prop.x, prop.y, prop.w, prop.h, 4);
          ctx.fill();
          ctx.stroke();
          break;

        case 'desk':
          this.drawShadowRect(ctx, prop.x, prop.y, prop.w, prop.h, 6);
          ctx.fillStyle = prop.color;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(prop.x, prop.y, prop.w, prop.h, 6);
          ctx.fill();
          ctx.stroke();
          if (prop.label) {
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.font = '700 9px ui-monospace, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(prop.label, prop.x + prop.w / 2, prop.y + prop.h / 2);
          }
          break;

        case 'bench':
          this.drawShadowRect(ctx, prop.x, prop.y, prop.w, prop.h, 5);
          ctx.fillStyle = '#7c5c43';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(prop.x, prop.y, prop.w, prop.h, 5);
          ctx.fill();
          ctx.stroke();
          break;

        case 'chair':
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.arc(prop.x + 2, prop.y + 3, prop.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(prop.x, prop.y, prop.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;

        case 'plant':
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.arc(prop.x + 3, prop.y + 4, prop.r, 0, Math.PI * 2);
          ctx.fill();

          // Pot
          ctx.fillStyle = '#b45309';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(prop.x, prop.y, prop.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Leaves
          ctx.fillStyle = '#22c55e';
          for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2;
            const lx = prop.x + Math.cos(angle) * (prop.r * 0.45);
            const ly = prop.y + Math.sin(angle) * (prop.r * 0.45);
            ctx.beginPath();
            ctx.arc(lx, ly, prop.r * 0.48, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(prop.x, prop.y, prop.r * 0.3, 0, Math.PI * 2);
          ctx.fill();
          break;

        case 'scanner':
          this.drawShadowRect(ctx, prop.x, prop.y, prop.w, prop.h, 4);
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          ctx.fillStyle = '#0ea5e9';
          ctx.fillRect(prop.x + 8, prop.y + 6, prop.w - 16, prop.h - 12);
          break;

        case 'console':
          this.drawShadowRect(ctx, prop.x, prop.y, prop.w, prop.h, 5);
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(prop.x, prop.y, prop.w, prop.h, 5);
          ctx.fill();
          ctx.stroke();

          // Glowing screens
          for (let sx = prop.x + 10; sx < prop.x + prop.w - 16; sx += 28) {
            ctx.fillStyle = Math.sin(this.time * 2 + sx) > 0 ? '#38bdf8' : '#22d3ee';
            ctx.fillRect(sx, prop.y + 6, 20, 12);
          }
          break;

        case 'server':
          this.drawShadowRect(ctx, prop.x, prop.y, prop.w, prop.h, 4);
          ctx.fillStyle = '#111827';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 2;
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);

          // Blinking LEDs
          for (let i = 0; i < 4; i++) {
            const on = Math.sin(this.time * 5 + i * 1.7 + prop.x) > -0.2;
            ctx.fillStyle = on ? (i === 0 ? '#ef4444' : '#22c55e') : '#1f2937';
            ctx.fillRect(prop.x + 6 + i * 9, prop.y + 10, 5, 5);
          }
          break;

        case 'table':
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.arc(prop.x + 4, prop.y + 5, prop.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#d6d3d1';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(prop.x, prop.y, prop.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;

        case 'vending':
          this.drawShadowRect(ctx, prop.x, prop.y, prop.w, prop.h, 6);
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(prop.x, prop.y, prop.w, prop.h, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(prop.x + 8, prop.y + 10, prop.w - 16, prop.h - 28);
          break;

        case 'coffee':
          this.drawShadowRect(ctx, prop.x, prop.y, prop.w, prop.h, 4);
          ctx.fillStyle = '#57534e';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(prop.x + 18, prop.y + 15, 7, 0, Math.PI * 2);
          ctx.fill();
          break;

        case 'crate':
          this.drawShadowRect(ctx, prop.x, prop.y, prop.w, prop.h, 3);
          ctx.fillStyle = '#92400e';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeStyle = '#b45309';
          ctx.beginPath();
          ctx.moveTo(prop.x + 4, prop.y + 4);
          ctx.lineTo(prop.x + prop.w - 4, prop.y + prop.h - 4);
          ctx.moveTo(prop.x + prop.w - 4, prop.y + 4);
          ctx.lineTo(prop.x + 4, prop.y + prop.h - 4);
          ctx.stroke();
          break;

        case 'vaultCore': {
          const glow = 0.25 + 0.15 * Math.sin(this.time * 3);
          ctx.fillStyle = `rgba(239, 68, 68, ${glow})`;
          ctx.beginPath();
          ctx.arc(prop.x, prop.y, prop.r + 16, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(prop.x, prop.y, prop.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(prop.x, prop.y, 12, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
      }
      ctx.restore();
    }
  }

  drawDoors(ctx) {
    for (const door of this.doors) {
      ctx.save();
      const baseColor = door.restricted ? '#ef4444' : door.checkpoint ? '#38bdf8' : '#22c55e';
      const slide = door.openAmount * 0.85;

      if (door.orientation === 'h') {
        const half = door.w / 2;
        const panelW = half * (1 - slide);
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.fillRect(door.x, door.y, panelW, door.h);
        ctx.strokeRect(door.x, door.y, panelW, door.h);
        ctx.fillRect(door.x + door.w - panelW, door.y, panelW, door.h);
        ctx.strokeRect(door.x + door.w - panelW, door.y, panelW, door.h);

        // Status strip
        ctx.fillStyle = baseColor;
        ctx.fillRect(door.x, door.y - 3, 6, 3);
        ctx.fillRect(door.x + door.w - 6, door.y - 3, 6, 3);
      } else {
        const half = door.h / 2;
        const panelH = half * (1 - slide);
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.fillRect(door.x, door.y, door.w, panelH);
        ctx.strokeRect(door.x, door.y, door.w, panelH);
        ctx.fillRect(door.x, door.y + door.h - panelH, door.w, panelH);
        ctx.strokeRect(door.x, door.y + door.h - panelH, door.w, panelH);

        // Status strip
        ctx.fillStyle = baseColor;
        ctx.fillRect(door.x - 3, door.y, 3, 6);
        ctx.fillRect(door.x - 3, door.y + door.h - 6, 3, 6);
      }
      ctx.restore();
    }
  }

  drawWalls(ctx) {
    // Drop shadow pass
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    for (const w of this.walls) {
      ctx.fillRect(w.x + 3, w.y + 4, w.w, w.h);
    }

    // Wall body
    for (const w of this.walls) {
      ctx.fillStyle = '#1b2232';
      ctx.fillRect(w.x, w.y, w.w, w.h);

      // Stylized top bevel
      ctx.fillStyle = '#2d374e';
      ctx.fillRect(w.x + 2, w.y + 2, Math.max(0, w.w - 4), Math.max(0, w.h - 5));

      ctx.strokeStyle = '#0b0f19';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }
  }

  drawRoomLabels(ctx) {
    ctx.save();
    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    for (const room of this.rooms) {
      const label = room.restricted ? `${room.name} • RESTRICTED` : room.name;
      ctx.fillStyle = room.restricted ? 'rgba(251, 191, 36, 0.8)' : 'rgba(203, 213, 225, 0.55)';
      ctx.fillText(label, room.x + 10, room.y + 10);
    }
    ctx.restore();
  }

  drawShadowRect(ctx, x, y, w, h, r) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 4, w, h, r);
    ctx.fill();
  }
}
