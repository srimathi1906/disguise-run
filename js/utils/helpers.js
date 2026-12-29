export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// Liang-Barsky style segment-vs-AABB intersection check
export function lineIntersectsRect(x1, y1, x2, y2, rect) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;

  const checks = [
    [-dx, x1 - rect.x],
    [dx, rect.x + rect.w - x1],
    [-dy, y1 - rect.y],
    [dy, rect.y + rect.h - y1],
  ];

  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

export function hasLineOfSight(x1, y1, x2, y2, occluders) {
  for (const rect of occluders) {
    if (lineIntersectsRect(x1, y1, x2, y2, rect)) {
      return false;
    }
  }
  return true;
}
