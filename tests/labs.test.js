import test from 'node:test';
import assert from 'node:assert/strict';
import { connect } from '../src/labs/connect.js';
import { checkErc, ledNetlist, FAULTS } from '../src/labs/erc.js';

const cross = [[[0, 5], [10, 5]], [[5, 0], [5, 10]]];
const four = { A: [0, 5], B: [10, 5], C: [5, 0], D: [5, 10] };

test('a crossing joins nothing, a junction joins everything through it', () => {
  assert.deepEqual(connect({ wires: cross, pins: four }).nets, [['A', 'B'], ['C', 'D']]);
  assert.deepEqual(connect({ wires: cross, pins: four, junctions: [[5, 5]] }).nets, [['A', 'B', 'C', 'D']]);
});

test('a junction beside the crossing changes nothing', () => {
  assert.equal(connect({ wires: cross, pins: four, junctions: [[6, 5]] }).nets.length, 2);
});

test('a wire has to reach the pin exactly', () => {
  const near = connect({ wires: [[[0, 0], [9, 0]]], pins: { A: [0, 0], B: [10, 0] } });
  assert.deepEqual(near.nets, [['A'], ['B']]);
  assert.deepEqual(near.loosePins, ['B']);
  assert.deepEqual(near.looseEnds, [[9, 0]]);
  const there = connect({ wires: [[[0, 0], [10, 0]]], pins: { A: [0, 0], B: [10, 0] } });
  assert.deepEqual([there.nets, there.loosePins, there.looseEnds], [[['A', 'B']], [], []]);
});

test('wires chain through their ends', () => {
  const r = connect({ wires: [[[0, 0], [5, 0]], [[5, 0], [5, 5]], [[5, 5], [9, 5]]], pins: { A: [0, 0], B: [9, 5] } });
  assert.deepEqual(r.nets, [['A', 'B']]);
  assert.deepEqual(r.looseEnds, []);
});

const run = (...faults) => checkErc(ledNetlist(new Set(faults))).map((v) => `${v.severity}: ${v.title} (${v.where})`);

test('the finished LED circuit is clean, also with the LED turned', () => {
  assert.deepEqual(run(), []);
  assert.deepEqual(run('turned'), []);
});

test('each fault gives the report that the manual describes', () => {
  assert.deepEqual(run('noflag5', 'noflaggnd'), ['error: Input Power pin not driven by any Output Power pins (+5V)', 'error: Input Power pin not driven by any Output Power pins (GND)']);
  assert.deepEqual(run('noref'), ['error: Symbol is not annotated (R?)']);
  assert.deepEqual(run('short'), ['error: Pin not connected (D1.1)', 'warning: Unconnected wire endpoint (GND)']);
  assert.deepEqual(run('short', 'turned'), ['error: Pin not connected (D1.2)', 'warning: Unconnected wire endpoint (GND)']);
  assert.deepEqual(run('twonames'), ['warning: More than one name given to this bus or net (LED_A and LIGHT)']);
  assert.deepEqual(run('twoflags'), ['error: Conflict problem between pins (+5V)']);
});

test('every mix of faults can be checked', () => {
  for (let mask = 0; mask < 1 << FAULTS.length; mask++) checkErc(ledNetlist(new Set(FAULTS.filter((_, i) => mask & (1 << i)).map((f) => f.id))));
});

test('the rules for chips: inputs, no-connect flags, outputs tied together', () => {
  const symbols = { U1: { pins: { 1: 'input', 2: 'output', 3: 'input', 4: 'unconnected' } }, U2: { pins: { 1: 'output', 2: 'input' } } };
  const titles = (nets, noConnect) => checkErc({ symbols, nets, noConnect }).map((v) => v.title);
  assert.deepEqual(titles([{ pins: ['U1.1', 'U2.1'] }, { pins: ['U1.2', 'U2.2'] }], ['U1.3']), []);
  assert.deepEqual(titles([{ pins: ['U1.1', 'U1.3'] }, { pins: ['U1.2', 'U2.1', 'U2.2'] }], []), ['Input pin not driven by any Output pins', 'Conflict problem between pins']);
  assert.deepEqual(titles([{ pins: ['U1.1', 'U1.3', 'U2.1', 'U2.2'] }], ['U1.2', 'U1.1']), ['A pin with a "no connection" flag is connected']);
});
