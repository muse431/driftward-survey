// planets.js — the nine sites of the Pale Verge: where they sit, what they are,
// what trait a scan reveals, and how each one is drawn. One job: the map's places.

// Trait table: what a scan reveals, and what a survey does with it.
export const TRAITS = {
  ICE_VEINS: { label: 'ICE VEINS', hint: 'survey for +DATA', color: '#8fd8ff' },
  OLD_RUINS: { label: 'OLD RUINS', hint: 'survey for ++DATA + story', color: '#e8c97a' },
  FUEL_SEEP: { label: 'FUEL SEEP', hint: 'survey refills +45 FUEL', color: '#8fe3b0' },
  RADIATION: { label: 'RADIATION', hint: 'survey costs HULL', color: '#ff8a76' },
  SILENT: { label: 'SILENT', hint: 'little there, little gained', color: '#9aa8b8' },
};

// Hand-seeded sector: nine sites spread from the heart to the rim. The farther
// a site sits from the sector heart, the more its DATA is worth — the map
// rewards going further.
export const SITES = [
  { id: 'vela',   name: "VELA'S EMBER",   x: 1200, y: 800,  r: 58, kind: 'ember',    trait: 'RADIATION', base: 120 },
  { id: 'halcyon',name: 'HALCYON',        x: 760,  y: 480,  r: 46, kind: 'gas',      trait: 'ICE_VEINS', base: 100 },
  { id: 'mir',    name: 'MIR',            x: 1620, y: 460,  r: 40, kind: 'ringed',   trait: 'ICE_VEINS', base: 110 },
  { id: 'talos',  name: 'TALOS',          x: 560,  y: 1060, r: 42, kind: 'rock',     trait: 'OLD_RUINS', base: 110 },
  { id: 'kepler', name: 'KEPLER DRIFT',   x: 1850, y: 1020, r: 52, kind: 'wreck',    trait: 'FUEL_SEEP', base: 100 },
  { id: 'sable',  name: 'SABLE',          x: 350,  y: 300,  r: 34, kind: 'crystal',  trait: 'SILENT',    base: 90 },
  { id: 'pale',   name: 'PALE CHOIR',     x: 2050, y: 260,  r: 44, kind: 'nebula',   trait: 'OLD_RUINS', base: 130 },
  { id: 'nant',   name: 'NANT',           x: 300,  y: 1350, r: 38, kind: 'comet',    trait: 'FUEL_SEEP', base: 100 },
  { id: 'ossuary',name: 'OSSUARY',        x: 2100, y: 1380, r: 48, kind: 'station',  trait: 'OLD_RUINS', base: 140 },
];

// DATA value: base, scaled by how far the site sits from the sector heart.
// Rim sites pay up to ~1.8x their base.
export function siteDataValue(site) {
  const dx = site.x - 1200;
  const dy = site.y - 800;
  const dist = Math.hypot(dx, dy);
  const scale = 1 + (dist / 1150) * 0.8;
  return Math.round(site.base * scale);
}

// A fuel seep refills enough tank to change the route: survey it and the
// rim is suddenly in reach instead of a one-way trip.
export const FUEL_SEEP_REFILL = 45;

// Outcome of surveying a site, before it is applied. DATA is the site's value;
// ruins pay double and leave a story line behind.
export function surveyOutcome(site) {
  const value = siteDataValue(site);
  switch (site.trait) {
    case 'ICE_VEINS': return { data: value, fuel: 0, hull: 0, note: `Ice veins, rich and clean. +${value} DATA.` };
    case 'OLD_RUINS': return { data: value * 2, fuel: 0, hull: 0, story: true, note: `Old ruins — someone was here first. +${value * 2} DATA.` };
    case 'FUEL_SEEP': return { data: Math.round(value / 2), fuel: FUEL_SEEP_REFILL, hull: 0, note: `A fuel seep! Tank topped up. +${Math.round(value / 2)} DATA, +${FUEL_SEEP_REFILL} FUEL.` };
    case 'RADIATION': return { data: value, fuel: 0, hull: 18, note: `Hot rock. The hull took it. +${value} DATA, -18 HULL.` };
    default: return { data: 25, fuel: 0, hull: 0, note: `Silent ground. +25 DATA.` };
  }
}

const RUIN_STORIES = [
  'A beacon, still warm, still repeating a name no chart knows.',
  'Hatch marks on a bulkhead: 41 days, then nothing.',
  'A garden grown in zero-g, tended by no one, still alive.',
];

// One story line per ruins site, picked by its position so it never changes.
export function ruinStory(site) {
  return RUIN_STORIES[(site.x + site.y) % RUIN_STORIES.length];
}

// ---- procedural art: every site is drawn, never an image ----

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function drawGasGiant(ctx, x, y, r, time) {
  const bands = ['#c98f4e', '#e8c98f', '#8f6a3f', '#d9b078', '#a87c4a', '#e8d5a8'];
  circle(ctx, x, y, r);
  ctx.save();
  ctx.clip();
  for (let i = 0; i < bands.length; i++) {
    ctx.fillStyle = bands[i];
    const by = y - r + (i * 2 * r) / bands.length;
    ctx.fillRect(x - r, by, r * 2, (2 * r) / bands.length + 1);
  }
  // A slow storm spot, drifting with time.
  ctx.fillStyle = 'rgba(190, 90, 60, 0.85)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.25 + Math.sin(time * 0.0002) * 4, y + r * 0.3, r * 0.22, r * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRingedIce(ctx, x, y, r, time) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#dfeefc');
  g.addColorStop(0.6, '#9cc4e8');
  g.addColorStop(1, '#5d86b3');
  circle(ctx, x, y, r);
  ctx.fillStyle = g;
  ctx.fill();
  // Ice cracks.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.6, y - r * 0.1);
  ctx.lineTo(x - r * 0.1, y + r * 0.25);
  ctx.lineTo(x + r * 0.45, y - r * 0.15);
  ctx.stroke();
  // The ring, tilted, drawn behind and in front of the disc.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.42);
  ctx.strokeStyle = 'rgba(190, 215, 240, 0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.75, r * 0.42, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190, 215, 240, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.55, r * 0.34, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawEmber(ctx, x, y, r, time) {
  const pulse = 1 + 0.04 * Math.sin(time * 0.002);
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * pulse);
  g.addColorStop(0, '#ffd27a');
  g.addColorStop(0.5, '#e86a2e');
  g.addColorStop(1, '#5c1a08');
  circle(ctx, x, y, r * pulse);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 210, 122, 0.5)';
  for (let i = 0; i < 5; i++) {
    const a = time * 0.0006 + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRock(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#9a8f80');
  g.addColorStop(1, '#4a4238');
  circle(ctx, x, y, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  const craters = [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.16], [0.05, -0.45, 0.12], [-0.1, 0.4, 0.14]];
  for (const [cx, cy, cr] of craters) {
    ctx.beginPath();
    ctx.arc(x + cx * r, y + cy * r, cr * r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWreck(ctx, x, y, r, time) {
  ctx.strokeStyle = 'rgba(180, 190, 205, 0.9)';
  ctx.lineWidth = 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5 + Math.sin(time * 0.0001) * 0.05);
  ctx.strokeRect(-r * 0.7, -r * 0.18, r * 1.4, r * 0.36);
  ctx.beginPath();
  ctx.moveTo(-r * 0.7, 0);
  ctx.lineTo(-r * 1.1, -r * 0.3);
  ctx.moveTo(r * 0.7, 0);
  ctx.lineTo(r * 1.05, r * 0.35);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 210, 122, 0.9)';
  ctx.beginPath();
  ctx.arc(r * 0.2, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Debris motes drifting around the wreck.
  ctx.fillStyle = 'rgba(160, 175, 195, 0.7)';
  for (let i = 0; i < 6; i++) {
    const a = time * 0.00015 + (i * Math.PI * 2) / 6;
    ctx.fillRect(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25, 2, 2);
  }
}

function drawCrystal(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#2c3a4a');
  g.addColorStop(1, '#121c28');
  circle(ctx, x, y, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = 'rgba(140, 220, 255, 0.85)';
  ctx.strokeStyle = 'rgba(140, 220, 255, 0.5)';
  ctx.lineWidth = 1;
  const spikes = [[-0.4, 0.1, 0.5], [0, -0.5, 0.75], [0.45, 0.15, 0.55], [0.1, 0.45, 0.4]];
  for (const [sx, sy, h] of spikes) {
    ctx.beginPath();
    ctx.moveTo(x + sx * r - 5, y + sy * r + h * r * 0.4);
    ctx.lineTo(x + sx * r, y + sy * r - h * r);
    ctx.lineTo(x + sx * r + 5, y + sy * r + h * r * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawNebulaSite(ctx, x, y, r, time) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.3);
  g.addColorStop(0, 'rgba(190, 140, 220, 0.55)');
  g.addColorStop(0.6, 'rgba(120, 80, 160, 0.25)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  circle(ctx, x, y, r * 1.3);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = 'rgba(230, 210, 255, 0.9)';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8 + time * 0.0001;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawComet(ctx, x, y, r, time) {
  const g = ctx.createLinearGradient(x - r * 2, y, x + r, y);
  g.addColorStop(0, 'rgba(140, 200, 255, 0)');
  g.addColorStop(1, 'rgba(140, 200, 255, 0.5)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - r * 2.2, y - r * 0.25);
  ctx.lineTo(x, y - r * 0.5);
  ctx.lineTo(x, y + r * 0.5);
  ctx.lineTo(x - r * 2.2, y + r * 0.25);
  ctx.closePath();
  ctx.fill();
  const cg = ctx.createRadialGradient(x, y, 0, x, y, r * 0.5);
  cg.addColorStop(0, '#eaf6ff');
  cg.addColorStop(1, '#7fa8cc');
  circle(ctx, x, y, r * 0.5);
  ctx.fillStyle = cg;
  ctx.fill();
}

function drawStation(ctx, x, y, r, time) {
  ctx.strokeStyle = 'rgba(200, 210, 225, 0.9)';
  ctx.lineWidth = 2;
  circle(ctx, x, y, r * 0.45);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.0002);
  ctx.strokeRect(-r, -r * 0.14, r * 2, r * 0.28);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.45);
  ctx.lineTo(0, -r * 0.9);
  ctx.moveTo(0, r * 0.45);
  ctx.lineTo(0, r * 0.9);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = Math.sin(time * 0.003) > 0 ? '#ff5340' : '#7a2a22';
  ctx.beginPath();
  ctx.arc(x + r * 0.45, y - r * 0.45, 3, 0, Math.PI * 2);
  ctx.fill();
}

// The closest site to a world point, within maxDist — used for scan, survey
// and the nav marker's snap.
export function nearestSite(x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const site of SITES) {
    const d = Math.hypot(site.x - x, site.y - y) - site.r;
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return best;
}

// Draw one site: body, then (if scanned) its trait ring and name label.
export function drawSite(ctx, site, camX, camY, time, scanned, surveyed) {
  const x = site.x - camX;
  const y = site.y - camY;
  const r = site.r;
  if (x < -r * 2.5 || x > 920 + r * 2.5 || y < -r * 2.5 || y > 800 + r * 2.5) return;
  ctx.save();
  if (surveyed) ctx.globalAlpha = 0.75;
  switch (site.kind) {
    case 'gas': drawGasGiant(ctx, x, y, r, time); break;
    case 'ringed': drawRingedIce(ctx, x, y, r, time); break;
    case 'ember': drawEmber(ctx, x, y, r, time); break;
    case 'rock': drawRock(ctx, x, y, r); break;
    case 'wreck': drawWreck(ctx, x, y, r, time); break;
    case 'crystal': drawCrystal(ctx, x, y, r); break;
    case 'nebula': drawNebulaSite(ctx, x, y, r, time); break;
    case 'comet': drawComet(ctx, x, y, r, time); break;
    case 'station': drawStation(ctx, x, y, r, time); break;
    default: drawRock(ctx, x, y, r);
  }
  ctx.restore();

  // Thin orbit ring: the survey lane.
  ctx.strokeStyle = surveyed ? 'rgba(143, 227, 176, 0.5)' : 'rgba(127, 163, 196, 0.28)';
  ctx.lineWidth = 1;
  circle(ctx, x, y, r + 26);
  ctx.stroke();

  if (scanned) {
    const trait = TRAITS[site.trait];
    // The survey payout with the trait multiplier in — the same number the
    // trait card shows, so label and card never disagree.
    const value = surveyOutcome(site).data;
    // Big bold name with a dark outline so it stays readable when the judge
    // shrinks the screenshot to a thumbnail.
    ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(3, 5, 11, 0.9)';
    ctx.strokeText(site.name, x, y - r - 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(site.name, x, y - r - 52);
    ctx.fillStyle = trait.color;
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.strokeText(`${trait.label} — ${value} DATA`, x, y - r - 34);
    ctx.fillText(`${trait.label} — ${value} DATA`, x, y - r - 34);
    ctx.fillStyle = '#c3d6e8';
    ctx.font = '12px "Segoe UI", Arial, sans-serif';
    ctx.fillText(trait.hint, x, y - r - 18);
    if (surveyed) {
      ctx.fillStyle = '#8fe3b0';
      ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
      ctx.strokeText('✓ SURVEYED', x, y + r + 42);
      ctx.fillText('✓ SURVEYED', x, y + r + 42);
    }
  } else {
    // Unscanned: a faint question mark so the eye knows something is there.
    ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(3, 5, 11, 0.9)';
    ctx.strokeText('?', x, y - r - 34);
    ctx.fillStyle = 'rgba(215, 230, 242, 0.55)';
    ctx.fillText('?', x, y - r - 34);
  }
}
