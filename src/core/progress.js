// What the reader has done, kept in this browser.

export const STORAGE_KEY = 'kicad-companion-1';
export const PASS = 0.8;

export const emptyProgress = () => ({ version: 1, read: {}, steps: {}, quiz: {}, keys: {}, board: {}, settings: { theme: 'auto', mac: false } });

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
const entries = (x) => (isObject(x) ? Object.entries(x).filter(([k]) => k.length < 120 && !['__proto__', 'constructor', 'prototype'].includes(k)) : []);
const ticks = (x) => Object.fromEntries(entries(x).filter(([, v]) => v === true));

/** Keeps the parts of a saved or opened file that make sense, drops the rest. */
export function cleanProgress(raw) {
  const p = emptyProgress();
  if (!isObject(raw) || raw.version !== 1) return null;
  p.read = ticks(raw.read);
  p.steps = ticks(raw.steps);
  p.board = ticks(raw.board);
  for (const [id, q] of entries(raw.quiz)) {
    if (isObject(q) && whole(q.of, 1, 50) && whole(q.best, 0, q.of) && whole(q.last, 0, q.of) && whole(q.tries, 1, 1e6)) p.quiz[id] = { best: q.best, last: q.last, of: q.of, tries: q.tries };
  }
  for (const [id, k] of entries(raw.keys)) {
    if (isObject(k) && whole(k.box, 0, 5) && whole(k.right, 0, 1e6) && whole(k.wrong, 0, 1e6) && whole(k.due, 0, 1e6)) p.keys[id] = { box: k.box, right: k.right, wrong: k.wrong, due: k.due };
  }
  if (isObject(raw.settings)) {
    if (['auto', 'light', 'dark'].includes(raw.settings.theme)) p.settings.theme = raw.settings.theme;
    if (typeof raw.settings.mac === 'boolean') p.settings.mac = raw.settings.mac;
  }
  return p;
}

/** A store that keeps working, for this visit only, if the browser forbids saving. */
export function openStore(storage) {
  let progress = null, saving = true, damaged = false;
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (text !== null) {
      try { progress = cleanProgress(JSON.parse(text)); } catch { /* handled below */ }
      if (!progress) { damaged = true; storage.setItem(`${STORAGE_KEY}-damaged`, text); }
    }
  } catch { saving = false; }
  const store = {
    progress: progress ?? emptyProgress(),
    get saving() { return saving; },
    damaged,
    fresh: progress === null,
    save() {
      try { storage.setItem(STORAGE_KEY, JSON.stringify(store.progress)); saving = true; } catch { saving = false; }
      return saving;
    },
    /** Takes over what another tab saved. Returns whether there was something to take over. */
    reload() {
      if (!saving) return false; // what is on this page is newer and could not be saved
      try {
        const text = storage.getItem(STORAGE_KEY);
        if (text === null || text === JSON.stringify(store.progress)) return false;
        const next = cleanProgress(JSON.parse(text));
        if (next) store.progress = next;
        return Boolean(next);
      } catch { return false; }
    },
    replace(next) { store.progress = next; return store.save(); },
  };
  return store;
}

const FILE = 'KiCad companion progress';
export const toFile = (progress) => JSON.stringify({ file: FILE, ...progress }, null, 1);
/** The progress in a saved file, or null if the text is something else. */
export function fromFile(text) {
  try { const raw = JSON.parse(text); return raw?.file === FILE ? cleanProgress(raw) : null; } catch { return null; }
}

export const quizPassed = (progress, id) => { const q = progress.quiz[id]; return Boolean(q) && q.best / q.of >= PASS; };

/** 'done' once the quiz is passed, 'begun' once anything was touched. */
export function lessonState(progress, id) {
  if (quizPassed(progress, id)) return 'done';
  const begun = progress.read[id] || progress.quiz[id] || Object.keys(progress.steps).some((k) => k.startsWith(`${id}/`));
  return begun ? 'begun' : 'new';
}
