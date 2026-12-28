import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, MODULES } from '../src/content/course.js';
import { SHORTCUTS } from '../src/content/shortcuts.js';
import { FIRST_BOARD, PARTS, POSITIONS } from '../src/content/first-board.js';
import { HOLES, ledPads } from '../src/labs/board.js';
import { MENUS } from '../src/content/menus.js';
import { FIGURES } from '../src/draw/figures.js';

const strings = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : []);
const EDITORS_OF = { schematic: ['sch', 'all'], board: ['pcb', 'all'], factory: ['pcb', 'sch', 'all', 'view3d'] };
const ANYWHERE = new Set(['Esc', 'Enter', 'Ctrl', 'Shift']);

test('every lesson has all its parts', () => {
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
  for (const l of LESSONS) {
    assert.ok(MODULES.some((m) => m.id === l.module), l.id);
    for (const part of ['title', 'purpose']) assert.ok(l[part].length > 10, `${l.id} ${part}`);
    for (const part of ['goals', 'blocks', 'steps', 'mistakes', 'sources']) assert.ok(l[part].length >= 1, `${l.id} ${part}`);
    assert.ok(l.mistakes.length >= 2, l.id);
    for (const m of l.mistakes) assert.ok(m.what && m.fix, l.id);
    for (const s of l.sources) assert.match(s.url, /^https:\/\/docs\.kicad\.org\/10\.0\/en\//);
  }
});

test('every key a lesson names is in the hotkey list for that editor', () => {
  for (const l of LESSONS) {
    const known = new Set(SHORTCUTS.filter((s) => EDITORS_OF[l.module].includes(s.editor)).map((s) => s.key));
    const named = [...strings(l).flatMap((s) => [...s.matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1])), ...l.steps.map((s) => s.key).filter(Boolean)];
    for (const key of named) assert.ok(known.has(key) || ANYWHERE.has(key), `${l.id}: ${key}`);
  }
});

test('every menu path a lesson names is in the verified list', () => {
  for (const l of LESSONS) {
    const named = [...strings(l).flatMap((s) => [...s.matchAll(/\{([A-Z][^{}]*? > [^{}]+)\}/g)].map((m) => m[1])), ...l.steps.map((s) => s.menu).filter(Boolean)];
    for (const path of named) assert.ok(MENUS.includes(path), `${l.id}: ${path}`);
  }
});

test('the first board: keys, menus and lessons exist, positions match the model', () => {
  for (const stage of FIRST_BOARD) {
    assert.ok(LESSONS.some((l) => l.id === stage.lesson), stage.id);
    const editor = { 'Schematic Editor': 'sch', 'PCB Editor': 'pcb' }[stage.editor];
    for (const s of stage.steps) {
      if (s.key) assert.ok(SHORTCUTS.some((k) => k.key === s.key && [editor, 'all'].includes(k.editor)), `${stage.id}: ${s.key}`);
      if (s.menu) assert.ok(MENUS.includes(s.menu), `${stage.id}: ${s.menu}`);
    }
  }
  const spots = Object.fromEntries([...HOLES, ...ledPads().filter((p) => p.num === 1)].map((p) => [p.ref, [p.x + 100, p.y + 100]]));
  for (const [ref, x, y] of POSITIONS.rows) assert.deepEqual([Number(x), Number(y)], spots[ref], ref);
  assert.equal(ledPads().length, 6);
});

test('marks in the text are closed', () => {
  for (const s of strings([LESSONS, FIRST_BOARD, PARTS]).filter((t) => t.length > 1)) {
    assert.equal((s.match(/\*\*/g) ?? []).length % 2, 0, s);
    assert.equal((s.match(/`/g) ?? []).length % 2, 0, s);
    assert.equal((s.match(/\[\[/g) ?? []).length, (s.match(/\]\]/g) ?? []).length, s);
  }
});

test('no two shortcuts of one editor share a key in the same situation', () => {
  for (const editor of ['sch', 'pcb']) {
    const list = SHORTCUTS.filter((s) => s.editor === editor || s.editor === 'all');
    for (const a of list) for (const b of list) if (a !== b && a.key === b.key) assert.notEqual(a.ctx, b.ctx, `${a.id} ${b.id}`);
  }
  assert.equal(new Set(SHORTCUTS.map((s) => s.id)).size, SHORTCUTS.length);
});

test('every figure draws a closed picture with a name', () => {
  for (const [id, f] of Object.entries(FIGURES)) {
    const svg = f.svg();
    assert.match(svg, /^<svg [^>]*aria-label="[^"]{10,}/, id);
    assert.ok(svg.endsWith('</svg>'), id);
    assert.doesNotMatch(svg, /undefined|NaN/, id);
  }
});
