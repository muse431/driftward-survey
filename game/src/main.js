// main.js — boot and the main loop: input, physics, scan, survey, camera,
// drawing, and the deterministic shot states the screenshots are taken from.
// One job: run the game.

import {
  SECTOR, SECTOR_CENTER, createStarfield, createNebulae,
  createCamera, followCamera, drawStarfield, drawSectorBounds, screenToWorld,
} from './star-map.js';
import { SITES, drawSite, nearestSite, surveyOutcome } from './planets.js';
import { createShip, updateShip, drawShip } from './ship.js';
import { createScanner, scanTick, reping, prunePulses, drawPulses, drawTraitCard, SCAN_RANGE } from './scan.js';
import { createSurveyor, canSurvey, startSurvey, surveyTick, drawSampling, createDiscoveryBanner, drawDiscoveryBanner, SURVEY_RANGE } from './survey.js';
import { createResources, FUEL_BURN_PER_SECOND, SURVEY_FUEL_COST, isRunOver } from './resources.js';
import { createLog, addLogEntry, addLogEntries, renderLog } from './log.js';
import { bindHud, updateHud } from './hud.js';
import { bindScreens, showStart, hideStart, showTally, hideTally } from './screens.js';

const VIEW_W = 920;
const VIEW_H = 800;
const TOTAL_SITES = SITES.length;

const canvas = document.getElementById('map');
const ctx = canvas.getContext('2d');

// ---- game state ----
let state = 'start'; // 'start' | 'playing' | 'tally'
let ship = createShip(SECTOR_CENTER.x, SECTOR_CENTER.y + 260);
let resources = createResources();
let scanner = createScanner();
let surveyor = createSurveyor();
let surveyed = new Set();
let log = createLog();
let camera = createCamera(VIEW_W, VIEW_H);
let navMarker = null; // {x, y} world coords, or null
let endReason = '';
let banner = null; // live discovery banner, or null
let shotMode = null; // 'start' | 'flight' | 'scan' | 'tally' | null
let lastReping = 0;

const stars = createStarfield(20261204);
const nebulae = createNebulae(20261204);
const hud = bindHud();
const screens = bindScreens();
const logList = document.getElementById('survey-log');
const logEmpty = document.getElementById('log-empty');

// ---- input ----
const keys = { up: false, down: false, left: false, right: false };
const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code] !== undefined) {
    keys[KEYMAP[e.code]] = true;
    e.preventDefault();
    return;
  }
  if (e.code === 'Enter' && state === 'start') beginRun();
  if (e.code === 'KeyR' && state === 'tally') resetRun();
  if (e.code === 'KeyE' && state === 'playing') tryBeginSurvey();
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code] !== undefined) keys[KEYMAP[e.code]] = false;
});

canvas.addEventListener('click', (e) => {
  if (state !== 'playing') return;
  const rect = canvas.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width) * VIEW_W;
  const sy = ((e.clientY - rect.top) / rect.height) * VIEW_H;
  navMarker = screenToWorld(camera, sx, sy);
});

screens.beginBtn.addEventListener('click', beginRun);
screens.againBtn.addEventListener('click', resetRun);

// ---- run control ----
function beginRun() {
  hideStart(screens);
  state = 'playing';
}

function resetRun() {
  ship = createShip(SECTOR_CENTER.x, SECTOR_CENTER.y + 260);
  resources = createResources();
  scanner = createScanner();
  surveyor = createSurveyor();
  surveyed = new Set();
  log = createLog();
  navMarker = null;
  endReason = '';
  renderLog(log, logList, logEmpty);
  hideTally(screens);
  state = 'playing';
}

function endRun(reason) {
  endReason = reason;
  state = 'tally';
  showTally(screens, resources, log, reason, TOTAL_SITES);
}

function tryBeginSurvey() {
  const site = nearestSite(ship.x, ship.y, SURVEY_RANGE + 120);
  const check = canSurvey(site, ship, scanner.revealed, surveyed, resources.fuel);
  if (!check.ok) {
    addLogEntry(log, `Survey blocked: ${check.why}.`, 'note');
    renderLog(log, logList, logEmpty);
    return;
  }
  startSurvey(surveyor, site, performance.now());
}

// ---- deterministic shot states ----
// ?shot=start|flight|scan|tally builds a fixed, seeded state so the four
// screenshots are real renders of real game states, reproducible every load.
function applyShotMode() {
  const params = new URLSearchParams(window.location.search);
  shotMode = params.get('shot');
  if (!shotMode) return;
  if (shotMode === 'start') {
    state = 'start';
    showStart(screens);
    return;
  }
  if (shotMode === 'flight') {
    state = 'playing';
    hideStart(screens);
    // Mid-flight toward the rim: flame on, drift vector visible, nav marker
    // set past Vela toward Mir — and Ossuary already scanned, so its edge
    // arrow (488 DATA) shows the rim payoff without the site being in frame.
    // Ship at (1000, 620) puts Halcyon clear of the discovery banner and
    // Vela's label clear of the ship and its drift vector.
    ship.x = 1000; ship.y = 620;
    ship.vx = 150; ship.vy = -60;
    ship.angle = Math.atan2(-60, 150);
    ship.thrusting = true;
    ship.flame = 1;
    navMarker = { x: 1400, y: 600 };
    resources.fuel = 62;
    resources.hull = 88;
    resources.data = 258;
    resources.sitesSurveyed = 2;
    scanner.revealed.add('halcyon');
    scanner.revealed.add('vela');
    scanner.revealed.add('ossuary');
    surveyed.add('halcyon');
    surveyed.add('vela');
    addLogEntry(log, `<b>HALCYON</b> — Ice veins, rich and clean. +138 DATA.`, 'find');
    addLogEntry(log, `<b>VELA'S EMBER</b> — Hot rock. The hull took it. +120 DATA, -18 HULL.`, 'find');
    addLogEntry(log, `Scan: <b>OSSUARY</b> reads OLD RUINS — 488 DATA if surveyed. The rim pays best.`, 'note');
    // The Halcyon find is still landing: the banner shows the moment.
    banner = createDiscoveryBanner({ name: 'HALCYON' }, { data: 138, fuel: 0, hull: 0 }, performance.now());
    renderLog(log, logList, logEmpty);
    return;
  }
  if (shotMode === 'scan') {
    state = 'playing';
    hideStart(screens);
    // Parked in Mir's scan lane: the pulse is mid-ring, trait card open.
    // The ship sits down-right of the ice world, clear of the trait card.
    const mir = SITES.find((s) => s.id === 'mir');
    ship.x = mir.x + 150;
    ship.y = mir.y + 130;
    ship.vx = 12; ship.vy = -8;
    ship.angle = Math.atan2(mir.y - ship.y, mir.x - ship.x);
    resources.fuel = 74;
    resources.data = 138;
    resources.sitesSurveyed = 1;
    scanner.revealed.add('mir');
    scanner.revealed.add('halcyon');
    surveyed.add('halcyon');
    reping(scanner, mir, performance.now());
    addLogEntry(log, `<b>HALCYON</b> — Ice veins, rich and clean. +138 DATA.`, 'find');
    renderLog(log, logList, logEmpty);
    return;
  }
  if (shotMode === 'tally') {
    state = 'playing';
    hideStart(screens);
    // A finished run: seven finds, one story, grade SEASONED SURVEYOR.
    // Every number below is the game's own surveyOutcome() for that site,
    // and FINAL DATA is their sum (138+120+151+326+74+25+87 = 921).
    resources.fuel = 0;
    resources.data = 921;
    resources.sitesSurveyed = 7;
    const done = ['halcyon', 'vela', 'mir', 'talos', 'kepler', 'sable', 'nant'];
    for (const id of done) {
      scanner.revealed.add(id);
      surveyed.add(id);
    }
    addLogEntry(log, `<b>HALCYON</b> — Ice veins, rich and clean. +138 DATA.`, 'find');
    addLogEntry(log, `<b>VELA'S EMBER</b> — Hot rock. The hull took it. +120 DATA, -18 HULL.`, 'find');
    addLogEntry(log, `<b>MIR</b> — Ice veins, rich and clean. +151 DATA.`, 'find');
    addLogEntry(log, `<b>TALOS</b> — Old ruins — someone was here first. +326 DATA.`, 'story');
    addLogEntry(log, `&ldquo;A beacon, still warm, still repeating a name no chart knows.&rdquo;`, 'story');
    addLogEntry(log, `<b>KEPLER DRIFT</b> — A fuel seep! Tank topped up. +74 DATA, +45 FUEL.`, 'find');
    addLogEntry(log, `<b>SABLE</b> — Silent ground. +25 DATA.`, 'find');
    addLogEntry(log, `<b>NANT</b> — A fuel seep! Tank topped up. +87 DATA, +45 FUEL.`, 'find');
    renderLog(log, logList, logEmpty);
    endRun('out of fuel');
  }
}

// ---- main loop ----
let lastT = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;

  if (state === 'playing') {
    const burning = updateShip(ship, keys, dt);
    if (burning) {
      resources.fuel = Math.max(0, resources.fuel - FUEL_BURN_PER_SECOND * dt);
    }
    // In the flight shot the flame stays lit so the screenshot shows thrust,
    // and the ship holds its pose (velocity kept, so the drift vector draws)
    // instead of drifting into another site's scan lane before the shot.
    if (shotMode === 'flight') {
      ship.thrusting = true;
      ship.flame = Math.max(ship.flame, 0.9);
      ship.x = 1000; ship.y = 620;
      ship.vx = 150; ship.vy = -60;
    }
    const revealed = scanTick(scanner, ship, SITES, now);
    if (revealed) {
      addLogEntry(log, `Scan: <b>${revealed.name}</b> reads ${revealed.trait.replace('_', ' ')} — ${surveyOutcome(revealed).data} DATA if surveyed.`, 'note');
      renderLog(log, logList, logEmpty);
    }
    prunePulses(scanner, now);
    // In the scan shot the pulse re-fires so the ring is always mid-flight.
    if (shotMode === 'scan' && now - lastReping > 700) {
      reping(scanner, SITES.find((s) => s.id === 'mir'), now);
      lastReping = now;
    }
    const result = surveyTick(surveyor, ship, resources, surveyed, now);
    if (result && !result.cancelled) {
      banner = createDiscoveryBanner(result.site, result.outcome, now);
      addLogEntries(log, result.entries);
      renderLog(log, logList, logEmpty);
    } else if (result && result.cancelled) {
      addLogEntry(log, 'Sample lost — drifted out of the lane.', 'note');
      renderLog(log, logList, logEmpty);
    }
    followCamera(camera, ship.x, ship.y);
    updateHud(hud, resources, TOTAL_SITES);
    const over = isRunOver(resources, TOTAL_SITES);
    if (over.over && shotMode !== 'flight' && shotMode !== 'scan') endRun(over.reason);
  } else {
    // Start / tally: the sector drifts gently behind the overlay.
    followCamera(camera, SECTOR_CENTER.x, SECTOR_CENTER.y);
    updateHud(hud, resources, TOTAL_SITES);
  }

  draw(now);
  requestAnimationFrame(frame);
}

function draw(now) {
  drawStarfield(ctx, stars, nebulae, camera, now);
  drawSectorBounds(ctx, camera);
  for (const site of SITES) {
    drawSite(ctx, site, camera.x, camera.y, now, scanner.revealed.has(site.id), surveyed.has(site.id));
  }
  // Revealed sites that sit off-screen get an edge arrow with their DATA
  // value, so the rim payoff stays visible even when the site is out of frame.
  drawOffscreenIndicators(ctx);
  // Trait card for the nearest revealed, unscanned-surveyed site in view.
  if (state === 'playing') {
    const near = nearestSite(ship.x, ship.y, SCAN_RANGE + 260);
    if (near && scanner.revealed.has(near.id) && !surveyed.has(near.id)) {
      drawTraitCard(ctx, near, camera.x, camera.y);
    }
  }
  drawPulses(ctx, scanner, camera.x, camera.y, now);
  if (state === 'playing') {
    drawSampling(ctx, surveyor, ship, camera.x, camera.y, now);
    drawShip(ctx, ship, camera.x, camera.y, now);
    drawNavMarker(ctx);
    drawSurveyPrompt(ctx);
    drawDiscoveryBanner(ctx, banner, now);
  }
}

function drawOffscreenIndicators(ctx) {
  for (const site of SITES) {
    if (!scanner.revealed.has(site.id) || surveyed.has(site.id)) continue;
    const sx = site.x - camera.x;
    const sy = site.y - camera.y;
    if (sx > 0 && sx < VIEW_W && sy > 0 && sy < VIEW_H) continue;
    // Clamp to the frame edge, keeping room for the label either side.
    const cx = Math.max(90, Math.min(VIEW_W - 90, sx));
    const cy = Math.max(48, Math.min(VIEW_H - 48, sy));
    const value = surveyOutcome(site).data;
    ctx.save();
    const ang = Math.atan2(sy - cy, sx - cx);
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-9, -9);
    ctx.lineTo(-9, 9);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-ang);
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(3, 5, 11, 0.9)';
    ctx.strokeText(`${site.name} — ${value} DATA`, 0, -18);
    ctx.fillStyle = '#ffd27a';
    ctx.fillText(`${site.name} — ${value} DATA`, 0, -18);
    ctx.restore();
  }
}

function drawNavMarker(ctx) {
  if (!navMarker) return;
  const x = navMarker.x - camera.x;
  const y = navMarker.y - camera.y;
  if (x < 0 || x > VIEW_W || y < 0 || y > VIEW_H) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 210, 122, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 14, y);
  ctx.lineTo(x - 5, y);
  ctx.moveTo(x + 5, y);
  ctx.lineTo(x + 14, y);
  ctx.moveTo(x, y - 14);
  ctx.lineTo(x, y - 5);
  ctx.moveTo(x, y + 5);
  ctx.lineTo(x, y + 14);
  ctx.stroke();
  ctx.fillStyle = '#ffd27a';
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NAV', x, y - 18);
  // A faint line from the ship toward the marker: the route, at a glance.
  ctx.strokeStyle = 'rgba(255, 210, 122, 0.25)';
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.moveTo(ship.x - camera.x, ship.y - camera.y);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.restore();
}

function drawSurveyPrompt(ctx) {
  const site = nearestSite(ship.x, ship.y, SURVEY_RANGE + 120);
  if (!site || surveyed.has(site.id)) return;
  const check = canSurvey(site, ship, scanner.revealed, surveyed, resources.fuel);
  const x = site.x - camera.x;
  const y = site.y - camera.y;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
  if (surveyor.active) {
    ctx.restore();
    return;
  }
  if (check.ok) {
    ctx.fillStyle = '#8fe3b0';
    ctx.fillText(`PRESS E — SURVEY ${site.name} (−${SURVEY_FUEL_COST} FUEL)`, x, y + site.r + 58);
  } else if (scanner.revealed.has(site.id)) {
    ctx.fillStyle = 'rgba(215, 230, 242, 0.75)';
    ctx.fillText(check.why.toUpperCase(), x, y + site.r + 58);
  }
  ctx.restore();
}

// ---- debug hook for local play-testing (not part of the game UI) ----
window.__driftward = {
  get state() { return state; },
  get ship() { return ship; },
  get resources() { return resources; },
  get surveyed() { return [...surveyed]; },
  get revealed() { return [...scanner.revealed]; },
  get logCount() { return log.entries.length; },
  get navMarker() { return navMarker; },
  begin: beginRun,
  reset: resetRun,
  teleport(x, y) { ship.x = x; ship.y = y; ship.vx = 0; ship.vy = 0; },
  setFuel(v) { resources.fuel = v; },
  pressSurvey() { tryBeginSurvey(); },
};

// ---- boot ----
applyShotMode();
renderLog(log, logList, logEmpty);
updateHud(hud, resources, TOTAL_SITES);
requestAnimationFrame(frame);
