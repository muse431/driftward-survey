// log.js — the SURVEY LOG: every find the run has made, in order, newest last.
// One job: keep the log and render it into the side panel (and the tally).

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

// Render the log into a <ol> element. Newest entries stay visible at the bottom.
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
  if (emptyEl) emptyEl.style.display = log.entries.length === 0 ? 'block' : 'none';
  listEl.scrollTop = listEl.scrollHeight;
}

// The tally screen reuses the same entries, rendered into its own list.
export function renderTallyLog(log, listEl) {
  renderLog(log, listEl, null);
}
