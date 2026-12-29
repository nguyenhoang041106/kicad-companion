// Look, keyboard and the saved progress.

import { el, useMac } from './dom.js';
import { cleanProgress, emptyProgress } from '../core/progress.js';

export function useSettings({ theme, mac }) {
  if (theme === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', theme);
  useMac(mac);
}

const radios = (name, title, options, value, onpick) => el('fieldset', { class: 'picker' }, el('legend', {}, title), ...options.map(([id, label]) => el('label', { class: 'tick' }, el('input', { type: 'radio', name, checked: id === value, onchange: () => onpick(id) }), el('span', {}, label))));

export function settingsPage(app) {
  const { store } = app;
  const says = el('p', { class: 'says', role: 'status' });
  const set = (key) => (value) => { store.progress.settings[key] = value; app.saved(); useSettings(store.progress.settings); };
  const use = (progress, words) => { store.replace(progress); useSettings(progress.settings); app.saved(); app.show(false); document.querySelector('#main .says').textContent = words; };

  const save = () => {
    const blob = new Blob([JSON.stringify(store.progress, null, 1)], { type: 'application/json' });
    const link = el('a', { href: URL.createObjectURL(blob), download: 'kicad-companion-progress.json' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    says.textContent = 'The file is in your downloads.';
  };
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const [chosen] = file.files;
    if (!chosen) return;
    let progress = null;
    try { if (chosen.size < 1e6) progress = cleanProgress(JSON.parse(await chosen.text())); } catch { /* said below */ }
    file.value = '';
    if (progress) use(progress, `Opened ${chosen.name}. It replaced what was here.`); else says.textContent = 'This file does not hold progress from this page. Nothing was changed.';
  } });
  const sure = el('div', { hidden: true }, el('p', {}, 'Delete all ticks, quiz results and trainer cards in this browser? This cannot be undone.'),
    el('div', { class: 'row' }, el('button', { type: 'button', onclick: () => use({ ...emptyProgress(), settings: store.progress.settings }, 'Everything was deleted. You start fresh.') }, 'Delete everything'), el('button', { type: 'button', class: 'plain', onclick: () => { sure.hidden = true; } }, 'Keep it')));
  return [
    el('h1', { tabindex: '-1' }, 'Settings'),
    radios('theme', 'Look', [['auto', 'like the system'], ['light', 'light'], ['dark', 'dark']], store.progress.settings.theme, set('theme')),
    radios('mac', 'Keyboard', [[false, 'Windows or Linux'], [true, 'Mac (Cmd, Option)']], store.progress.settings.mac, set('mac')),
    el('h2', {}, 'Your progress'),
    el('p', {}, 'Ticks, quiz results and trainer cards stay in this browser on this device. If you clear the browser\'s data, move the page to another folder or use another browser, they may be gone. A file keeps them safe.'),
    el('div', { class: 'row' }, el('button', { type: 'button', onclick: save }, 'Save to a file'), el('button', { type: 'button', class: 'plain', onclick: () => file.click() }, 'Open a file'), file, el('button', { type: 'button', class: 'plain', onclick: () => { sure.hidden = false; sure.querySelector('button').focus(); } }, 'Delete progress')),
    sure, says,
    store.damaged ? el('p', { class: 'warn' }, 'The saved progress could not be read at the last start, so the page began fresh. The unreadable text is kept in the browser under "kicad-companion-1-damaged".') : null,
  ].filter(Boolean);
}
