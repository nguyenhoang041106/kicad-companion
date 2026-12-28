import test from 'node:test';
import assert from 'node:assert/strict';
import { cross, gap, roundShape, segmentDistance, squareShape } from '../src/labs/geometry.js';
import { BOARD_FAULTS, checkBoard, ledBoard, ledPads, ratsnest, trackToPad, underScrews } from '../src/labs/board.js';
import { neededClearance, trackResistance, trackWidth } from '../src/labs/calculators.js';

const near = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ${b}`);

test('distances worked out by hand', () => {
  near(segmentDistance([0, 0], [10, 0], [0, 3], [10, 3]), 3);
  near(segmentDistance([0, 0], [10, 0], [13, 4], [13, 9]), 5); // 3-4-5 triangle
  assert.equal(segmentDistance([0, 0], [10, 10], [0, 10], [10, 0]), 0);
  assert.equal(cross([0, 0], [10, 0], [10, 0], [10, 5]), false);
  near(gap(roundShape([0, 0], [10, 0], 1), roundShape([5, 3], [5, 3], 2)), 1.5);
  near(gap(squareShape([0, 0], 2), roundShape([4, 0], [4, 0], 2)), 2);
  assert.ok(gap(squareShape([0, 0], 2), roundShape([0.5, 0.2], [0.5, 0.2], 0.1)) <= 0);
});

test('the finished board has no violations', () => {
  assert.deepEqual(checkBoard(ledBoard()), []);
  assert.deepEqual(underScrews(ledBoard()), []);
});

test('each fault is found under the name KiCad uses', () => {
  const expected = { near: 'Clearance violation', missing: 'Missing connection between items', thin: 'Track width', edge: 'Board edge clearance violation', outline: 'Board has malformed outline', silk: 'Silkscreen clipped by solder mask' };
  for (const { id } of BOARD_FAULTS) {
    const titles = checkBoard(ledBoard(new Set([id]))).map((v) => v.title);
    assert.deepEqual(titles, expected[id] ? [expected[id]] : [], id);
  }
});

test('the check cannot see a screw head, the picture can', () => {
  assert.deepEqual(underScrews(ledBoard(new Set(['screw']))), ['+5V']);
});

test('the squeezed track is close but does not touch', () => {
  const board = ledBoard(new Set(['near']));
  const free = trackToPad(board.tracks[0], board.pads[1]);
  assert.ok(free > 0 && free < 0.2, `${free}`);
});

test('the ratsnest joins every pad of a net once', () => {
  const lines = ratsnest(ledPads());
  assert.deepEqual(lines.map((l) => l.net).sort(), ['+5V', 'GND', 'LED_A']);
  near(lines.find((l) => l.net === '+5V').length, 7);
  const square = ratsnest([[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => ({ net: 'A', x, y })));
  near(square.reduce((sum, l) => sum + l.length, 0), 3);
});

test('track width after IPC-2221', () => {
  // By hand: 1 A, 10 K: (1 / (0.048 * 10^0.44))^(1/0.725) = 16.3 square mil; 1.37 mil thick gives 11.9 mil.
  near(trackWidth({ amps: 1, rise: 10 }), 0.30, 0.005);
  near(trackWidth({ amps: 1, rise: 10, inner: true }) / trackWidth({ amps: 1, rise: 10 }), 2 ** (1 / 0.725), 1e-9);
  near(trackWidth({ amps: 1, rise: 10, ounces: 2 }) * 2, trackWidth({ amps: 1, rise: 10 }), 1e-9);
  assert.ok(trackWidth({ amps: 2, rise: 10 }) > 2 * trackWidth({ amps: 1, rise: 10 }));
});

test('resistance of one square of 1 oz copper is about half a milliohm', () => {
  near(trackResistance({ width: 1, length: 1 }), 0.000494, 0.000002);
  near(trackResistance({ width: 0.25, length: 100 }), 0.1977, 0.0005);
});

test('the larger clearance wins', () => {
  assert.equal(neededClearance(0.2, 0.1), 0.2);
  assert.equal(neededClearance(0.2, 0.25, 0.5), 0.5);
});
