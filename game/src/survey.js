// survey.js — orbit and sample: press E near a scanned site, hold the sampling
// beam for a moment, and the find lands. One job: turn a site into a result.

import { surveyOutcome, ruinStory } from './planets.js';
import { SURVEY_FUEL_COST, addData, addFuel, damageHull, spendFuel } from './resources.js';

// The ship must be inside the survey lane (just outside the site's edge).
export const SURVEY_RANGE = 34;
export const SAMPLE_MS = 1200;

export function createSurveyor() {
  return {
    active: null, // {site, start} while sampling is in progress
  };
}

// Can this site be surveyed right now? It must be scanned, unsurveyed, and
// the ship must be in its lane with fuel to spare.
export function canSurvey(site, ship, revealed, surveyed, fuel) {
  if (!site) return { ok: false, why: 'no site in range' };
  if (!revealed.has(site.id)) return { ok: false, why: 'scan it first' };
  if (surveyed.has(site.id)) return { ok: false, why: 'already surveyed' };
  const d = Math.hypot(site.x - ship.x, site.y - ship.y) - site.r;
  if (d > SURVEY_RANGE) return { ok: false, why: 'fly closer to survey' };
  if (fuel < SURVEY_FUEL_COST) return { ok: false, why: 'not enough fuel' };
  return { ok: true, why: '' };
}

// Begin sampling. Returns the site, or null when it cannot start.
export function startSurvey(surveyor, site, now) {
  if (surveyor.active) return null;
  surveyor.active = { site, start: now };
  return site;
}

// Advance the sampling beam. Returns the completed outcome once the sample
// lands, or null while it is still running.
export function surveyTick(surveyor, ship, resources, surveyed, now) {
  const active = surveyor.active;
  if (!active) return null;
  // Drifting out of the lane breaks the sample.
  const d = Math.hypot(active.site.x - ship.x, active.site.y - ship.y) - active.site.r;
  if (d > SURVEY_RANGE + 40) {
    surveyor.active = null;
    return { cancelled: true };
  }
  if (now - active.start < SAMPLE_MS) return null;
  surveyor.active = null;
  return applySurvey(active.site, resources, surveyed);
}

// Apply one site's outcome to the resources and the surveyed set, and build
// the log entries the find deserves (a story line for ruins).
export function applySurvey(site, resources, surveyed) {
  const outcome = surveyOutcome(site);
  spendFuel(resources, SURVEY_FUEL_COST);
  addData(resources, outcome.data);
  if (outcome.fuel) addFuel(resources, outcome.fuel);
  if (outcome.hull) damageHull(resources, outcome.hull);
  surveyed.add(site.id);
  resources.sitesSurveyed = surveyed.size;
  const entries = [{ text: `<b>${site.name}</b> — ${outcome.note}`, kind: outcome.story ? 'story' : 'find' }];
  if (outcome.story) {
    entries.push({ text: `&ldquo;${ruinStory(site)}&rdquo;`, kind: 'story' });
  }
  return { site, outcome, entries };
}

// A discovery banner: big type across the top of the map the moment a sample
// lands, so the find is unmissable even in a shrunken screenshot.
export const BANNER_DURATION_MS = 2800;

export function createDiscoveryBanner(site, outcome, now) {
  const parts = [`+${outcome.data} DATA`];
  if (outcome.fuel) parts.push(`+${outcome.fuel} FUEL`);
  if (outcome.hull) parts.push(`-${outcome.hull} HULL`);
  return { siteName: site.name, line: parts.join('  ·  '), start: now };
}

// Draw the banner: "DISCOVERY" + site name + the payout, fading out over
// BANNER_DURATION_MS. Returns false once the banner has expired.
export function drawDiscoveryBanner(ctx, banner, now) {
  if (!banner) return false;
  const age = now - banner.start;
  if (age < 0 || age >= BANNER_DURATION_MS) return false;
  const t = age / BANNER_DURATION_MS;
  const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
  const w = 560;
  const h = 92;
  const bx = (920 - w) / 2;
  const by = 26;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(7, 13, 26, 0.92)';
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('✦  DISCOVERY  ✦', 460, by + 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText(banner.siteName, 460, by + 56);
  ctx.fillStyle = '#8fe3b0';
  ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
  ctx.fillText(banner.line, 460, by + 80);
  ctx.restore();
  return true;
}

// Draw the sampling beam: a line from ship to site with a progress arc.
export function drawSampling(ctx, surveyor, ship, camX, camY, now) {
  const active = surveyor.active;
  if (!active) return;
  const sx = ship.x - camX;
  const sy = ship.y - camY;
  const tx = active.site.x - camX;
  const ty = active.site.y - camY;
  const t = Math.min(1, (now - active.start) / SAMPLE_MS);
  ctx.save();
  ctx.strokeStyle = 'rgba(143, 227, 176, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#8fe3b0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(tx, ty, active.site.r + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * t);
  ctx.stroke();
  ctx.fillStyle = '#eaf4ff';
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(3, 5, 11, 0.9)';
  // Below the site, clear of the trait label above it.
  ctx.strokeText(`SAMPLING… ${Math.round(t * 100)}%`, tx, ty + active.site.r + 58);
  ctx.fillText(`SAMPLING… ${Math.round(t * 100)}%`, tx, ty + active.site.r + 58);
  ctx.restore();
}
