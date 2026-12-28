// The exercises inside the lessons.

import { el, drawing, rich } from './dom.js';
import { connect } from '../labs/connect.js';
import { checkErc, ledNetlist, FAULTS } from '../labs/erc.js';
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

export const LABS = { junction: junctionLab, erc: ercLab };
