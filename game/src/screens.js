// screens.js — the two full-screen moments: the start screen (title, fiction,
// controls, trait legend) and the tally screen (grade, DATA, every find).
// One job: show and hide them, and fill the tally with the run's story.

import { gradeFor, endLineFor } from './resources.js';

export function bindScreens() {
  return {
    start: document.getElementById('start-screen'),
    tally: document.getElementById('tally-screen'),
    beginBtn: document.getElementById('begin-btn'),
    againBtn: document.getElementById('again-btn'),
    tallyGrade: document.getElementById('tally-grade'),
    tallySub: document.getElementById('tally-sub'),
    tallyData: document.getElementById('tally-data'),
    tallyLog: document.getElementById('tally-log'),
  };
}

export function showStart(screens) {
  screens.tally.classList.add('hidden');
  screens.start.classList.remove('hidden');
  screens.beginBtn.focus();
}

export function hideStart(screens) {
  screens.start.classList.add('hidden');
}

export function showTally(screens, res, log, reason, totalSites) {
  screens.start.classList.add('hidden');
  screens.tallyGrade.textContent = gradeFor(res.data, res.sitesSurveyed, totalSites);
  screens.tallySub.textContent = `${endLineFor(reason)} — ${res.sitesSurveyed} of ${totalSites} sites surveyed`;
  screens.tallyData.textContent = String(res.data);
  // The tally lists the whole log, plus a closing line when the run found nothing.
  screens.tallyLog.innerHTML = '';
  for (const entry of log.entries) {
    const li = document.createElement('li');
    li.innerHTML = entry.text;
    if (entry.kind === 'story') li.classList.add('story');
    li.innerHTML = li.innerHTML
      .replace(/(\+\d+ (?:DATA|FUEL))/g, '<span class="gain">$1</span>')
      .replace(/(-\d+ HULL)/g, '<span class="loss">$1</span>');
    screens.tallyLog.appendChild(li);
  }
  if (log.entries.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No sites surveyed. The Verge keeps its secrets — for now.';
    screens.tallyLog.appendChild(li);
  }
  screens.tally.classList.remove('hidden');
}

export function hideTally(screens) {
  screens.tally.classList.add('hidden');
}
