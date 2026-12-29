// The exercises inside the lessons.

import { el, drawing, rich } from './dom.js';
import { connect } from '../labs/connect.js';
import { checkErc, ledNetlist, FAULTS } from '../labs/erc.js';
import { BOARD_FAULTS, checkBoard, ledBoard, ledPads, ratsnest, underScrews } from '../labs/board.js';
import { neededClearance, trackResistance, trackWidth } from '../labs/calculators.js';
import { LAYER_ORDER, boardPicture, clearancePicture, layersPicture, placementPicture, zonePicture } from '../draw/board.js';
import { junctionPicture, ercPicture } from '../draw/lab-pictures.js';

export const lab = (title, intro, ...parts) => el('section', { class: 'lab' }, el('p', { class: 'lab-title' }, title), el('p', {}, ...rich(intro)), ...parts);

export const tick = (label, onchange, checked = false) => {
  const input = el('input', { type: 'checkbox', checked, onchange: () => onchange(input.checked) });
  return el('label', { class: 'tick' }, input, el('span', {}, label));
};

function junctionLab() {
  const picture = el('div'), says = el('p', { class: 'says', role: 'status' });
  let joined = false, gap = 0;
  const draw = () => {
    const wires = [[[70, 70], [170, 70]], [[120, 40], [120, 150]], [[260, 90], [320 + gap, 90]]];
    const drawn = { wires, pins: { A: [70, 70], B: [170, 70], C: [120, 40], D: [120, 150], E: [260, 90], F: [340, 90] }, junctions: joined ? [[120, 70]] : [] };
    const result = connect(drawn);
    picture.replaceChildren(drawing(junctionPicture(drawn, result)));
    const nets = result.nets.map((n) => n.join(' + '));
    says.textContent = `${nets.length} nets: ${nets.join(', ')}.${result.looseEnds.length ? ' The square marks a loose wire end, the circle an open pin.' : ''}`;
  };
  const slider = el('input', { type: 'range', min: '0', max: '20', step: '5', value: '0', 'aria-label': 'Length of the wire from E to F', oninput: () => { gap = Number(slider.value); draw(); } });
  draw();
  return lab('Exercise: does it connect?', 'Pins with the same colour are on one net. Add the junction on the left, then stretch the wire on the right until it reaches pin F.',
    picture, says, el('div', { class: 'row' }, tick('Junction at the crossing', (on) => { joined = on; draw(); }), el('label', { class: 'slide' }, 'Stretch wire E ', slider)));
}

function ercLab() {
  const faults = new Set(['noflag5', 'noflaggnd']);
  const picture = el('div'), list = el('ul', { class: 'violations' }), says = el('p', { class: 'says', role: 'status' });
  const boxes = new Map();
  const draw = () => {
    const found = checkErc(ledNetlist(faults));
    picture.replaceChildren(drawing(ercPicture(faults, found)));
    const errors = found.filter((v) => v.severity === 'error').length, warnings = found.length - errors;
    list.replaceChildren(...found.map((v) => el('li', { class: v.severity }, el('b', {}, v.severity === 'error' ? 'Error' : 'Warning'), ` ${v.title} (${v.where})`)));
    says.textContent = `${errors} ${errors === 1 ? 'error' : 'errors'}, ${warnings} ${warnings === 1 ? 'warning' : 'warnings'}.${!found.length && faults.has('turned') ? ' The LED is the wrong way round and will stay dark, and the check has no way to know.' : ''}`;
  };
  const set = (id, on) => {
    if (on) faults.add(id); else faults.delete(id);
    const other = { noflag5: 'twoflags', twoflags: 'noflag5' }[id]; // one flag cannot be missing and doubled
    if (on && other && faults.delete(other)) boxes.get(other).checked = false;
    draw();
  };
  const choices = FAULTS.map(({ id, name }) => { const t = tick(name, (on) => set(id, on), faults.has(id)); boxes.set(id, t.querySelector('input')); return t; });
  draw();
  return lab('Exercise: break the circuit', 'Tick a fault and see what the check reports. Then clear the list one line at a time. The last fault is the interesting one.',
    picture, el('fieldset', { class: 'faults' }, el('legend', {}, 'Faults'), ...choices), says, list,
    el('p', { class: 'small' }, 'This is a small checker written for this page. It follows the rules in the KiCad manual but is not KiCad\'s own.'));
}

/** A slider that shows its value. */
function dial(label, { min, max, step, value, unit, digits = 2 }, oninput) {
  const out = el('output', {}, `${value.toFixed(digits)} ${unit}`);
  const input = el('input', { type: 'range', min: `${min}`, max: `${max}`, step: `${step}`, value: `${value}`, 'aria-label': label, oninput: () => { const v = Number(input.value); out.textContent = `${v.toFixed(digits)} ${unit}`; oninput(v); } });
  return el('label', { class: 'dial' }, el('span', {}, label), input, out);
}

function clearanceLab() {
  const v = { board: 0.2, netClass: 0.1, gap: 0.15 };
  const picture = el('div'), says = el('p', { class: 'says', role: 'status' });
  const draw = () => {
    const need = neededClearance(v.board, v.netClass);
    picture.replaceChildren(drawing(clearancePicture({ gap: v.gap, need })));
    const winner = v.board === v.netClass ? 'both agree' : v.board > v.netClass ? 'the board minimum wins' : 'the net class wins';
    says.textContent = `Needed: ${need.toFixed(2)} mm, ${winner}. ${v.gap + 1e-9 < need ? 'This is a clearance violation.' : 'This is allowed.'}`;
  };
  const set = (key) => (x) => { v[key] = x; draw(); };
  draw();
  return lab('Exercise: which clearance counts?', 'Set the two rules and the real gap between the tracks. The larger rule always applies.', picture, says,
    dial('Board minimum clearance', { min: 0.1, max: 0.5, step: 0.05, value: v.board, unit: 'mm' }, set('board')), dial('Net class clearance', { min: 0.1, max: 0.5, step: 0.05, value: v.netClass, unit: 'mm' }, set('netClass')), dial('Real gap', { min: 0.05, max: 0.6, step: 0.05, value: v.gap, unit: 'mm' }, set('gap')));
}

function widthLab() {
  const v = { amps: 1, rise: 10, ounces: 1, inner: false };
  const says = el('p', { class: 'says', role: 'status' }), more = el('p');
  const draw = () => {
    const width = trackWidth(v), shown = Math.max(width, 0.15), milliohm = trackResistance({ width: shown, length: 100, ounces: v.ounces }) * 1000;
    says.textContent = width < 0.15 ? 'The heat allows less than 0.15 mm. Use the smallest width your maker accepts, or wider.' : `At least ${width.toFixed(2)} mm wide`;
    more.textContent = `A track of ${shown.toFixed(2)} mm width and 100 mm length has about ${milliohm.toFixed(0)} mΩ and loses about ${(milliohm * v.amps).toFixed(0)} mV at ${v.amps.toFixed(1)} A.`;
  };
  const set = (key) => (x) => { v[key] = x; draw(); };
  draw();
  return lab('Calculator: track width', 'For steady current. Real boards also differ in cooling, so take the next comfortable width above the result.',
    dial('Current', { min: 0.1, max: 5, step: 0.1, value: v.amps, unit: 'A', digits: 1 }, set('amps')), dial('Allowed warming', { min: 5, max: 40, step: 5, value: v.rise, unit: '°C', digits: 0 }, set('rise')),
    el('div', { class: 'row' }, tick('Thick copper (2 oz, 70 µm)', (on) => set('ounces')(on ? 2 : 1)), tick('Inner layer', set('inner'))), says, more);
}

function placementLab() {
  const turned = { r1Turned: true, d1Turned: false };
  const picture = el('div'), says = el('p', { class: 'says', role: 'status' });
  const draw = () => {
    const pads = ledPads(turned), lines = ratsnest(pads);
    const signals = lines.filter((l) => l.net !== 'GND').reduce((sum, l) => sum + l.length, 0);
    picture.replaceChildren(drawing(placementPicture(pads, lines)));
    const best = !turned.r1Turned && turned.d1Turned;
    says.textContent = `Tracks to draw: ${signals.toFixed(1)} mm.${best ? ' This is the shortest arrangement, and nothing is in the way.' : ' You can do better.'}`;
  };
  const turn = (part, key) => el('button', { class: 'plain', type: 'button', onclick: () => { turned[key] = !turned[key]; draw(); } }, `Turn ${part}`);
  draw();
  return lab('Exercise: untangle the ratsnest', 'Turn R1 and D1 by 180° until the two signal connections are as short as possible. The long line is ground, and a zone will take care of it.', picture, says, el('div', { class: 'row' }, turn('R1', 'r1Turned'), turn('D1', 'd1Turned')));
}

function zoneLab() {
  const v = { padAt: 6, filledAt: null, relief: true, connected: true, filledConnected: true, filledRelief: true };
  const picture = el('div'), says = el('p', { class: 'says', role: 'status' });
  const draw = () => {
    picture.replaceChildren(drawing(zonePicture({ padAt: v.padAt, filledAt: v.filledAt, relief: v.filledRelief, connected: v.filledConnected })));
    const stale = v.filledAt !== null && (v.padAt !== v.filledAt || v.relief !== v.filledRelief || v.connected !== v.filledConnected);
    says.textContent = v.filledAt === null ? 'There is only an outline. Fill the zone.'
      : Math.abs(v.padAt - v.filledAt) > 0.25 ? 'The fill is out of date. The copper is now too close to the +5V pad, or touches it.'
        : stale ? 'The fill is out of date. It still shows the old settings.'
          : !v.connected ? 'The zone has no net, so it stays away from both pads and connects nothing.'
            : v.relief ? 'Four spokes connect GND. This is easy to solder.' : 'GND sits in solid copper. It carries more current and is harder to solder.';
  };
  const set = (key) => (x) => { v[key] = x; draw(); };
  draw();
  return lab('Exercise: fill, move, fill again', 'Fill the zone, then move the +5V pad and watch what the copper does.', picture, says,
    el('button', { type: 'button', onclick: () => { Object.assign(v, { filledAt: v.padAt, filledRelief: v.relief, filledConnected: v.connected }); draw(); } }, 'Fill the zone (B)'),
    dial('Place of the +5V pad', { min: 3, max: 18, step: 1, value: v.padAt, unit: 'mm', digits: 0 }, set('padAt')),
    el('div', { class: 'row' }, tick('Thermal relief', set('relief'), true), tick('Zone has the net GND', set('connected'), true)));
}

function drcLab() {
  const faults = new Set(['near', 'missing']);
  const picture = el('div'), list = el('ul', { class: 'violations' }), says = el('p', { class: 'says', role: 'status' }), boxes = new Map();
  const conflicts = { near: 'screw', screw: 'near', missing: ['thin', 'edge'], thin: 'missing', edge: 'missing' };
  let heads = false;
  const draw = () => {
    const board = ledBoard(faults), found = checkBoard(board), pressed = underScrews(board);
    picture.replaceChildren(drawing(boardPicture(board, { markers: found, heads })));
    list.replaceChildren(...found.map((v) => el('li', { class: v.severity }, el('b', {}, v.severity === 'error' ? 'Error' : 'Warning'), ` ${v.title} (${v.where})`)));
    says.textContent = found.length ? `${found.length} ${found.length === 1 ? 'report' : 'reports'}` : pressed.length ? 'No reports. But a screw head would press on the +5V track, and the check cannot know that.' : 'No reports. This board can be made.';
  };
  const set = (id, on) => {
    if (on) faults.add(id); else faults.delete(id);
    if (on) for (const other of [conflicts[id] ?? []].flat()) if (faults.delete(other)) boxes.get(other).checked = false; // both change the same track
    draw();
  };
  const choices = BOARD_FAULTS.map(({ id, name }) => { const t = tick(name, (on) => set(id, on), faults.has(id)); boxes.set(id, t.querySelector('input')); return t; });
  draw();
  return lab('Exercise: break the board', 'Tick a fault, read the report and find it in the picture. Then clear everything.', picture,
    tick('Show how far the screw heads reach', (on) => { heads = on; draw(); }), el('fieldset', { class: 'faults' }, el('legend', {}, 'Faults'), ...choices), says, list,
    el('p', { class: 'small' }, 'This check measures the drawing above with a small program written for this page. It is not KiCad\'s DRC and knows fewer rules.'));
}

/** Five exports with one fault each. `lost` is the layer that shows it. */
const EXPORTS = [
  { lost: 'drill', answer: 'The drill files are missing' }, { lost: 'Edge.Cuts', answer: 'The board outline is missing' }, { lost: 'B.Cu', answer: 'The zone was not filled' },
  { lost: 'F.Mask', answer: 'The front mask has no openings' }, { lost: 'F.Silkscreen', answer: 'The print is missing' },
];

function gerbersLab() {
  let at = 0;
  const shown = new Set(['F.Cu', 'F.Mask', 'Edge.Cuts']);
  const picture = el('div'), says = el('p', { class: 'says', role: 'status' }), layers = el('div', { class: 'row' }), answers = el('div', { class: 'row' }), next = el('button', { type: 'button', hidden: true, onclick: () => { at = (at + 1) % EXPORTS.length; start(); } }, 'Next export');
  const draw = () => picture.replaceChildren(drawing(layersPicture(ledBoard(), shown, EXPORTS[at].lost)));
  const start = () => {
    says.textContent = `Export ${at + 1} of ${EXPORTS.length}. What is wrong with it?`;
    next.hidden = true;
    answers.replaceChildren(...EXPORTS.map((x) => el('button', { type: 'button', class: 'plain', onclick: () => {
      const right = x === EXPORTS[at];
      says.textContent = right ? `Right. ${x.answer}.` : `No, look again: "${x.answer}" does not fit. Switch the layers on one at a time.`;
      next.hidden = !right;
    } }, x.answer)));
    draw();
  };
  layers.replaceChildren(...[...LAYER_ORDER].reverse().map((l) => tick(l === 'drill' ? 'Drill files' : l, (on) => { if (on) shown.add(l); else shown.delete(l); draw(); }, shown.has(l))));
  start();
  return lab('Exercise: check the export', 'Switch the layers on and off, as you would in the Gerber Viewer. One thing is wrong.', picture, layers, says, answers, next,
    el('p', { class: 'small' }, 'These pictures are drawn by this page. They are not real Gerber files. The back print is left out, because this board has none.'));
}

export const LABS = { gerbers: gerbersLab,  junction: junctionLab, erc: ercLab, clearance: clearanceLab, width: widthLab, placement: placementLab, zone: zoneLab, drc: drcLab };
