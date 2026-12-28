import { JSDOM, VirtualConsole } from 'jsdom';
import { buildPage } from '../tools/build.mjs';

const html = buildPage();

/** Opens the built page in jsdom. jsdom runs the page but does not lay it out. */
export function openPage({ hash = '', saved, blocked = false, coarse = false, dark = false, dice } = {}) {
  const errors = [], loads = [], downloads = [], kept = new Map(), page = { full: false };
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (e) => errors.push(e));
  virtualConsole.on('error', (e) => errors.push(e));
  const { window } = new JSDOM(html, {
    runScripts: 'dangerously', url: `file:///C:/Users/x/kicad-companion.html${hash}`, virtualConsole, pretendToBeVisual: true,
    beforeParse(w) {
      // jsdom keeps no storage for file: pages, so the test supplies one that behaves like a browser's.
      for (const [k, v] of Object.entries(saved ?? {})) kept.set(k, typeof v === 'string' ? v : JSON.stringify(v));
      const storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { if (page.full) throw new Error('full'); kept.set(k, String(v)); }, removeItem: (k) => kept.delete(k) };
      Object.defineProperty(w, 'localStorage', { get() { if (blocked) throw new Error('denied'); return storage; } });
      w.scrollTo = () => {};
      w.matchMedia = (q) => ({ matches: (q.includes('coarse') && coarse) || (q.includes('dark') && dark), addEventListener() {} });
      for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'Image']) w[name] = function () { loads.push(name); throw new Error('no network'); };
      const blobs = new Map();
      w.URL.createObjectURL = (blob) => { const id = `blob:${blobs.size}`; blobs.set(id, blob); return id; };
      w.URL.revokeObjectURL = () => {};
      const click = w.HTMLAnchorElement.prototype.click;
      w.HTMLAnchorElement.prototype.click = function () { if (this.download) downloads.push({ name: this.download, blob: blobs.get(this.href) }); else click.call(this); };
      if (dice) w.Math.random = dice;
    },
  });
  const { document } = window;
  return Object.assign(page, {
    window, document, errors, loads, downloads,
    one: (selector) => document.querySelector(selector),
    all: (selector) => [...document.querySelectorAll(selector)],
    text: (selector) => document.querySelector(selector).textContent.replace(/\s+/g, ' ').trim(),
    button: (words) => [...document.querySelectorAll('button, a.button')].find((b) => b.textContent.trim().startsWith(words)),
    go(to) { window.location.hash = to; window.dispatchEvent(new window.Event('hashchange')); },
    tick(input, on = !input.checked) { input.checked = on; input.dispatchEvent(new window.Event('change', { bubbles: true })); },
    key(target, key, more = {}) { const e = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }); target.dispatchEvent(e); return e; },
    kept, progress: () => JSON.parse(kept.get('kicad-companion-1')),
  });
}
