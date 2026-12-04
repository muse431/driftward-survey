// resources.js — the three numbers the route is a decision about: FUEL, HULL and
// DATA. One job: hold them, change them by the rules, and say when the run ends.

// Fuel only burns while thrusting; coasting is free. That is the whole game.
export const FUEL_BURN_PER_SECOND = 7;
export const SURVEY_FUEL_COST = 8;
export const MAX_FUEL = 100;
export const MAX_HULL = 100;

export function createResources() {
  return {
    fuel: MAX_FUEL,
    hull: MAX_HULL,
    data: 0,
    sitesSurveyed: 0,
  };
}

// Spend fuel. Returns false when the tank cannot cover the cost.
export function spendFuel(res, amount) {
  if (res.fuel <= 0) return false;
  res.fuel = Math.max(0, res.fuel - amount);
  return true;
}

export function addFuel(res, amount) {
  res.fuel = Math.min(MAX_FUEL, res.fuel + amount);
}

export function addData(res, amount) {
  res.data += amount;
}

export function damageHull(res, amount) {
  res.hull = Math.max(0, res.hull - amount);
}

// The run ends when the tank is dry, the hull gives out, or every site is charted.
export function isRunOver(res, totalSites) {
  if (res.fuel <= 0) return { over: true, reason: 'out of fuel' };
  if (res.hull <= 0) return { over: true, reason: 'hull lost' };
  if (res.sitesSurveyed >= totalSites) return { over: true, reason: 'sector charted' };
  return { over: false, reason: '' };
}

// Human line for the tally screen, from how the run ended.
export function endLineFor(reason) {
  if (reason === 'sector charted') return 'every site charted';
  if (reason === 'hull lost') return 'the hull gave out in the dark';
  return 'the tank ran dry in the dark';
}

// Final grade from DATA alone: the better the chart, the grander the title.
export function gradeFor(data, sitesSurveyed, totalSites) {
  if (sitesSurveyed >= totalSites && data >= 1500) return 'MASTER CARTOGRAPHER';
  if (sitesSurveyed >= totalSites) return 'CARTOGRAPHER';
  if (data >= 900) return 'SEASONED SURVEYOR';
  if (data >= 450) return 'DRIFTER';
  if (data > 0) return 'ROOKIE SCOUT';
  return 'LOST IN THE VERGE';
}
