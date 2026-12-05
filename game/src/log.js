// log.js — the SURVEY LOG: every find the run has made, in order, newest last.
// One job: keep the log and render it into the side panel (and the tally).
// The newest entry flashes once on render (see .log-new in style.css): that
// flash is the visual landing point when a discovery drops into the log.

export function createLog() {
  return { entries: [] }; // {text, kind: 'find' | 'story' | 'note'}
}

export function addLogEntry(log, text, kind) {
  log.entries.push({ text, kind: kind || 'find' });
  return log.entries.length;
}

export function addLogEntries(log, entries) {
  for (const e of entries) addLogEntry(log, e.text, e.kind);
}

// Render the log into a <ol> element. Newest entries stay visible at the bottom,
// and the newest one flashes once so a fresh discovery has a visible landing.
export function renderLog(log, listEl, emptyEl) {
  listEl.innerHTML = '';
  for (const entry of log.entries) {
    const li = document.createElement('li');
    li.innerHTML = entry.text;
    if (entry.kind === 'story') li.classList.add('story');
    // Colour the +/- numbers in a find: survey.js emits plain "+120 DATA"
    // text, and the colour lives here so the tally reuses it too.
    li.innerHTML = li.innerHTML
      .replace(/(\+\d+ (?:DATA|FUEL))/g, '<span class="gain">$1</span>')
      .replace(/(-\d+ HULL)/g, '<span class="loss">$1</span>');
    listEl.appendChild(li);
  }
  markNewestEntry(listEl);
  if (emptyEl) emptyEl.style.display = log.entries.length === 0 ? 'block' : 'none';
  listEl.scrollTop = listEl.scrollHeight;
}

// Flag the newest entry so CSS flashes it once: the discovery's landing point.
export function markNewestEntry(listEl) {
  const last = listEl.lastElementChild;
  if (last) last.classList.add('log-new');
}

// The tally screen reuses the same entries, rendered into its own list.
export function renderTallyLog(log, listEl) {
  renderLog(log, listEl, null);
}
