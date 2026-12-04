// ship.js — the SV Kestrel: Newtonian drift physics and its original silhouette
// (long needle nose, twin sail fins). One job: how the ship moves and looks.

// Thrust is the only thing that costs fuel; coasting is free.
export const THRUST_ACCEL = 170; // px per second^2
export const MAX_SPEED = 260; // px per second
export const DRAG = 0.12; // gentle bleed per second, so drift decays slowly

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up at launch
    thrusting: false,
    flame: 0, // 0..1, smoothed for the drawn flame
  };
}

// Input: {up, down, left, right} booleans. Thrust rotates the ship toward the
// thrust direction and accelerates along it; the velocity vector is kept, so
// the ship drifts. Returns true when thrust is burning fuel this step.
export function updateShip(ship, input, dt) {
  let tx = 0;
  let ty = 0;
  if (input.up) ty -= 1;
  if (input.down) ty += 1;
  if (input.left) tx -= 1;
  if (input.right) tx += 1;
  const burning = tx !== 0 || ty !== 0;
  ship.thrusting = burning;
  if (burning) {
    const len = Math.hypot(tx, ty);
    const ax = (tx / len) * THRUST_ACCEL;
    const ay = (ty / len) * THRUST_ACCEL;
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    // The nose swings toward the thrust direction.
    const target = Math.atan2(ay, ax);
    ship.angle = turnToward(ship.angle, target, 6 * dt);
  }
  // Drag: a whisper, so a coast lasts a long time but never forever.
  const drag = Math.max(0, 1 - DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The sector edge is a soft wall: bounce back in, gently.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 2380) { ship.x = 2380; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 1580) { ship.y = 1580; ship.vy = -Math.abs(ship.vy) * 0.5; }
  // Flame flicker, smoothed.
  ship.flame += ((burning ? 1 : 0) - ship.flame) * Math.min(1, dt * 10);
  return burning;
}

// Shortest-arc turn toward a target angle.
function turnToward(angle, target, maxStep) {
  let diff = target - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) <= maxStep) return target;
  return angle + Math.sign(diff) * maxStep;
}

// Draw the Kestrel: a long needle nose, a slim hull, twin sail fins swept
// back, and a flickering engine flame when thrusting. Also the drift vector:
// a faint line showing where momentum is actually carrying the ship.
export function drawShip(ctx, ship, camX, camY, time) {
  const x = ship.x - camX;
  const y = ship.y - camY;
  // Off-screen ships are not drawn (the camera follows the ship, so this is
  // only a guard for shot-mode states).
  if (x < -60 || x > 980 || y < -60 || y > 860) return;
  ctx.save();
  ctx.translate(x, y);

  // Drift vector: velocity, drawn faint, so drift is visible.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 12) {
    ctx.strokeStyle = 'rgba(143, 216, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ship.vx * 0.45, ship.vy * 0.45);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.rotate(ship.angle + Math.PI / 2);

  // Engine flame: two flickering tongues behind the hull.
  if (ship.flame > 0.05) {
    const flick = 0.8 + 0.25 * Math.sin(time * 0.05) * Math.sin(time * 0.031);
    const len = 26 * ship.flame * flick;
    const g = ctx.createLinearGradient(0, 12, 0, 12 + len);
    g.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
    g.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
    g.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-4.5, 12);
    ctx.lineTo(0, 12 + len);
    ctx.lineTo(4.5, 12);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: needle nose, slim body, twin sail fins.
  ctx.fillStyle = '#dfe9f4';
  ctx.strokeStyle = '#7fa3c4';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -22); // needle nose
  ctx.lineTo(4.5, -2);
  ctx.lineTo(5.5, 10);
  ctx.lineTo(2.5, 13);
  ctx.lineTo(-2.5, 13);
  ctx.lineTo(-5.5, 10);
  ctx.lineTo(-4.5, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Twin sail fins, swept back from the mid-hull.
  ctx.fillStyle = '#8fb0cc';
  ctx.beginPath();
  ctx.moveTo(4, 2);
  ctx.lineTo(13, 14);
  ctx.lineTo(5, 12);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.lineTo(-13, 14);
  ctx.lineTo(-5, 12);
  ctx.closePath();
  ctx.fill();
  // Cockpit glint.
  ctx.fillStyle = '#2c4a66';
  ctx.beginPath();
  ctx.arc(0, -8, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Soft shield ring while the ship is fresh (a landing cue, not a mechanic).
  ctx.strokeStyle = 'rgba(143, 216, 255, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.stroke();
}
