// The LED board as a picture. 10 units are 1 mm.
// The colours resemble the default look of the PCB Editor.

import { esc } from './schematic.js';
import { HEAD } from '../labs/board.js';

export const LAYER = { 'F.Cu': '#c83434', 'B.Cu': '#4d7fc4', 'F.Silkscreen': '#f2eda1', 'F.Mask': '#d864ff', 'B.Mask': '#02ffee', 'Edge.Cuts': '#d0d2cd', drill: '#ececec', ground: '#001023', pad: '#c2a14a', court: '#ff26e2', rats: '#a8d8ff' };

const S = 10;
const u = (mm) => Math.round(mm * S * 100) / 100;
export const words = (x, y, content, { fill = '#fff', size = 11, anchor = 'middle', weight = 400 } = {}) => `<text x="${u(x)}" y="${u(y)}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}" font-family="Segoe UI, Helvetica, Arial, sans-serif">${esc(content)}</text>`;
export const copper = (points, width, colour, extra = '') => `<polyline points="${points.map(([x, y]) => `${u(x)},${u(y)}`).join(' ')}" fill="none" stroke="${colour}" stroke-width="${u(width)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const disc = (x, y, d, fill, extra = '') => `<circle cx="${u(x)}" cy="${u(y)}" r="${u(d / 2)}" fill="${fill}" ${extra}/>`;
export const block = (x, y, w, h, fill, extra = '') => `<rect x="${u(x)}" y="${u(y)}" width="${u(w)}" height="${u(h)}" fill="${fill}" ${extra}/>`;
const outline = (colour, width = 1.5) => `stroke="${colour}" stroke-width="${width}"`;

const land = (p, grow, fill) => (p.square ? block(p.x - p.size / 2 - grow, p.y - p.size / 2 - grow, p.size + 2 * grow, p.size + 2 * grow, fill) : disc(p.x, p.y, p.size + 2 * grow, fill));

/** Body outlines printed on the board. */
const bodies = () => {
  const c = outline(LAYER['F.Silkscreen']);
  return [block(2.7, 9.7, 2.6, 5.2, 'none', c), block(12.9, 9.8, 6.3, 2.4, 'none', c), copper([[12, 11], [12.9, 11]], 0.12, LAYER['F.Silkscreen']), copper([[19.2, 11], [20.1, 11]], 0.12, LAYER['F.Silkscreen']),
    `<path d="M${u(31.33)} ${u(9.43)} A30 30 0 1 0 ${u(31.33)} ${u(12.57)} Z" fill="none" ${c}/>`].join('');
};

const zoneFill = (board) => {
  const { inset, clearance } = board.zone, [w, h] = board.size, colour = LAYER['B.Cu'];
  const own = board.pads.filter((p) => p.net === board.zone.net), others = board.pads.filter((p) => p.net !== board.zone.net);
  return [block(inset, inset, w - 2 * inset, h - 2 * inset, colour),
    ...own.map((p) => land(p, clearance, LAYER.ground) + copper([[p.x - 1.7, p.y], [p.x + 1.7, p.y]], 0.5, colour) + copper([[p.x, p.y - 1.7], [p.x, p.y + 1.7]], 0.5, colour)),
    ...others.map((p) => land(p, clearance, LAYER.ground)), ...board.holes.map((o) => disc(o.x, o.y, o.drill + 2 * clearance, LAYER.ground)),
  ].join('');
};

const cuts = (board) => {
  const [w, h] = board.size, colour = LAYER['Edge.Cuts'];
  return board.outlineGap ? copper([[w, 9], [w, h], [0, h], [0, 0], [w, 0], [w, 7]], 0.15, colour) : block(0, 0, w, h, 'none', outline(colour));
};

/** Everything that belongs to one layer or file. */
const LAYERS = {
  'B.Cu': (b) => zoneFill(b) + b.pads.map((p) => land(p, 0, LAYER['B.Cu'])).join(''),
  'B.Mask': (b) => [...b.pads.map((p) => land(p, 0.05, LAYER['B.Mask'])), ...b.holes.map((o) => disc(o.x, o.y, o.drill, LAYER['B.Mask']))].join(''),
  'F.Cu': (b) => b.tracks.map((t) => copper(t.points, t.width, LAYER['F.Cu'])).join('') + b.pads.map((p) => land(p, 0, LAYER['F.Cu'])).join(''),
  'F.Mask': (b) => [...b.pads.map((p) => land(p, 0.05, LAYER['F.Mask'])), ...b.holes.map((o) => disc(o.x, o.y, o.drill, LAYER['F.Mask']))].join(''),
  'F.Silkscreen': (b) => bodies() + b.names.map((n) => words(n.x, n.y, n.words, { fill: LAYER['F.Silkscreen'], size: 13 })).join(''),
  'Edge.Cuts': cuts,
  drill: (b) => [...b.pads, ...b.holes].map((o) => disc(o.x, o.y, o.drill, LAYER.drill)).join(''),
};
export const LAYER_ORDER = Object.keys(LAYERS);

export const canvas = (w, h, body, title, margin = 2) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${u(w + 2 * margin)} ${u(h + 2 * margin)}" role="img" aria-label="${esc(title)}"><rect width="${u(w + 2 * margin)}" height="${u(h + 2 * margin)}" fill="${LAYER.ground}"/><g transform="translate(${u(margin)} ${u(margin)})">${body}</g></svg>`;

/** Only the layers asked for, as the Gerber Viewer would show them. `lost` is a layer whose content is missing. */
export const layersPicture = (board, shown, lost = '') => canvas(...board.size, LAYER_ORDER.filter((l) => shown.has(l)).map((l) => (l !== lost ? LAYERS[l](board) : l === 'B.Cu' ? board.pads.map((p) => land(p, 0, LAYER['B.Cu'])).join('') : '')).join(''), shown.size ? `Layers shown: ${[...shown].join(', ')}` : 'All layers hidden');

/** The board as in the PCB Editor, with violation markers and, if asked, the reach of the screw heads. */
export function boardPicture(board, { markers = [], heads = false, zone = true } = {}) {
  const parts = ['F.Cu', 'F.Silkscreen', 'Edge.Cuts'].map((l) => LAYERS[l](board));
  return canvas(...board.size, [
    zone ? `<g opacity="0.55">${zoneFill(board)}</g>` : '', parts[0],
    ...board.pads.map((p) => land(p, 0, LAYER.pad) + disc(p.x, p.y, p.drill, LAYER.ground)), ...board.holes.map((o) => disc(o.x, o.y, o.drill, LAYER.ground, outline(LAYER.pad))),
    parts[1], parts[2],
    ...board.pads.map((p) => words(p.x, p.y + 0.35, p.num, { size: 9, weight: 600 })),
    heads ? board.holes.map((o) => disc(o.x, o.y, HEAD, 'rgba(255,255,255,0.12)', `stroke="#fff" stroke-width="1.2" stroke-dasharray="4 3"`)).join('') : '',
    ...markers.map((m) => `<path d="M${u(m.at[0])} ${u(m.at[1])} l5 -19 l4.5 6.5 l11 -9 l3.5 4 l-11 9 l6 4.5 Z" fill="${m.severity === 'error' ? '#ff4d4d' : '#ffd23d'}" stroke="#001023" stroke-width="1"/>`),
  ].join(''), `LED board, ${markers.length} markers`);
}

/** Parts before routing: pads and the lines that still have to become tracks. */
export function placementPicture(pads, lines) {
  const by = (ref) => pads.filter((p) => p.ref === ref);
  const box = (ref, grow) => { const [a, b] = by(ref), x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return block(x - grow, y - grow, Math.abs(a.x - b.x) + 2 * grow, Math.abs(a.y - b.y) + 2 * grow, 'none', outline(LAYER.court, 1.2)); };
  return canvas(34, 17, [
    ...pads.map((p) => land(p, 0, LAYER.pad) + words(p.x, p.y + 0.35, p.num, { size: 9, weight: 600, fill: '#001023' })), box('J1', 1.6), box('R1', 1.4), box('D1', 2),
    words(4, 8.2, 'J1', { fill: LAYER['F.Silkscreen'], size: 13 }), words(16.1, by('R1')[0].y - 2, 'R1', { fill: LAYER['F.Silkscreen'], size: 13 }), words(28.8, 8.2, 'D1', { fill: LAYER['F.Silkscreen'], size: 13 }),
    ...lines.map((l) => copper([l.from, l.to], 0.12, LAYER.rats)),
  ].join(''), 'J1, R1 and D1 with the ratsnest between their pads', 1).replace('translate(10 10)', 'translate(10 -30)');
}

/** Two tracks, magnified. All sizes in mm. */
export function clearancePicture({ gap, need, width = 0.25 }) {
  const scale = 100, mid = 130, colour = gap < need ? '#ff4d4d' : '#7fd6a4';
  const top = mid - (gap / 2) * scale, low = mid + (gap / 2) * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 260" role="img" aria-label="Two tracks ${gap.toFixed(2)} mm apart, ${need.toFixed(2)} mm needed"><rect width="420" height="260" fill="${LAYER.ground}"/>
<rect x="0" y="${top - width * scale}" width="420" height="${width * scale}" fill="${LAYER['F.Cu']}"/><rect x="0" y="${low}" width="420" height="${width * scale}" fill="${LAYER['F.Cu']}"/>
<rect x="0" y="${top}" width="420" height="${need * scale}" fill="${colour}" opacity="0.28"/><line x1="0" x2="420" y1="${top + need * scale}" y2="${top + need * scale}" stroke="${colour}" stroke-width="1.5" stroke-dasharray="6 4"/>
<text x="12" y="${top - width * scale - 8}" font-size="13" fill="#fff" font-family="Segoe UI, Helvetica, Arial, sans-serif">Track on net +5V</text><text x="12" y="${low + width * scale + 18}" font-size="13" fill="#fff" font-family="Segoe UI, Helvetica, Arial, sans-serif">Track on net LED_A</text>
<text x="408" y="${top - width * scale - 8}" font-size="13" text-anchor="end" fill="${colour}" font-family="Segoe UI, Helvetica, Arial, sans-serif">shaded: the clearance that applies</text></svg>`;
}

/** A zone that was filled when the +5V pad stood at `filledAt`; the pad is now at `padAt`. */
export function zonePicture({ padAt, filledAt, relief, connected }) {
  const c = LAYER['B.Cu'], g = LAYER.ground, y = 5.5, gnd = 24;
  const joined = connected && filledAt !== null;
  return canvas(30, 11, [
    block(0, 0, 30, 11, 'none', outline(LAYER['Edge.Cuts'])),
    filledAt === null ? block(0.8, 0.8, 28.4, 9.4, 'none', `${outline(c)} stroke-dasharray="6 4"`) : block(0.8, 0.8, 28.4, 9.4, c, 'opacity="0.8"') + disc(filledAt, y, 3, g) + (joined && !relief ? '' : disc(gnd, y, 3, g)),
    joined && relief ? copper([[gnd - 1.6, y], [gnd + 1.6, y]], 0.5, c) + copper([[gnd, y - 1.6], [gnd, y + 1.6]], 0.5, c) : '',
    ...[[padAt, '+5V'], [gnd, 'GND']].map(([x, net]) => disc(x, y, 1.9, LAYER.pad) + disc(x, y, 0.9, g) + words(x, y - 2, net, { size: 12, weight: 600 })),
  ].join(''), filledAt === null ? 'A zone outline without copper' : 'A filled zone around two pads', 0.5);
}

/** What the parts of a footprint are for. */
export function footprintPicture() {
  const note = (x, y, tx, ty, name, does, colour) => `${copper([[x, y], [tx, ty - 0.4]], 0.08, '#8fa3bd')}${words(tx + 0.3, ty, name, { anchor: 'start', fill: colour, size: 13, weight: 600 })}${words(tx + 0.3, ty + 1.5, does, { anchor: 'start', size: 11 })}`;
  const k = 2.4, X = 9, Y = 11; // drawn 2.4 times larger
  return canvas(42, 22, [
    block(X - 3.3 * k, Y - 3.3 * k, 6.6 * k, 6.6 * k, 'none', outline(LAYER.court)),
    `<path d="M${u(X - 2.56 * k)} ${u(Y - 1.57 * k)} A${u(3 * k)} ${u(3 * k)} 0 1 1 ${u(X - 2.56 * k)} ${u(Y + 1.57 * k)} Z" fill="none" ${outline(LAYER['F.Silkscreen'], 2)}/>`,
    block(X - 1.27 * k - 0.9 * k, Y - 0.9 * k, 1.8 * k, 1.8 * k, LAYER.pad), disc(X - 1.27 * k, Y, 0.9 * k, LAYER.ground), disc(X + 1.27 * k, Y, 1.8 * k, LAYER.pad), disc(X + 1.27 * k, Y, 0.9 * k, LAYER.ground),
    words(X - 1.27 * k, Y - 3.1, '1', { size: 14, weight: 600 }), words(X + 1.27 * k, Y - 3.1, '2', { size: 14, weight: 600 }),
    note(X + 2.6 * k, Y - 1.5 * k, 21, 3.4, 'Silkscreen', 'the outline printed on the board', LAYER['F.Silkscreen']),
    note(X + 1.8 * k, Y - 0.4 * k, 21, 8, 'Pad 2', 'the number joins it to pin 2 of the symbol', LAYER.pad),
    note(X + 1.27 * k, Y, 21, 12.6, 'Hole', 'a little wider than the leg of the part', '#fff'),
    note(X + 3.3 * k, Y + 2.6 * k, 21, 17.2, 'Courtyard', 'space that no other part may enter', LAYER.court),
  ].join(''), 'Footprint of a 5 mm LED with its pads, hole, silkscreen and courtyard', 1);
}
