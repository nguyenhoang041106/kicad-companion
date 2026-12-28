// The still pictures in the lessons. Each entry: the SVG and a caption.

import { boardPicture, footprintPicture } from './board.js';
import { ledBoard } from '../labs/board.js';
import { INK, sheet, text, wire, dot, resistor, led, connector, supply, ground, flag, label, line, pin, loosePin, looseWire } from './schematic.js';

/** The LED circuit. Used by the lessons and by the first board. */
export function ledCircuit({ flags = true, title = 'LED circuit: header J1, resistor R1, LED D1' } = {}) {
  return sheet(420, 210, [
    connector(80, 80, 'J1'), wire([80, 80], [150, 80]), resistor(150, 80, 'R1', '330'), wire([210, 80], [280, 80]), led(280, 80, 'D1', 'LED'),
    wire([340, 80], [370, 80], [370, 150], [100, 150], [100, 120], [80, 120]),
    supply(94, 80, '+5V'), dot(94, 80), ground(220, 150), dot(220, 150), label(228, 80, 'LED_A'),
    flags ? flag(142, 80) + dot(142, 80) + flag(290, 150, true) + dot(290, 150) : '',
  ].join(''), title);
}

function workflow() {
  const box = (x, y, w, head, sub, fill) => `<rect x="${x}" y="${y}" width="${w}" height="52" rx="4" fill="${fill}"/>${text(x + 10, y + 22, head, { fill: '#fff', size: 13, weight: 600 })}${text(x + 10, y + 40, sub, { fill: '#fff', size: 11 })}`;
  const arrow = (x1, y1, x2, y2) => `${line(x1, y1, x2, y2, '#6b6a63', 1.6)}<circle cx="${x2}" cy="${y2}" r="3.2" fill="#6b6a63"/>`;
  const red = '#840000', green = '#00663a', blue = '#1f4f86', dark = '#2b2f36';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 214" role="img" aria-label="The route from schematic to ordered board"><rect width="640" height="214" fill="${INK.paper}"/>${[
    text(14, 22, 'Schematic Editor', { fill: red, weight: 600, size: 12 }), text(14, 92, 'PCB Editor', { fill: blue, weight: 600, size: 12 }), text(14, 162, 'Factory files', { fill: dark, weight: 600, size: 12 }),
    box(130, 8, 112, 'Symbols', 'which parts', red), box(256, 8, 112, 'Wires, labels', 'which nets', red), box(382, 8, 112, 'ERC', 'check it', green), box(508, 8, 118, 'Footprints', 'which real part', red),
    box(130, 78, 112, 'Update PCB', 'F8', blue), box(256, 78, 112, 'Place', 'outline, parts', blue), box(382, 78, 112, 'Route, fill', 'tracks, zones', blue), box(508, 78, 118, 'DRC', 'check it', green),
    box(130, 148, 112, '3D Viewer', 'look at it', dark), box(256, 148, 112, 'Gerber, drill', 'plot them', dark), box(382, 148, 112, 'Gerber Viewer', 'check it', green), box(508, 148, 118, 'Order', 'board and parts', dark),
    ...[34, 104, 174].flatMap((y) => [arrow(242, y, 253, y), arrow(368, y, 379, y), arrow(494, y, 505, y)]),
    line(567, 60, 567, 69, '#6b6a63', 1.6), line(567, 69, 186, 69, '#6b6a63', 1.6), arrow(186, 69, 186, 76),
    line(567, 130, 567, 139, '#6b6a63', 1.6), line(567, 139, 186, 139, '#6b6a63', 1.6), arrow(186, 139, 186, 146),
  ].join('')}</svg>`;
}

function symbols() {
  return sheet(420, 120, [
    resistor(30, 60, 'R1', '330'), loosePin(30, 60), loosePin(90, 60),
    text(60, 104, 'name and value', { anchor: 'middle', size: 10, fill: INK.label }),
    led(175, 60, 'D1', 'LED'), loosePin(175, 60), loosePin(235, 60),
    text(205, 104, 'A anode, K cathode', { anchor: 'middle', size: 10, fill: INK.label }),
    connector(360, 40, 'J1'), loosePin(360, 40), loosePin(360, 80),
    text(334, 112, 'pin numbers', { anchor: 'middle', size: 10, fill: INK.label }),
  ].join(''), 'A resistor, an LED and a two-pin connector with open pins');
}

function labels() {
  return sheet(420, 130, [
    resistor(20, 50, 'R1', '330'), wire([80, 50], [150, 50]), label(100, 50, 'LED_A'), looseWire(150, 50),
    wire([230, 50], [300, 50]), label(240, 50, 'LED_A'), looseWire(230, 50), led(300, 50, 'D1', 'LED'),
    text(190, 54, 'same net', { anchor: 'middle', fill: INK.label, size: 11, weight: 600 }),
    text(210, 108, 'No wire between them. The shared name makes the connection.', { anchor: 'middle', fill: INK.label, size: 11 }),
  ].join(''), 'Two wires with the same label LED_A form one net');
}

function pwrflag() {
  const half = (x, withFlag) => [
    connector(x + 70, 60, 'J1'), wire([x + 70, 60], [x + 170, 60]), supply(x + 98, 60, '+5V'), dot(x + 98, 60),
    withFlag ? flag(x + 158, 60) + dot(x + 158, 60) : '', wire([x + 70, 100], [x + 98, 100]), ground(x + 98, 100), withFlag ? wire([x + 98, 100], [x + 158, 100]) + flag(x + 158, 100, true) + dot(x + 98, 100) : '',
  ].join('');
  return sheet(420, 175, [half(0, false), half(210, true), line(210, 10, 210, 150, INK.grid, 1.5),
    text(105, 166, 'Two errors: nothing feeds +5V or GND', { anchor: 'middle', fill: INK.error, size: 11 }), text(315, 166, 'No errors', { anchor: 'middle', fill: '#00663a', size: 11 }),
  ].join(''), 'The same supply without and with PWR_FLAG');
}

export const FIGURES = {
  footprint: { svg: footprintPicture, caption: 'The footprint of a 5 mm LED. Pad 1 is square and is the cathode.' },
  board: { svg: () => boardPicture(ledBoard()), caption: 'The finished LED board. Red is copper on the front, blue the ground zone on the back.' },
  workflow: { svg: workflow, caption: 'Read it row by row. Green steps are checks.' },
  symbols: { svg: symbols, caption: 'Open pins carry a small circle until something is connected.' },
  labels: { svg: labels, caption: 'Labels connect by name.' },
  pwrflag: { svg: pwrflag, caption: 'Left: the supply comes from passive connector pins. Right: the flags tell ERC that power arrives here.' },
  ledcircuit: { svg: ledCircuit, caption: 'The circuit of the first board: 5 V from J1, through R1 and D1, back to ground.' },
};
