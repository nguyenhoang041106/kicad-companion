// The shortcut trainer: press the key, or pick it from four.

import { el, keycaps } from './dom.js';
import { EDITORS, NO_HOTKEY, SHORTCUTS } from '../content/shortcuts.js';
import { answered, canPress, choices, comboOf, dayOf, deck, fits, pickRound } from '../core/trainer.js';

const DECKS = [['sch', 'Schematic Editor'], ['pcb', 'PCB Editor'], ['view3d', '3D Viewer']];
const LEVELS = [[1, 'First board'], [2, 'Everyday work'], [3, 'Everything']];
const what = (card) => (card.ctx ? `${card.action} (${card.ctx})` : card.action);
const chosen = { editor: 'sch', level: 1, press: null };

function picker(name, title, options, value, onpick) {
  return el('fieldset', { class: 'picker' }, el('legend', {}, title), ...options.map(([id, label]) => el('label', { class: 'tick' }, el('input', { type: 'radio', name, checked: id === value, onchange: () => onpick(id) }), el('span', {}, label))));
}

export function trainer(app) {
  const { store } = app, today = () => dayOf(new Date());
  chosen.press ??= !window.matchMedia('(pointer: coarse)').matches;
  const stage = el('section', { class: 'lab trainer', 'aria-label': 'Trainer' }), sum = el('p', { class: 'small' });

  const pool = () => deck(SHORTCUTS, chosen.editor, chosen.level);
  function overview() {
    const cards = pool(), keys = store.progress.keys;
    const known = cards.filter((c) => (keys[c.id]?.box ?? 0) >= 3).length, due = cards.filter((c) => keys[c.id] && keys[c.id].due <= today()).length, fresh = cards.filter((c) => !keys[c.id]).length;
    sum.textContent = `${cards.length} shortcuts in this set: ${known} known well, ${due} to repeat today, ${fresh} new.`;
  }
  function ready() {
    overview();
    stage.replaceChildren(el('p', {}, el('button', { type: 'button', onclick: play }, 'Start a round')), sum);
  }

  function play() {
    const cards = pickRound(pool(), store.progress.keys, today());
    const total = cards.length, missed = new Set();
    let first = 0;
    const next = () => (cards.length ? ask(cards.shift()) : end());
    const note = (card, right) => {
      if (!missed.has(card.id)) { store.progress.keys[card.id] = answered(store.progress.keys[card.id], right, today()); app.saved(); if (right) first += 1; }
      if (!right) { missed.add(card.id); cards.push(card); }
    };
    const end = () => {
      overview();
      const button = el('button', { type: 'button', onclick: play }, 'Another round');
      stage.replaceChildren(el('p', { class: 'says', role: 'status' }, `${first} of ${total} right at the first try.`), missed.size ? el('div', {}, el('p', {}, 'Have another look at these:'), el('ul', { class: 'keylist' }, ...[...missed].map((id) => { const c = SHORTCUTS.find((s) => s.id === id); return el('li', {}, keycaps(c.key), ` ${what(c)}`); }))) : null, button, sum);
      button.focus();
    };
    const head = () => el('p', { class: 'small' }, `${EDITORS[chosen.editor]}. ${total - cards.length - 1 < total ? `${Math.max(cards.length, 0)} more after this one.` : ''}`);

    /** Shows the answer and waits for a key or click, so a miss gets read. */
    function settle(card, right, said, area) {
      note(card, right);
      // A key that is still held down must not press this button.
      const on = el('button', { type: 'button', onclick: next, onkeydown: (e) => { if (e.repeat) e.preventDefault(); } }, cards.length ? 'Next' : 'See the result');
      area.replaceChildren(el('p', { class: `says ${right ? 'good' : 'bad'}`, role: 'status' }, said, ' ', keycaps(card.key), ` ${what(card)}`), on);
      on.focus();
    }

    function ask(card) {
      const area = el('div');
      if (chosen.press && canPress(card, store.progress.settings.mac)) {
        const pad = el('div', { class: 'keypad', tabindex: '0', role: 'application', 'aria-label': `Press the key for: ${what(card)}. Escape shows the answer.` }, 'Press the key');
        pad.addEventListener('keydown', (e) => {
          if (e.key === 'Tab') return; // always a way out
          e.preventDefault(); e.stopPropagation();
          if (e.repeat) return;
          if (e.key === 'Escape') { settle(card, false, 'It is', area); return; }
          const combo = comboOf(e, store.progress.settings.mac);
          if (combo === null) return;
          const right = fits(combo, card, SHORTCUTS);
          if (right) settle(card, true, 'Right.', area);
          else settle(card, false, `You pressed ${combo}. It is`, area);
        });
        area.append(pad, el('p', { class: 'small' }, 'Esc shows the answer. If letters come out changed, switch off Telex or VNI typing.'));
        stage.replaceChildren(head(), el('p', { class: 'ask' }, what(card)), area);
        pad.focus();
      } else {
        const side = Math.random() < 0.5 ? 'key' : 'action';
        const options = choices(card, SHORTCUTS, side).map((o) => el('button', { type: 'button', class: 'plain', onclick: () => settle(card, o === card, o === card ? 'Right.' : 'It is', area) }, side === 'key' ? keycaps(o.key) : what(o)));
        area.append(el('div', { class: 'four' }, ...options));
        stage.replaceChildren(head(), side === 'key' ? el('p', { class: 'ask' }, what(card)) : el('p', { class: 'ask' }, 'What does ', keycaps(card.key), ' do?'), area);
        options[0].focus();
      }
    }
    next();
  }

  const list = el('div'), search = el('input', { type: 'search', id: 'key-search', autocomplete: 'off', oninput: () => fill() });
  function fill() {
    const words = search.value.trim().toLowerCase();
    const found = SHORTCUTS.filter((s) => !words || s.key.toLowerCase() === words || `${s.action} ${s.ctx} ${s.key}`.toLowerCase().includes(words));
    list.replaceChildren(...Object.entries(EDITORS).map(([id, name]) => { const own = found.filter((s) => s.editor === id); return own.length ? el('section', {}, el('h3', {}, name), el('ul', { class: 'keylist' }, ...own.map((s) => el('li', {}, keycaps(s.key), ` ${what(s)}`)))) : null; }).filter(Boolean));
    if (!found.length) list.replaceChildren(el('p', {}, 'No shortcut fits these words.'));
  }
  fill();
  ready();
  const level = picker('level', 'How much', LEVELS, chosen.level, (value) => change('level')(value));
  const change = (key) => (value) => { chosen[key] = value; level.disabled = chosen.editor === 'view3d'; ready(); };
  level.disabled = chosen.editor === 'view3d'; // six cards, always all of them
  return [
    el('h1', { tabindex: '-1' }, 'Shortcut trainer'),
    el('p', { class: 'purpose' }, 'Rounds of up to 12 cards. What you miss comes back in the same round and again today. What you know comes back after 1, 3, 7, 14 and 30 days.'),
    picker('deck', 'Editor', DECKS, chosen.editor, change('editor')),
    level,
    picker('mode', 'Answer by', [[true, 'pressing the key'], [false, 'choosing from four']], chosen.press, change('press')),
    stage,
    el('p', { class: 'small' }, 'A browser keeps some keys for itself, for example Ctrl+T. Those cards always give you four answers.'),
    el('h2', {}, 'All shortcuts'),
    el('p', {}, el('label', { for: 'key-search' }, 'Search by key or action '), search),
    list,
    el('h3', {}, 'No default key'),
    el('p', {}, `These are used a lot and have no key until you set one: ${NO_HOTKEY.join(', ')}.`),
    el('p', { class: 'sources' }, 'Defaults of KiCad 10 from the official manuals. If you changed your hotkeys, trust the list in KiCad (Ctrl+F1).'),
  ];
}
