// Level 2: Shifting Facility — Time-based dynamic environment geometry (960 x 540)
// Includes: moving security barriers, timed doors, sliding walls, rotating obstacle, moving floor platform.

export class Level2Map {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.wallThickness = 14;
    this.time = 0;

    this.rooms = [
      {
        id: 'west_entry',
        name: 'SECTOR 2A • ENTRY',
        x: 14,
        y: 14,
        w: 226,
        h: 512,
        floor: '#2b3446',
        tile: '#333e54',
        tileSize: 30,
        restricted: false,
        allowedDisguises: ['office', 'maintenance', 'guard'],
      },
      {
        id: 'shift_hub',
        name: 'SECTOR 2B • SHIFT CHAMBER',
        x: 254,
        y: 14,
        w: 410,
        h: 512,
        floor: '#232b3a',
        tile: '#2a3346',
        tileSize: 28,
        restricted: true,
        accent: '#f59e0b',
        allowedDisguises: ['maintenance', 'guard'],
      },
      {
        id: 'east_vault',
        name: 'SECTOR 2C • CORE EXIT',
        x: 678,
        y: 14,
        w: 268,
        h: 512,
        floor: '#1f2433',
        tile: '#272e40',
        tileSize: 26,
        restricted: true,
        accent: '#ef4444',
        allowedDisguises: ['guard'],
      },
    ];

    const t = this.wallThickness;
    this.walls = [
      // Outer perimeter
      { x: 0, y: 0, w: width, h: t },
      { x: 0, y: height - t, w: width, h: t },
      { x: 0, y: 0, w: t, h: height },
      { x: width - t, y: 0, w: t, h: height },

      // West divider (x = 240) with two gaps: top (110..190) and bottom (350..430)
      { x: 240, y: 14, w: t, h: 96 },
      { x: 240, y: 190, w: t, h: 160 },
      { x: 240, y: 430, w: t, h: 96 },

      // East divider (x = 664) with central gap (215..325)
      { x: 664, y: 14, w: t, h: 201 },
      { x: 664, y: 325, w: t, h: 201 },
    ];

    // Timed opening & closing security doors
    this.doors = [
      { x: 242, y: 110, w: 10, h: 80, phase: 0, cycleSpeed: 1.15, openAmount: 0 },
      { x: 242, y: 350, w: 10, h: 80, phase: Math.PI, cycleSpeed: 1.15, openAmount: 0 },
      { x: 666, y: 215, w: 10, h: 110, phase: 0.8, cycleSpeed: 0.95, openAmount: 0, checkpoint: true },
    ];

    // Moving security barriers (vertical oscillation on clear tracks)
    this.barriers = [
      { x: 312, baseY: 165, w: 16, h: 95, amp: 88, speed: 1.35, phase: 0, y: 165 },
      { x: 590, baseY: 260, w: 16, h: 95, amp: 100, speed: 1.5, phase: Math.PI, y: 260 },
    ];

    // Heavy sliding wall (horizontal oscillation)
    this.slidingWalls = [
      { baseX: 430, y: 138, w: 104, h: 18, amp: 80, speed: 1.05, phase: 0, x: 430 },
    ];

    // Rotating security obstacle (sweeper arm in central chamber)
    this.rotators = [
      { cx: 458, cy: 292, radius: 74, thickness: 14, speed: 0.85, angle: 0 },
    ];

    // Moving floor platform (carries the player horizontally in the lower lane)
    this.platforms = [
      { baseX: 420, y: 404, w: 116, h: 52, amp: 92, speed: 1.0, phase: 0, x: 420, dx: 0 },
    ];

    this.exitZone = {
      x: 874,
      y: 222,
      w: 56,
      h: 96,
    };

    this.safeZones = [
      { x: 42, y: 420, w: 130, h: 72, label: 'SAFE SWITCH' },
      { x: 274, y: 434, w: 106, h: 58, label: 'WAIT / [2]' },
    ];

    this.patrolZones = [
      {
        label: 'PATROL A',
        type: 'office_sec',
        color: '#38bdf8',
        points: [
          { x: 158, y: 110 },
          { x: 158, y: 360 },
        ],
      },
      {
        label: 'PATROL B',
        type: 'supervisor',
        color: '#f59e0b',
        points: [
          { x: 356, y: 92 },
          { x: 562, y: 92 },
        ],
      },
      {
        label: 'PATROL C',
        type: 'security',
        color: '#ef4444',
        points: [
          { x: 774, y: 110 },
          { x: 774, y: 410 },
        ],
      },
    ];

    this.props = [
      { type: 'plant', x: 46, y: 66, r: 14 },
      { type: 'crate', x: 702, y: 58, w: 32, h: 32 },
      { type: 'server', x: 794, y: 52, w: 50, h: 26 },
      { type: 'plant', x: 896, y: 468, r: 14 },
    ];
  }

  update(dt, player) {
    this.time += dt;

    // 1. Timed opening/closing doors
    for (const door of this.doors) {
      const wave = Math.sin(this.time * door.cycleSpeed + door.phase);
      const target = wave > -0.15 ? 1 : 0;
      door.openAmount += (target - door.openAmount) * Math.min(1, dt * 8);
    }

    // 2. Moving security barriers
    for (const b of this.barriers) {
      b.y = b.baseY + Math.sin(this.time * b.speed + b.phase) * b.amp;
    }

    // 3. Sliding walls
    for (const sw of this.slidingWalls) {
      sw.x = sw.baseX + Math.sin(this.time * sw.speed + sw.phase) * sw.amp;
    }

    // 4. Rotating obstacle
    for (const rot of this.rotators) {
      rot.angle += rot.speed * dt;
    }

    // 5. Moving floor platform (gently carries player when standing on it)
    const pc = player.getCenter();
    for (const p of this.platforms) {
      const prevX = p.x;
      p.x = p.baseX + Math.sin(this.time * p.speed + p.phase) * p.amp;
      p.dx = p.x - prevX;

      if (pc.x >= p.x && pc.x <= p.x + p.w && pc.y >= p.y && pc.y <= p.y + p.h) {
        player.x += p.dx;
      }
    }
  }

  getSolidRects() {
    const solids = [...this.walls];
    for (const door of this.doors) {
      if (door.openAmount < 0.72) solids.push(door);
    }
    for (const b of this.barriers) solids.push(b);
    for (const sw of this.slidingWalls) solids.push(sw);

    // Approximate rotating arm endpoints as solid blocks along its length
    for (const rot of this.rotators) {
      const steps = 6;
      for (let i = -steps; i <= steps; i++) {
        const dist = (i / steps) * (rot.radius - 6);
        const rx = rot.cx + Math.cos(rot.angle) * dist;
        const ry = rot.cy + Math.sin(rot.angle) * dist;
        const s = rot.thickness;
        solids.push({ x: rx - s / 2, y: ry - s / 2, w: s, h: s });
      }
    }

    for (const p of this.props) {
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

  isInExit(x, y) {
    const e = this.exitZone;
    return x >= e.x && x <= e.x + e.w && y >= e.y && y <= e.y + e.h;
  }

  getInteractiveNear(_player) {
    return null;
  }

  render(renderer) {
    const { ctx } = renderer;

    this.drawFloors(ctx);
    this.drawPlatforms(ctx);
    this.drawSafeZones(ctx);
    this.drawPatrolZones(ctx);
    this.drawExitZone(ctx);
    this.drawProps(ctx);
    this.drawDynamicTracks(ctx);
    this.drawBarriers(ctx);
    this.drawSlidingWalls(ctx);
    this.drawRotators(ctx);
    this.drawDoors(ctx);
    this.drawWalls(ctx);
    this.drawRoomLabels(ctx);
  }

  drawFloors(ctx) {
    for (const room of this.rooms) {
      ctx.fillStyle = room.floor;
      ctx.fillRect(room.x, room.y, room.w, room.h);
      ctx.fillStyle = room.tile;
      const s = room.tileSize;
      for (let y = room.y; y < room.y + room.h; y += s) {
        for (let x = room.x; x < room.x + room.w; x += s) {
          if ((((x - room.x) / s) + ((y - room.y) / s)) % 2 === 0) {
            ctx.fillRect(x, y, Math.min(s, room.x + room.w - x), Math.min(s, room.y + room.h - y));
          }
        }
      }
      if (room.restricted) {
        ctx.save();
        ctx.strokeStyle = room.accent || '#ef4444';
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 4;
        ctx.strokeRect(room.x + 4, room.y + 4, room.w - 8, room.h - 8);
        ctx.restore();
      }
    }
  }

  drawPlatforms(ctx) {
    for (const p of this.platforms) {
      // Recessed rail track
      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(p.baseX - p.amp, p.y + p.h / 2 - 4, p.w + p.amp * 2, 8);

      // Moving platform surface
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(224, 242, 254, 0.7)';
      ctx.font = '700 9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('« PLATFORM »', p.x + p.w / 2, p.y + p.h / 2);
      ctx.restore();
    }
  }

  drawSafeZones(ctx) {
    for (const sz of this.safeZones) {
      ctx.save();
      ctx.fillStyle = 'rgba(34, 197, 94, 0.10)';
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.6)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.roundRect(sz.x, sz.y, sz.w, sz.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#86efac';
      ctx.font = '700 9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sz.label, sz.x + sz.w / 2, sz.y + sz.h / 2);
      ctx.restore();
    }
  }

  drawPatrolZones(ctx) {
    for (const zone of this.patrolZones) {
      ctx.save();
      ctx.strokeStyle = zone.color;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -this.time * 18;
      ctx.beginPath();
      ctx.moveTo(zone.points[0].x, zone.points[0].y);
      for (let i = 1; i < zone.points.length; i++) ctx.lineTo(zone.points[i].x, zone.points[i].y);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawDynamicTracks(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    for (const b of this.barriers) {
      ctx.beginPath();
      ctx.moveTo(b.x + b.w / 2, b.baseY - b.amp);
      ctx.lineTo(b.x + b.w / 2, b.baseY + b.amp + b.h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    for (const sw of this.slidingWalls) {
      ctx.beginPath();
      ctx.moveTo(sw.baseX - sw.amp, sw.y + sw.h / 2);
      ctx.lineTo(sw.baseX + sw.amp + sw.w, sw.y + sw.h / 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBarriers(ctx) {
    for (const b of this.barriers) {
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.fillRect(b.x + 5, b.y + 8, 6, b.h - 16);
      ctx.restore();
    }
  }

  drawSlidingWalls(ctx) {
    for (const sw of this.slidingWalls) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(sw.x + 3, sw.y + 4, sw.w, sw.h);

      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sw.x, sw.y, sw.w, sw.h, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawRotators(ctx) {
    for (const rot of this.rotators) {
      ctx.save();
      // Sweep boundary ring
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(rot.cx, rot.cy, rot.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rotating bar
      ctx.translate(rot.cx, rot.cy);
      ctx.rotate(rot.angle);
      ctx.fillStyle = '#b91c1c';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-rot.radius, -rot.thickness / 2, rot.radius * 2, rot.thickness, 6);
      ctx.fill();
      ctx.stroke();

      // Center hub
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawExitZone(ctx) {
    const e = this.exitZone;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
    ctx.save();
    ctx.fillStyle = `rgba(34, 197, 94, ${0.2 + pulse * 0.15})`;
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(e.x, e.y, e.w, e.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dcfce7';
    ctx.font = '800 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', e.x + e.w / 2, e.y + e.h / 2 - 6);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('→', e.x + e.w / 2, e.y + e.h / 2 + 12);
    ctx.restore();
  }

  drawProps(ctx) {
    for (const prop of this.props) {
      ctx.save();
      if (prop.type === 'plant') {
        ctx.fillStyle = '#b45309';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(prop.x, prop.y, prop.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y, prop.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.type === 'crate') {
        ctx.fillStyle = '#92400e';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
        ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
      } else if (prop.type === 'server') {
        ctx.fillStyle = '#111827';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 2;
        ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
        ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = Math.sin(this.time * 5 + i) > 0 ? '#22c55e' : '#1f2937';
          ctx.fillRect(prop.x + 8 + i * 9, prop.y + 10, 5, 5);
        }
      }
      ctx.restore();
    }
  }

  drawDoors(ctx) {
    for (const door of this.doors) {
      ctx.save();
      const baseColor = door.checkpoint ? '#38bdf8' : door.openAmount > 0.5 ? '#22c55e' : '#ef4444';
      const slide = door.openAmount * 0.9;
      const half = door.h / 2;
      const panelH = half * (1 - slide);
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.fillRect(door.x, door.y, door.w, panelH);
      ctx.strokeRect(door.x, door.y, door.w, panelH);
      ctx.fillRect(door.x, door.y + door.h - panelH, door.w, panelH);
      ctx.strokeRect(door.x, door.y + door.h - panelH, door.w, panelH);
      ctx.fillStyle = baseColor;
      ctx.fillRect(door.x - 3, door.y, 3, 6);
      ctx.fillRect(door.x - 3, door.y + door.h - 6, 3, 6);

      // Floor scanner glow for checkpoint door
      if (door.checkpoint) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.fillRect(door.x - 18, door.y, 46, door.h);
      }
      ctx.restore();
    }
  }

  drawWalls(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    for (const w of this.walls) ctx.fillRect(w.x + 3, w.y + 4, w.w, w.h);
    for (const w of this.walls) {
      ctx.fillStyle = '#1b2232';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = '#2d374e';
      ctx.fillRect(w.x + 2, w.y + 2, Math.max(0, w.w - 4), Math.max(0, w.h - 5));
      ctx.strokeStyle = '#0b0f19';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }
  }

  drawRoomLabels(ctx) {
    ctx.save();
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (const room of this.rooms) {
      ctx.fillStyle = room.restricted ? 'rgba(248, 113, 113, 0.85)' : 'rgba(203, 213, 225, 0.65)';
      ctx.fillText(room.name, room.x + 10, room.y + 10);
    }
    ctx.restore();
  }
}
