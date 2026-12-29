// The shortcut trainer without any page: decks, repetition, key names.

import { shuffled } from './quiz.js';

export const ROUND = 12;
export const WAIT = [0, 1, 3, 7, 14, 30]; // days until a card in box 0 to 5 comes back

/** The day as a number, counted at local midnight. */
export const dayOf = (date) => Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 864e5);

export const deck = (all, editor, level) => all.filter((s) => (editor === 'view3d' ? s.editor === 'view3d' : (s.editor === editor || s.editor === 'all') && s.level <= level));

/** Due cards first, then new ones (easy before rare), then the ones that could wait. */
export function pickRound(cards, keys, today, dice, size = ROUND) {
  const rank = (c) => { const k = keys[c.id]; return !k ? 1 : k.due <= today ? 0 : 2; };
  const order = shuffled(cards, dice).sort((a, b) => rank(a) - rank(b) || (rank(a) === 1 ? a.level - b.level : (keys[a.id].due - keys[b.id].due)));
  return shuffled(order.slice(0, size), dice);
}

export function answered(old, right, today) {
  const box = right ? Math.min((old?.box ?? 0) + 1, WAIT.length - 1) : 0;
  return { box, right: (old?.right ?? 0) + (right ? 1 : 0), wrong: (old?.wrong ?? 0) + (right ? 0 : 1), due: today + WAIT[box] };
}

const NAMES = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', PageUp: 'PgUp', PageDown: 'PgDn', Insert: 'Ins', Delete: 'Del', ' ': 'Space', Spacebar: 'Space' };
const MODIFIERS = new Set(['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'Dead', 'Process', 'Unidentified', 'Fn', 'NumLock']);

/** The keys of a keyboard event written as in the KiCad manual, or null while only modifiers are held. */
export function comboOf(event, mac = false) {
  const code = event.code ?? '';
  let name = NAMES[event.key] ?? event.key;
  // Where AltGr types a symbol, browsers may report it as Ctrl and Alt together.
  if (/^[^\p{L}\d ]$/u.test(name) && event.getModifierState?.('AltGraph')) return name;
  const letter = code.match(/^Key([A-Z])$/)?.[1], digit = code.match(/^Digit(\d)$/)?.[1];
  // The physical key helps where Alt, another script or a typing aid changes the letter.
  if (letter && !/^[a-z]$/i.test(name)) name = letter;
  if (digit && (event.altKey || event.ctrlKey || event.metaKey)) name = digit;
  if (MODIFIERS.has(name)) return null;
  if (/^[a-z]$/.test(name)) name = name.toUpperCase();
  const symbol = name.length === 1 && !/[A-Z0-9]/.test(name); // for ~ or + the Shift key is part of typing it
  const ctrl = mac ? event.metaKey : event.ctrlKey, other = mac ? event.ctrlKey : event.metaKey;
  // KiCad knows one of Ctrl and Cmd. The other one is never part of an answer.
  return `${other ? (mac ? 'Control+' : 'Win+') : ''}${ctrl ? 'Ctrl+' : ''}${event.altKey ? 'Alt+' : ''}${event.shiftKey && !symbol ? 'Shift+' : ''}${name}`;
}

const parts = (combo) => { const keys = combo.split(/(?<=.)\+(?=.)/); return [...keys.slice(0, -1).sort(), keys.at(-1)].join('+'); };
/** Is this what was asked? Another key with the same action in the same editor counts too. */
export const fits = (combo, card, all) => all.some((s) => parts(s.key) === parts(combo) && s.action === card.action && s.ctx === card.ctx && (s.editor === card.editor || s.editor === 'all' || card.editor === 'all'));

/** Browsers may keep these for themselves (new tab, developer tools, …), so they are asked as a choice. */
const KEPT = new Set(['Ctrl+4', 'Ctrl+T', 'Ctrl+Shift+T', 'Ctrl+Shift+P', 'Ctrl+Shift+A', 'Ctrl+Shift+C', 'Ctrl+Shift+K', 'Ctrl+Shift+E', 'Ctrl+Shift+M']);
const KEPT_MAC = new Set(['Ctrl+H', 'Ctrl+,', 'Ctrl+E', 'Ctrl+Shift+Z', 'Alt+Up']);
export const canPress = (card, mac) => !KEPT.has(card.key) && !(mac && KEPT_MAC.has(card.key));

/** Three wrong answers that cannot be right by accident. */
export function choices(card, all, what, dice) {
  const pool = all.filter((s) => s.id !== card.id && s.key !== card.key && s.action !== card.action && (card.editor === 'view3d' ? s.editor === 'view3d' : card.editor === 'all' ? s.editor !== 'view3d' : s.editor === card.editor || s.editor === 'all'));
  const near = shuffled(pool, dice).sort((a, b) => Math.abs(a.level - card.level) - Math.abs(b.level - card.level));
  const wrong = [];
  for (const s of near) if (wrong.length < 3 && !wrong.some((w) => w[what] === s[what])) wrong.push(s);
  return shuffled([card, ...wrong], dice);
}
