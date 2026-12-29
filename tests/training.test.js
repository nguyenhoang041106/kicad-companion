import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/content/course.js';
import { QUIZZES } from '../src/content/quizzes.js';
import { SHORTCUTS } from '../src/content/shortcuts.js';
import { paper, recordQuiz, shuffled } from '../src/core/quiz.js';
import { ROUND, answered, canPress, choices, comboOf, dayOf, deck, fits, pickRound } from '../src/core/trainer.js';
import { cleanProgress, emptyProgress, quizPassed } from '../src/core/progress.js';

const card = (id) => SHORTCUTS.find((s) => s.id === id);
const press = (key, more = {}) => ({ key, code: '', ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, ...more });

test('every lesson has five sound questions', () => {
  assert.deepEqual(Object.keys(QUIZZES).sort(), LESSONS.map((l) => l.id).sort());
  let longest = 0, all = 0;
  for (const [id, list] of Object.entries(QUIZZES)) {
    assert.equal(list.length, 5, id);
    for (const q of list) {
      assert.equal(new Set([q.right, ...q.wrong]).size, 4, q.q);
      assert.ok(q.why.length > 10, q.q);
      all += 1;
      if (q.wrong.every((w) => w.length < q.right.length)) longest += 1;
    }
  }
  assert.equal(new Set(Object.values(QUIZZES).flat().map((q) => q.q)).size, all);
  assert.ok(longest / all < 0.45, `the right answer is the longest in ${longest} of ${all}`);
});

test('shuffling keeps every answer, and each place is equally likely', () => {
  const count = [0, 0, 0, 0];
  for (let i = 0; i < 4000; i++) count[shuffled([0, 1, 2, 3]).indexOf(0)] += 1;
  for (const c of count) assert.ok(Math.abs(c - 1000) < 150, `${count}`);
  const [q] = paper([{ q: 'x', right: 'a', wrong: ['b', 'c', 'd'], why: '' }]);
  assert.deepEqual([...q.options].sort(), ['a', 'b', 'c', 'd']);
});

test('the best quiz result counts', () => {
  const p = emptyProgress();
  recordQuiz(p, 'erc', 3, 5); assert.equal(quizPassed(p, 'erc'), false);
  recordQuiz(p, 'erc', 4, 5); assert.equal(quizPassed(p, 'erc'), true);
  recordQuiz(p, 'erc', 1, 5);
  assert.deepEqual(p.quiz.erc, { best: 4, last: 1, of: 5, tries: 3 });
  assert.deepEqual(cleanProgress(JSON.parse(JSON.stringify(p))), p);
});

test('keys are read as the manual writes them', () => {
  assert.equal(comboOf(press('x', { code: 'KeyX' })), 'X');
  assert.equal(comboOf(press('X', { code: 'KeyX' })), 'X'); // Caps Lock
  assert.equal(comboOf(press('Z', { code: 'KeyZ', ctrlKey: true, shiftKey: true })), 'Ctrl+Shift+Z');
  assert.equal(comboOf(press('~', { code: 'Backquote', shiftKey: true })), '~');
  assert.equal(comboOf(press('+', { code: 'Equal', shiftKey: true })), '+');
  assert.equal(comboOf(press('£', { code: 'Digit3', altKey: true })), 'Alt+3');
  assert.equal(comboOf(press('đ', { code: 'KeyD' })), 'D');
  assert.equal(comboOf(press('PageDown')), 'PgDn');
  assert.equal(comboOf(press(' ', { shiftKey: true })), 'Shift+Space');
  assert.equal(comboOf(press('Control', { ctrlKey: true })), null);
  assert.equal(comboOf(press('s', { code: 'KeyS', metaKey: true }), true), 'Ctrl+S');
  assert.equal(comboOf(press('a', { code: 'KeyA', metaKey: true })), 'Win+A');
  assert.equal(comboOf(press('a', { code: 'KeyA', ctrlKey: true }), true), 'Control+A');
  assert.equal(comboOf(press('~', { code: 'KeyN', ctrlKey: true, altKey: true, getModifierState: () => true })), '~');
});

test('every key of the list can be typed and is accepted', () => {
  const named = { Up: 'ArrowUp', PgUp: 'PageUp', PgDn: 'PageDown', Ins: 'Insert', Del: 'Delete', Space: ' ' };
  for (const s of SHORTCUTS) {
    const keys = s.key.split(/(?<=.)\+(?=.)/), last = keys.at(-1);
    const e = press(named[last] ?? last, { ctrlKey: keys.includes('Ctrl') && keys.length > 1, shiftKey: keys.slice(0, -1).includes('Shift') || '~+'.includes(last), altKey: keys.slice(0, -1).includes('Alt') });
    assert.ok(fits(comboOf(e), s, SHORTCUTS), `${s.id} read as ${comboOf(e)}`);
  }
  assert.equal(fits('W', card('pcb:X'), SHORTCUTS), false);
  assert.equal(fits('M', card('sch:G'), SHORTCUTS), false);
});

test('decks and rounds', () => {
  const first = deck(SHORTCUTS, 'sch', 1);
  assert.ok(first.every((s) => s.level === 1 && s.editor !== 'pcb'));
  assert.ok(deck(SHORTCUTS, 'view3d', 1).length >= 4);
  const all = deck(SHORTCUTS, 'pcb', 3);
  const keys = { 'pcb:X': { box: 1, right: 1, wrong: 0, due: 9 }, 'pcb:M': { box: 3, right: 3, wrong: 0, due: 99 } };
  const round = pickRound(all, keys, 10);
  assert.equal(round.length, ROUND);
  assert.ok(round.some((c) => c.id === 'pcb:X'), 'due card is in');
  assert.ok(!round.some((c) => c.id === 'pcb:M'), 'known card waits');
  assert.ok(round.filter((c) => c.id !== 'pcb:X').every((c) => c.level === 1), 'easy ones first');
});

test('boxes move up by one and back to the start', () => {
  let k = answered(undefined, true, 100);
  assert.deepEqual(k, { box: 1, right: 1, wrong: 0, due: 101 });
  for (let i = 0; i < 9; i++) k = answered(k, true, 100);
  assert.deepEqual([k.box, k.due], [5, 130]);
  assert.deepEqual(answered(k, false, 200), { box: 0, right: 10, wrong: 1, due: 200 });
  assert.equal(dayOf(new Date(2026, 11, 29)) - dayOf(new Date(2026, 11, 28, 23, 59)), 1);
});

test('a choice has one right answer', () => {
  for (const s of SHORTCUTS) for (const what of ['key', 'action']) {
    const options = choices(s, SHORTCUTS, what);
    assert.equal(options.length, 4, s.id);
    assert.equal(new Set(options.map((o) => o[what])).size, 4, s.id);
    assert.equal(options.filter((o) => o.key === s.key || o.action === s.action).length, 1, s.id);
  }
  assert.equal(canPress(card('pcb:Ctrl+T')), false);
  assert.equal(canPress(card('sch:Ctrl+H'), true), false);
});
