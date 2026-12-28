// Schematic pieces as SVG text. 10 units are one 50 mil grid step.
// The colours resemble the default look of the Schematic Editor.

export const INK = { paper: '#f5f4ef', wire: '#009600', part: '#840000', text: '#006464', label: '#0f0f0f', pin: '#a90000', grid: '#d3d0c6', bus: '#000084', error: '#d22020', warn: '#d9a400' };

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const text = (x, y, words, { size = 11, fill = INK.text, anchor = 'start', weight = 400, mono = false } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}" font-family="${mono ? 'Consolas, Menlo, monospace' : 'Segoe UI, Helvetica, Arial, sans-serif'}">${esc(words)}</text>`;

export const line = (x1, y1, x2, y2, stroke, width = 1.5, extra = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;

export const wire = (...points) => `<polyline points="${points.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${INK.wire}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;

export const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${INK.wire}"/>`;

export const looseWire = (x, y) => `<rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" fill="none" stroke="${INK.wire}" stroke-width="1.3"/>`;

export const loosePin = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="none" stroke="${INK.pin}" stroke-width="1.3"/>`;

export const pin = (x1, y1, x2, y2) => line(x1, y1, x2, y2, INK.pin, 1.5);

/** Lying resistor, pin 1 at (x, y), pin 2 at (x + 60, y). */
export const resistor = (x, y, ref, value) => [
  pin(x, y, x + 12, y), pin(x + 48, y, x + 60, y),
  `<rect x="${x + 12}" y="${y - 7}" width="36" height="14" fill="#fffbe0" stroke="${INK.part}" stroke-width="1.8"/>`,
  text(x + 30, y - 13, ref, { anchor: 'middle' }), text(x + 30, y + 21, value, { anchor: 'middle' }),
].join('');

/** Lying LED, 60 long. Anode on the left unless turned. */
export const led = (x, y, ref, value, turned = false) => {
  const d = turned ? -1 : 1, m = x + 30;
  const arrow = (ax) => `<path d="M${ax} ${y - 13} l7 -8 m-5 1 l5 -1 l-1 5" fill="none" stroke="${INK.part}" stroke-width="1.3"/>`;
  return [
    pin(x, y, x + 20, y), pin(x + 40, y, x + 60, y),
    `<path d="M${m - 10 * d} ${y - 10} L${m - 10 * d} ${y + 10} L${m + 10 * d} ${y} Z" fill="#fffbe0" stroke="${INK.part}" stroke-width="1.8" stroke-linejoin="round"/>`,
    line(m + 10 * d, y - 10, m + 10 * d, y + 10, INK.part, 2), arrow(m - 2), arrow(m + 7),
    text(x + 8, y - 5, turned ? 'K' : 'A', { size: 9, fill: INK.pin, anchor: 'middle' }), text(x + 52, y - 5, turned ? 'A' : 'K', { size: 9, fill: INK.pin, anchor: 'middle' }),
    text(m, y - 27, ref, { anchor: 'middle' }), text(m, y + 24, value, { anchor: 'middle' }),
  ].join('');
};

/** Two-pin connector, pins to the right at (x, y) and (x, y + 40). */
export const connector = (x, y, ref) => [
  `<rect x="${x - 52}" y="${y - 14}" width="34" height="68" fill="#fffbe0" stroke="${INK.part}" stroke-width="1.8"/>`,
  pin(x - 18, y, x, y), pin(x - 18, y + 40, x, y + 40),
  text(x - 9, y - 4, '1', { size: 9, fill: INK.pin, anchor: 'middle' }), text(x - 9, y + 36, '2', { size: 9, fill: INK.pin, anchor: 'middle' }),
  text(x - 35, y - 21, ref, { anchor: 'middle' }),
].join('');

export const supply = (x, y, name) => [line(x, y, x, y - 12, INK.part), `<path d="M${x - 5} ${y - 9} L${x} ${y - 17} L${x + 5} ${y - 9}" fill="none" stroke="${INK.part}" stroke-width="1.5"/>`, text(x, y - 22, name, { anchor: 'middle' })].join('');

export const ground = (x, y, name = 'GND') => [line(x, y, x, y + 9, INK.part), `<path d="M${x - 9} ${y + 9} H${x + 9} L${x} ${y + 18} Z" fill="none" stroke="${INK.part}" stroke-width="1.5" stroke-linejoin="round"/>`, text(x, y + 31, name, { anchor: 'middle' })].join('');

export const flag = (x, y, down = false) => {
  const d = down ? 1 : -1;
  return [line(x, y, x, y + 9 * d, INK.part), `<path d="M${x} ${y + 9 * d} l-7 ${7 * d} l7 ${7 * d} l7 ${-7 * d} Z" fill="none" stroke="${INK.part}" stroke-width="1.5" stroke-linejoin="round"/>`, text(x, y + (down ? 36 : -28), 'PWR_FLAG', { anchor: 'middle', size: 10 })].join('');
};

export const label = (x, y, name) => text(x, y - 4, name, { fill: INK.label, size: 11 });

export const marker = (x, y, colour) => `<path d="M${x} ${y} l4 -15 l3.5 5 l9 -7 l2.5 3 l-9 7 l5 3.5 Z" fill="${colour}" stroke="#fff" stroke-width="0.8"/>`;

export const sheet = (width, height, body, title) => {
  const dots = `<pattern id="grid-${width}-${height}" width="10" height="10" patternUnits="userSpaceOnUse"><rect x="0" y="0" width="1" height="1" fill="${INK.grid}"/></pattern>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}"><defs>${dots}</defs><rect width="${width}" height="${height}" fill="${INK.paper}"/><rect width="${width}" height="${height}" fill="url(#grid-${width}-${height})"/>${body}</svg>`;
};
