// shot-driftward.mjs — re-shoot the four DRIFTWARD screenshots with headless
// Chromium (playwright-core + /opt/meta-chromium/chrome). Serves game/ with
// the repo's own serve.ts, loads ?shot=<name> for each of the four
// deterministic states, waits for the game to settle, and saves a JPEG.
// Usage: node tools/shot-driftward.mjs
// (writes screenshots/01-start.jpg … 04-tally.jpg, 1280x800, quality 84)
import { createRequire } from 'node:module';
const require = createRequire('/opt/hatch/skills/spaces/ts-runtime/dist/node_modules/playwright-core/package.json');
const { chromium } = require('playwright-core');
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const PORT = 8099;
const SHOTS = ['start', 'flight', 'scan', 'tally'];

const server = spawn('node', ['serve.ts', '--port', String(PORT)], {
  cwd: new URL('..', import.meta.url).pathname,
  stdio: 'ignore',
});

async function waitForServer(tries = 30) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/index.html`);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error('serve.ts did not come up');
}

const errors = [];
try {
  await waitForServer();
  const browser = await chromium.launch({
    executablePath: '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  const names = { start: '01-start', flight: '02-flight', scan: '03-scan', tally: '04-tally' };
  for (const shot of SHOTS) {
    await page.goto(`http://127.0.0.1:${PORT}/index.html?shot=${shot}`, { waitUntil: 'load' });
    // Let the loop run a few frames: flame flicker, pulse ring, banner and
    // the log flash all need ~1s to reach their photographed pose.
    await sleep(1100);
    const out = new URL(`../screenshots/${names[shot]}.jpg`, import.meta.url).pathname;
    await page.screenshot({ path: out, type: 'jpeg', quality: 84 });
    console.log('shot', shot, '->', out);
  }
  await browser.close();
} finally {
  server.kill();
}
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
if (errors.length) process.exitCode = 1;
