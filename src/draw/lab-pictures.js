// Pictures for the exercises that change with the reader's choices.

import { INK, sheet, text, wire, dot, resistor, led, connector, supply, ground, flag, label, marker, line, pin, loosePin, looseWire } from './schematic.js';

const NET_COLOURS = ['#1f6fd0', '#c2410c', '#6d28d9', '#0f766e'];

// Which way each pin sticks out, away from its wire.
const PIN_POINTS = { A: [-14, 0], B: [14, 0], C: [0, -14], D: [0, 14], E: [-14, 0], F: [14, 0] };

/** Crossing wires with pins at the four ends, or a wire end near a pin. */
export function junctionPicture({ wires, pins, junctions }, result) {
  const colour = (name) => NET_COLOURS[result.nets.findIndex((n) => n.includes(name))];
  return sheet(420, 190, [
    ...wires.map((w) => wire(...w)), ...junctions.map(([x, y]) => dot(x, y)),
    ...Object.entries(pins).map(([name, [x, y]]) => {
      const [dx, dy] = PIN_POINTS[name];
      return `${pin(x, y, x + dx, y + dy)}<circle cx="${x + dx * 1.75}" cy="${y + dy * 1.75}" r="11" fill="${colour(name)}"/>${text(x + dx * 1.75, y + dy * 1.75 + 4, name, { anchor: 'middle', fill: '#fff', weight: 600 })}${result.loosePins.includes(name) ? loosePin(x, y) : ''}`;
    }),
    ...result.looseEnds.map(([x, y]) => looseWire(x, y)),
  ].join(''), `Nets: ${result.nets.map((n) => n.join(' with ')).join('; ')}`);
}

export function ercPicture(faults, violations) {
  const on = (id) => faults.has(id);
  const spot = { '+5V': [94, 80], GND: [220, 150], 'R?': [180, 73], 'LED_A and LIGHT': [240, 80], 'D1.1': [340, 80], 'D1.2': [340, 80] };
  const end = on('short') ? [[370, 110], [370, 150]] : [[340, 80], [370, 80], [370, 150]];
  const used = new Map();
  return sheet(420, 210, [
    connector(80, 80, 'J1'), wire([80, 80], [150, 80]), resistor(150, 80, on('noref') ? 'R?' : 'R1', '330'), wire([210, 80], [280, 80]), led(280, 80, 'D1', 'LED', on('turned')),
    wire(...end, [100, 150], [100, 120], [80, 120]), supply(94, 80, '+5V'), dot(94, 80), ground(220, 150), dot(220, 150),
    label(228, 80, 'LED_A'), on('twonames') ? text(228, 93, 'LIGHT', { fill: INK.label }) : '',
    on('noflag5') ? '' : flag(142, 80) + dot(142, 80) + (on('twoflags') ? flag(142, 80, true) : ''),
    on('noflaggnd') ? '' : flag(290, 150, true) + dot(290, 150),
    on('short') ? looseWire(370, 110) + loosePin(340, 80) : '',
    ...violations.map((v) => {
      const [x, y] = v.title === 'Unconnected wire endpoint' ? [370, 110] : spot[v.where] ?? [30, 30];
      const n = used.get(`${x}`) ?? 0; used.set(`${x}`, n + 1);
      return marker(x + n * 14, y, v.severity === 'error' ? INK.error : INK.warn);
    }),
  ].join(''), `LED circuit with ${violations.length} markers`);
}
