// The beam: one ray from the heart that bounces off mirrors, lights every
// lantern it passes through, and dies burning the first shade it touches.
//
// A mirror is a short line at +45 or -45 degrees. A ray hitting it reflects
// across the mirror's line: d' = 2 (d.m) m - d, where m is the mirror's unit
// direction. The trace returns the polyline to draw, which lanterns it lit
// and which shade (if any) it burned, so the world can score them.

/** Where a ray (origin + t*dir, t >= 0) meets a segment, or null. */
function raySegment(origin, dir, a, b) {
  const ex = b.x - a.x;
  const ey = b.y - a.y;
  const denom = dir.x * ey - dir.y * ex;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((a.x - origin.x) * ey - (a.y - origin.y) * ex) / denom;
  const u = ((a.x - origin.x) * dir.y - (a.y - origin.y) * dir.x) / denom;
  if (t < 0.001 || u < 0 || u > 1) return null;
  return { t, x: origin.x + dir.x * t, y: origin.y + dir.y * t };
}

/** Distance from a point to a segment (for the lantern pass-through test). */
function pointSegmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

/** Where a ray meets a circle (a shade), or null. */
function rayCircle(origin, dir, c, r) {
  const ox = c.x - origin.x;
  const oy = c.y - origin.y;
  const along = ox * dir.x + oy * dir.y;
  if (along < 0) return null;
  const closestSq = ox * ox + oy * oy - along * along;
  if (closestSq > r * r) return null;
  const t = along - Math.sqrt(Math.max(0, r * r - closestSq));
  if (t < 0.001) return null;
  return { t, x: origin.x + dir.x * t, y: origin.y + dir.y * t };
}

export const MAX_BOUNCES = 14;

/**
 * Trace the beam through the world. `world` carries heart, mirrors (each with
 * x, y and angle), lanterns (x, y, radius, lit) and shades (x, y, radius).
 * Returns { points, litIds, burnedId }: the polyline from the heart, the ids
 * of lanterns the beam passed through, and the id of the shade it burned.
 */
export function traceBeam(world) {
  const points = [{ x: world.heart.x + 14, y: world.heart.y }];
  let dir = { x: 1, y: 0 };
  let origin = points[0];
  const litIds = [];
  let burnedId = null;

  for (let bounce = 0; bounce < MAX_BOUNCES; bounce++) {
    // Nearest mirror hit along the ray.
    let bestMirror = null;
    let bestHit = null;
    for (const m of world.mirrors) {
      const ang = m.angle;
      const mx = Math.cos(ang);
      const my = Math.sin(ang);
      const a = { x: m.x - mx * m.halfLen, y: m.y - my * m.halfLen };
      const b = { x: m.x + mx * m.halfLen, y: m.y + my * m.halfLen };
      const hit = raySegment(origin, dir, a, b);
      if (hit && (!bestHit || hit.t < bestHit.t)) {
        bestHit = hit;
        bestMirror = m;
      }
    }

    // Nearest shade hit: a shade swallows the beam.
    let bestShade = null;
    let bestShadeHit = null;
    for (const s of world.shades) {
      const hit = rayCircle(origin, dir, s, s.radius);
      if (hit && (!bestShadeHit || hit.t < bestShadeHit.t)) {
        bestShadeHit = hit;
        bestShade = s;
      }
    }

    // The field's walls end the beam.
    const wallT = wallDistance(origin, dir, world.bounds);

    const mirrorT = bestHit ? bestHit.t : Infinity;
    const shadeT = bestShadeHit ? bestShadeHit.t : Infinity;
    const endT = Math.min(mirrorT, shadeT, wallT);

    const end = { x: origin.x + dir.x * endT, y: origin.y + dir.y * endT };
    points.push(end);
    for (const lan of world.lanterns) {
      if (!lan.lit && pointSegmentDistance(lan.x, lan.y, origin.x, origin.y, end.x, end.y) <= lan.radius) {
        litIds.push(lan.id);
      }
    }

    if (shadeT <= mirrorT && shadeT <= wallT) {
      burnedId = bestShade.id;
      break;
    }
    if (mirrorT <= wallT) {
      const ang = bestMirror.angle;
      const mx = Math.cos(ang);
      const my = Math.sin(ang);
      const dot = dir.x * mx + dir.y * my;
      dir = { x: 2 * dot * mx - dir.x, y: 2 * dot * my - dir.y };
      origin = { x: bestHit.x + dir.x * 0.5, y: bestHit.y + dir.y * 0.5 };
      continue;
    }
    break; // the beam left through a wall
  }

  return { points, litIds, burnedId };
}

/** Distance along the ray to the nearest field wall. */
function wallDistance(origin, dir, bounds) {
  let t = Infinity;
  if (dir.x > 1e-9) t = Math.min(t, (bounds.right - origin.x) / dir.x);
  if (dir.x < -1e-9) t = Math.min(t, (bounds.left - origin.x) / dir.x);
  if (dir.y > 1e-9) t = Math.min(t, (bounds.bottom - origin.y) / dir.y);
  if (dir.y < -1e-9) t = Math.min(t, (bounds.top - origin.y) / dir.y);
  return t === Infinity ? 10000 : t;
}
