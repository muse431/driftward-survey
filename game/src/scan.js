// scan.js — the survey pulse: fly close, the ring goes out, and the site's
// trait card is revealed before you commit fuel to a survey. One job: reveal.

import { TRAITS } from './planets.js';

// A site is scannable when the ship is inside its scan lane.
export const SCAN_RANGE = 150;
export const PULSE_DURATION_MS = 1600;

export function createScanner() {
  return {
    pulses: [], // {x, y, start, maxR}
    revealed: new Set(), // site ids whose trait card is open
  };
}

// One tick: for the nearest unscanned site in range, start a pulse and reveal
// its card the moment the ring reaches it.
export function scanTick(scanner, ship, sites, now) {
  for (const site of sites) {
    if (scanner.revealed.has(site.id)) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y) - site.r;
    if (d <= SCAN_RANGE) {
      scanner.revealed.add(site.id);
      scanner.pulses.push({ x: site.x, y: site.y, start: now, maxR: site.r + SCAN_RANGE });
      return site; // newly revealed this tick
    }
  }
  return null;
}

// Re-fire a pulse around an already-revealed site (used by the scan shot so
// the ring is always visible, and as a manual re-ping).
export function reping(scanner, site, now) {
  scanner.pulses.push({ x: site.x, y: site.y, start: now, maxR: site.r + SCAN_RANGE });
}

// Drop finished pulses.
export function prunePulses(scanner, now) {
  scanner.pulses = scanner.pulses.filter((p) => now - p.start < PULSE_DURATION_MS);
}

// Draw every live pulse: an expanding ring, bright at the front, fading behind.
export function drawPulses(ctx, scanner, camX, camY, now) {
  for (const p of scanner.pulses) {
    const age = now - p.start;
    if (age < 0 || age >= PULSE_DURATION_MS) continue;
    const t = age / PULSE_DURATION_MS;
    const r = 12 + (p.maxR - 12) * t;
    const alpha = 1 - t * 0.85;
    const x = p.x - camX;
    const y = p.y - camY;
    ctx.strokeStyle = `rgba(143, 216, 255, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(143, 216, 255, ${(alpha * 0.45).toFixed(3)})`;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.96, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The trait card drawn beside a revealed site: name, trait, and the survey hint.
export function drawTraitCard(ctx, site, camX, camY) {
  const trait = siteTrait(site);
  const x = site.x - camX;
  const y = site.y - camY;
  const w = 230;
  const h = 64;
  // Anchor the card to the right of the site, or the left if it would run off.
  let bx = x + site.r + 18;
  if (bx + w > 920) bx = x - site.r - 18 - w;
  const by = Math.max(10, Math.min(800 - h - 10, y - h / 2));
  ctx.save();
  ctx.fillStyle = 'rgba(7, 13, 26, 0.92)';
  ctx.strokeStyle = trait.color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, 5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 8, y - by);
  ctx.lineTo(bx, y - by - 6);
  ctx.lineTo(bx, y - by + 6);
  ctx.closePath();
  ctx.fillStyle = trait.color;
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eaf4ff';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText(site.name, bx + 12, by + 20);
  ctx.fillStyle = trait.color;
  ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
  ctx.fillText(trait.label, bx + 12, by + 38);
  ctx.fillStyle = '#b9cfe2';
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.fillText(trait.hint, bx + 12, by + 54);
  ctx.restore();
}

function siteTrait(site) {
  return TRAITS[site.trait];
}
