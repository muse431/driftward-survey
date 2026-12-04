// hud.js — the numbers that never leave the screen: FUEL bar, HULL bar, DATA
// and SITES. One job: mirror the resources into the side panel.

import { MAX_FUEL, MAX_HULL } from './resources.js';

export function bindHud() {
  return {
    fuelBar: document.getElementById('fuel-bar'),
    fuelNum: document.getElementById('fuel-num'),
    hullBar: document.getElementById('hull-bar'),
    hullNum: document.getElementById('hull-num'),
    dataNum: document.getElementById('data-num'),
    sitesNum: document.getElementById('sites-num'),
  };
}

// Update every HUD element from the current resources. Called every frame;
// cheap enough that no dirty-checking is needed. Numbers are ceil'd so the
// tank reads 0 exactly when it is dry, never a ghost 1.
export function updateHud(hud, res, totalSites) {
  const fuelPct = Math.max(0, (res.fuel / MAX_FUEL) * 100);
  const hullPct = Math.max(0, (res.hull / MAX_HULL) * 100);
  hud.fuelBar.style.width = `${fuelPct.toFixed(1)}%`;
  hud.hullBar.style.width = `${hullPct.toFixed(1)}%`;
  hud.fuelBar.classList.toggle('low', fuelPct < 25);
  hud.hullBar.classList.toggle('low', hullPct < 25);
  hud.fuelNum.textContent = String(Math.ceil(res.fuel));
  hud.hullNum.textContent = String(Math.ceil(res.hull));
  hud.dataNum.textContent = String(res.data);
  hud.sitesNum.textContent = `${res.sitesSurveyed}/${totalSites}`;
}
