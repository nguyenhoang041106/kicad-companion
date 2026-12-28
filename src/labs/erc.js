// A small electrical rules check for the exercise in the ERC lesson.
// It follows the rules and default severities in the manual's list of ERC checks.
// It is not KiCad's checker and knows only the rules below.

const FEEDS_INPUT = new Set(['output', 'bidirectional', 'tristate', 'power output', 'passive']);

/**
 * symbols: { ref: { pins: { number: type } } }
 * nets: [{ pins: ['R1.1', …], labels: ['GND', …], looseEnds: 0 }]
 * noConnect: ['U1.3', …]
 */
export function checkErc({ symbols, nets, noConnect = [] }) {
  const found = [];
  const report = (severity, title, where) => found.push({ severity, title, where });
  const type = (id) => { const at = id.lastIndexOf('.'); return symbols[id.slice(0, at)].pins[id.slice(at + 1)]; };
  const name = (net) => net.labels?.[0] ?? `the net at ${net.pins[0]}`;

  for (const ref of Object.keys(symbols)) if (ref.endsWith('?')) report('error', 'Symbol is not annotated', ref);

  const wired = new Set(nets.filter((n) => n.pins.length > 1).flatMap((n) => n.pins));
  for (const [ref, { pins }] of Object.entries(symbols)) {
    for (const [number, kind] of Object.entries(pins)) {
      const id = `${ref}.${number}`;
      if (noConnect.includes(id)) { if (wired.has(id)) report('warning', 'A pin with a "no connection" flag is connected', id); }
      else if (!wired.has(id) && kind !== 'unconnected') report('error', 'Pin not connected', id);
    }
  }
  for (const net of nets) {
    const kinds = net.pins.map(type);
    if (kinds.includes('power input') && !kinds.includes('power output')) report('error', 'Input Power pin not driven by any Output Power pins', name(net));
    if (kinds.includes('input') && !kinds.some((k) => FEEDS_INPUT.has(k))) report('error', 'Input pin not driven by any Output pins', name(net));
    if (kinds.filter((k) => k === 'output' || k === 'power output').length > 1) report('error', 'Conflict problem between pins', name(net));
    const labels = [...new Set(net.labels ?? [])];
    if (labels.length > 1) report('warning', 'More than one name given to this bus or net', labels.join(' and '));
    for (let i = 0; i < (net.looseEnds ?? 0); i++) report('warning', 'Unconnected wire endpoint', name(net));
  }
  return found.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
}

/** Faults that the reader can build into the LED circuit. */
export const FAULTS = [
  { id: 'noflag5', name: 'No PWR_FLAG on +5V' },
  { id: 'noflaggnd', name: 'No PWR_FLAG on GND' },
  { id: 'short', name: 'Ground wire stops before the LED' },
  { id: 'noref', name: 'Resistor has no number (R?)' },
  { id: 'twonames', name: 'Second label on the LED net' },
  { id: 'twoflags', name: 'Two PWR_FLAGs on +5V' },
  { id: 'turned', name: 'LED the wrong way round' },
];

export function ledNetlist(faults) {
  const on = (id) => faults.has(id);
  const r = on('noref') ? 'R?' : 'R1';
  const [near, far] = on('turned') ? ['D1.1', 'D1.2'] : ['D1.2', 'D1.1']; // pin 1 is the cathode, pin 2 the anode
  const symbols = {
    J1: { pins: { 1: 'passive', 2: 'passive' } }, [r]: { pins: { 1: 'passive', 2: 'passive' } }, D1: { pins: { 1: 'passive', 2: 'passive' } },
    '+5V': { pins: { 1: 'power input' } }, GND: { pins: { 1: 'power input' } },
  };
  const supply = ['J1.1', '+5V.1', `${r}.1`], ground = ['J1.2', 'GND.1'];
  const addFlag = (id, net) => { symbols[id] = { pins: { 1: 'power output' } }; net.push(`${id}.1`); };
  if (!on('noflag5')) addFlag('PWR_FLAG on +5V', supply);
  if (!on('noflag5') && on('twoflags')) addFlag('Second PWR_FLAG on +5V', supply);
  if (!on('noflaggnd')) addFlag('PWR_FLAG on GND', ground);
  if (!on('short')) ground.push(far);
  return {
    symbols,
    nets: [
      { pins: supply, labels: ['+5V'] },
      { pins: [`${r}.2`, near], labels: on('twonames') ? ['LED_A', 'LIGHT'] : ['LED_A'] },
      { pins: ground, labels: ['GND'], looseEnds: on('short') ? 1 : 0 },
    ],
  };
}
