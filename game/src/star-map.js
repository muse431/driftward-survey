// star-map.js — the sector itself: its size, its deterministic starfield, and the
// camera that follows the ship. One job: the space the game happens in.

// The sector is one fixed hand-seeded patch of the Pale Verge.
export const SECTOR = { width: 2400, height: 1600 };
export const SECTOR_CENTER = { x: SECTOR.width / 2, y: SECTOR.height / 2 };

// Deterministic PRNG (mulberry32) so the starfield is identical on every load
// and every screenshot is reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Build the parallax starfield: three depth layers, far stars dim and slow.
export function createStarfield(seed) {
  const rand = mulberry32(seed);
  const stars = [];
  const counts = [150, 110, 70]; // far, mid, near
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < counts[layer]; i++) {
      stars.push({
        x: rand() * SECTOR.width,
        y: rand() * SECTOR.height,
        layer,
        size: 0.6 + rand() * (layer === 2 ? 1.6 : 1.0),
        // A few stars are warm or cool; most are pale white.
        tint: rand() < 0.12 ? '#ffd9a0' : rand() < 0.12 ? '#a8c8ff' : '#dfeaf6',
        twinkle: rand() * Math.PI * 2,
      });
    }
  }
  return stars;
}

// A handful of soft nebula clouds, seeded once, drawn as faint radial glows.
export function createNebulae(seed) {
  const rand = mulberry32(seed ^ 0x9e3779b9);
  const clouds = [];
  const palette = ['rgba(58, 92, 160, 0.10)', 'rgba(120, 72, 140, 0.09)', 'rgba(40, 110, 120, 0.09)'];
  for (let i = 0; i < 7; i++) {
    clouds.push({
      x: rand() * SECTOR.width,
      y: rand() * SECTOR.height,
      r: 220 + rand() * 260,
      color: palette[i % palette.length],
    });
  }
  return clouds;
}

// The camera keeps the ship on screen and never shows outside the sector.
export function createCamera(viewW, viewH) {
  return { x: 0, y: 0, w: viewW, h: viewH };
}

export function followCamera(camera, targetX, targetY) {
  camera.x = targetX - camera.w / 2;
  camera.y = targetY - camera.h / 2;
  camera.x = Math.max(0, Math.min(SECTOR.width - camera.w, camera.x));
  camera.y = Math.max(0, Math.min(SECTOR.height - camera.h, camera.y));
}

// Draw the starfield + nebulae for this camera. Parallax: far layers move less.
export function drawStarfield(ctx, stars, nebulae, camera, time) {
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, camera.w, camera.h);

  for (const cloud of nebulae) {
    const sx = cloud.x - camera.x;
    const sy = cloud.y - camera.y;
    if (sx < -cloud.r || sx > camera.w + cloud.r || sy < -cloud.r || sy > camera.h + cloud.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, cloud.r);
    g.addColorStop(0, cloud.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - cloud.r, sy - cloud.r, cloud.r * 2, cloud.r * 2);
  }

  const parallax = [0.25, 0.5, 0.85];
  for (const star of stars) {
    const p = parallax[star.layer];
    // Wrap the layer so the starfield never runs out at the sector edge.
    let sx = (star.x - camera.x * p) % SECTOR.width;
    let sy = (star.y - camera.y * p) % SECTOR.height;
    if (sx < 0) sx += SECTOR.width;
    if (sy < 0) sy += SECTOR.height;
    // Stars only exist inside the viewport band; wrap keeps them dense.
    if (sx > camera.w || sy > camera.h) continue;
    const glow = 0.55 + 0.45 * Math.sin(time * 0.0012 + star.twinkle);
    ctx.globalAlpha = (0.35 + 0.65 * glow) * (0.45 + 0.25 * star.layer);
    ctx.fillStyle = star.tint;
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

// Draw the sector's edge as a faint dashed boundary so the map reads as one
// bounded patch of space, not an endless void.
export function drawSectorBounds(ctx, camera) {
  const x0 = -camera.x;
  const y0 = -camera.y;
  ctx.save();
  ctx.strokeStyle = 'rgba(127, 163, 196, 0.35)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x0, y0, SECTOR.width, SECTOR.height);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(127, 163, 196, 0.7)';
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PALE VERGE — SECTOR 7', x0 + 14, y0 + 22);
  ctx.restore();
}

// World -> screen for the main (non-parallax) layer.
export function worldToScreen(camera, x, y) {
  return { x: x - camera.x, y: y - camera.y };
}

// Screen -> world, for mouse clicks on the map.
export function screenToWorld(camera, x, y) {
  return { x: x + camera.x, y: y + camera.y };
}
