// Level 1: Low-Hazard Training Room (960 x 540)
// Left-to-right layout teaching disguise switching for all 3 guard types.

export class FacilityMap {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.wallThickness = 14;
    this.time = 0;

    this.rooms = [
      {
        id: 'start',
        name: '1. START BAY',
        x: 14,
        y: 14,
        w: 196,
        h: 512,
        floor: '#323b4e',
        tile: '#3a455c',
        tileSize: 32,
        restricted: false,
        allowedDisguises: ['guard', 'maintenance', 'office'],
      },
      {
        id: 'office_zone',
        name: '2. OFFICE WING',
        x: 224,
        y: 14,
        w: 224,
        h: 512,
        floor: '#2f3849',
        tile: '#374257',
        tileSize: 30,
        restricted: false,
        allowedDisguises: ['office', 'guard'],
      },
      {
        id: 'maint_zone',
        name: '3. MAINTENANCE BAY',
        x: 462,
        y: 14,
        w: 224,
        h: 512,
        floor: '#2b3342',
        tile: '#343e52',
        tileSize: 28,
        restricted: false,
        allowedDisguises: ['maintenance', 'guard'],
      },
      {
        id: 'security_zone',
        name: '4. SECURITY EXIT',
        x: 700,
        y: 14,
        w: 246,
        h: 512,
        floor: '#232938',
        tile: '#2b3345',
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

      // Divider 1 (Start -> Office Wing, x = 210) with wide central doorway y = 210..330
      { x: 210, y: 14, w: t, h: 196 },
      { x: 210, y: 330, w: t, h: 196 },

      // Divider 2 (Office -> Maintenance, x = 448) with doorway y = 210..330
      { x: 448, y: 14, w: t, h: 196 },
      { x: 448, y: 330, w: t, h: 196 },

      // Divider 3 (Maintenance -> Security Exit, x = 686) with doorway y = 210..330
      { x: 686, y: 14, w: t, h: 196 },
      { x: 686, y: 330, w: t, h: 196 },
    ];

    // Sliding doorways between zones (open automatically on approach in training room)
    this.doors = [
      { x: 212, y: 210, w: 10, h: 120, orientation: 'v', restricted: false, openAmount: 0 },
      { x: 450, y: 210, w: 10, h: 120, orientation: 'v', restricted: false, openAmount: 0 },
      { x: 688, y: 210, w: 10, h: 120, orientation: 'v', restricted: false, checkpoint: true, openAmount: 0 },
    ];

    // Clearly marked SAFE switching alcoves (out of guard sightlines)
    this.safeZones = [
      { x: 48, y: 420, w: 130, h: 74, label: 'SAFE SWITCH' },
      { x: 266, y: 420, w: 140, h: 74, label: 'SAFE: PRESS [2]' },
      { x: 504, y: 420, w: 140, h: 74, label: 'SAFE: PRESS [1]' },
    ];

    // Straightforward EXIT zone
    this.exitZone = {
      x: 874,
      y: 222,
      w: 56,
      h: 96,
    };

    // Clearly visible patrol routes (one per guard type)
    this.patrolZones = [
      {
        label: 'PATROL A',
        type: 'office_sec',
        color: '#38bdf8',
        points: [
          { x: 336, y: 110 },
          { x: 336, y: 340 },
        ],
      },
      {
        label: 'PATROL B',
        type: 'supervisor',
        color: '#f59e0b',
        points: [
          { x: 574, y: 110 },
          { x: 574, y: 340 },
        ],
      },
      {
        label: 'PATROL C',
        type: 'security',
        color: '#ef4444',
        points: [
          { x: 786, y: 110 },
          { x: 786, y: 340 },
        ],
      },
    ];

    // Lightweight decorative props
    this.props = [
      // Start bay
      { type: 'desk', x: 52, y: 58, w: 118, h: 36, color: '#475569', label: 'BRIEFING' },
      { type: 'plant', x: 44, y: 146, r: 14 },
      { type: 'plant', x: 176, y: 146, r: 14 },

      // Office Wing
      { type: 'desk', x: 256, y: 58, w: 80, h: 32, color: '#6b4f3b', label: 'DESK' },
      { type: 'plant', x: 414, y: 66, r: 14 },

      // Maintenance Bay
      { type: 'crate', x: 492, y: 54, w: 32, h: 32 },
      { type: 'crate', x: 530, y: 58, w: 28, h: 28 },
      { type: 'server', x: 604, y: 54, w: 50, h: 26 },

      // Security Exit Zone
      { type: 'console', x: 742, y: 52, w: 120, h: 28 },
      { type: 'plant', x: 896, y: 468, r: 14 },
    ];
  }

  update(dt, player) {
    this.time += dt;

    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;

    for (const door of this.doors) {
      const dx = px - (door.x + door.w / 2);
      const dy = py - (door.y + door.h / 2);
      const dist = Math.hypot(dx, dy);
      const target = dist < 85 ? 1 : 0;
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

  getInteractiveNear(player) {
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    if (Math.hypot(px - 111, py - 76) < 58) {
      return {
        label: 'READ BRIEFING',
        message: 'Match disguise to each guard: [3] Office, [2] Maint, [1] Guard!',
      };
    }
    return null;
  }

  render(renderer) {
    const { ctx } = renderer;

    this.drawFloors(ctx);
    this.drawSafeZones(ctx);
    this.drawPatrolZones(ctx);
    this.drawExitZone(ctx);
    this.drawProps(ctx);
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
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 4;
        ctx.strokeRect(room.x + 4, room.y + 4, room.w - 8, room.h - 8);
        ctx.restore();
      }
    }
  }

  drawSafeZones(ctx) {
    for (const sz of this.safeZones) {
      ctx.save();
      ctx.fillStyle = 'rgba(34, 197, 94, 0.10)';
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.roundRect(sz.x, sz.y, sz.w, sz.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = '#86efac';
      ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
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
      ctx.globalAlpha = 0.38;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -this.time * 18;
      ctx.beginPath();
      ctx.moveTo(zone.points[0].x, zone.points[0].y);
      for (let i = 1; i < zone.points.length; i++) {
        ctx.lineTo(zone.points[i].x, zone.points[i].y);
      }
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = zone.color;
      for (const p of zone.points) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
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
    ctx.font = '800 12px ui-monospace, SFMono-Regular, Menlo, monospace';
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
      switch (prop.type) {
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
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            ctx.font = '700 9px ui-monospace, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(prop.label, prop.x + prop.w / 2, prop.y + prop.h / 2);
          }
          break;
        case 'plant':
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.arc(prop.x + 3, prop.y + 4, prop.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#b45309';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(prop.x, prop.y, prop.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#22c55e';
          for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(
              prop.x + Math.cos(angle) * prop.r * 0.45,
              prop.y + Math.sin(angle) * prop.r * 0.45,
              prop.r * 0.48,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
          break;
        case 'crate':
          this.drawShadowRect(ctx, prop.x, prop.y, prop.w, prop.h, 3);
          ctx.fillStyle = '#92400e';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          break;
        case 'server':
          this.drawShadowRect(ctx, prop.x, prop.y, prop.w, prop.h, 4);
          ctx.fillStyle = '#111827';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 2;
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          for (let i = 0; i < 4; i++) {
            ctx.fillStyle = Math.sin(this.time * 5 + i) > 0 ? '#22c55e' : '#1f2937';
            ctx.fillRect(prop.x + 8 + i * 9, prop.y + 10, 5, 5);
          }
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
          for (let sx = prop.x + 10; sx < prop.x + prop.w - 16; sx += 26) {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(sx, prop.y + 6, 18, 12);
          }
          break;
      }
      ctx.restore();
    }
  }

  drawDoors(ctx) {
    for (const door of this.doors) {
      ctx.save();
      const baseColor = door.checkpoint ? '#38bdf8' : '#22c55e';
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
      ctx.restore();
    }
  }

  drawWalls(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    for (const w of this.walls) {
      ctx.fillRect(w.x + 3, w.y + 4, w.w, w.h);
    }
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
    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (const room of this.rooms) {
      ctx.fillStyle = room.restricted ? 'rgba(248, 113, 113, 0.85)' : 'rgba(203, 213, 225, 0.65)';
      ctx.fillText(room.name, room.x + 10, room.y + 10);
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
