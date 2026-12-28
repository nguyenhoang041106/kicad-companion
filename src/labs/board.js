// The LED board as numbers: 40 x 25 mm, two copper layers. All sizes in mm.
// Pad positions follow the footprints named in the first-board walkthrough.

import { gap, roundShape, squareShape } from './geometry.js';

export const RULES = { clearance: 0.2, trackWidth: 0.2, edge: 0.5, hole: 0.3, annular: 0.1 };
export const HEAD = 6; // width of an M3 screw head

const pad = (ref, num, net, x, y, size, drill, square = false) => ({ ref, num, net, x, y, size, drill, square });

/** The two places for a part's pads: as drawn, or turned by 180 degrees. */
const pair = (ref, x, y, pitch, size, drill, nets, turned) => {
  const first = turned ? x + pitch : x, second = turned ? x : x + pitch;
  return [pad(ref, 1, nets[0], first, y, size, drill, ref === 'D1'), pad(ref, 2, nets[1], second, y, size, drill)];
};

export function ledPads({ r1Turned = false, d1Turned = true, r1Low = 0 } = {}) {
  return [
    pad('J1', 1, '+5V', 4, 11, 1.7, 1, true), pad('J1', 2, 'GND', 4, 13.54, 1.7, 1),
    ...pair('R1', 11, 11 + r1Low, 10.16, 1.6, 0.8, ['+5V', 'LED_A'], r1Turned),
    ...pair('D1', 27.5, 11, 2.54, 1.8, 0.9, ['GND', 'LED_A'], d1Turned),
  ];
}

export const HOLES = [{ ref: 'H1', x: 4, y: 4, drill: 3.2 }, { ref: 'H2', x: 36, y: 21, drill: 3.2 }];
const POWER = { net: '+5V', layer: 'F.Cu', width: 0.8, points: [[4, 11], [11, 11]] };
const LED_A = { net: 'LED_A', layer: 'F.Cu', width: 0.25, points: [[21.16, 11], [27.5, 11]] };

export const BOARD_FAULTS = [
  { id: 'near', name: 'Power track squeezed past pin 2 of J1' },
  { id: 'missing', name: 'No track from R1 to D1' },
  { id: 'thin', name: 'LED track only 0.1 mm wide' },
  { id: 'edge', name: 'LED track along the board edge' },
  { id: 'outline', name: 'Gap in the board outline' },
  { id: 'silk', name: 'Reference R1 printed on a pad' },
  { id: 'screw', name: 'Power track under a screw head' },
];

export function ledBoard(faults = new Set()) {
  const power = { ...POWER }, led = { ...LED_A };
  if (faults.has('near')) power.points = [[4, 11], [5.4, 12.2], [5.4, 14], [8, 14], [11, 11]];
  if (faults.has('screw')) power.points = [[4, 11], [6.6, 8.4], [6.6, 4], [11, 8.4], [11, 11]];
  if (faults.has('thin')) led.width = 0.1;
  if (faults.has('edge')) led.points = [[21.16, 11], [21.16, 0.4], [27.5, 0.4], [27.5, 11]];
  return {
    size: [40, 25], outlineGap: faults.has('outline'), pads: ledPads(), holes: HOLES,
    tracks: [power, ...(faults.has('missing') ? [] : [led])],
    zone: { net: 'GND', layer: 'B.Cu', inset: 0.5, clearance: 0.5 },
    names: [{ words: 'J1', x: 8, y: 14.8 }, { words: 'R1', x: faults.has('silk') ? 11 : 16.1, y: faults.has('silk') ? 11.5 : 8.6 }, { words: 'D1', x: 28.8, y: 16.2 }, { words: '5V', x: 7.6, y: 10 }],
  };
}

const padShape = (p) => (p.square ? squareShape([p.x, p.y], p.size) : roundShape([p.x, p.y], [p.x, p.y], p.size));
const pieces = (track) => track.points.slice(1).map((to, i) => roundShape(track.points[i], to, track.width));
const name = (p) => `${p.ref} pad ${p.num}`;
const mm = (n) => `${Math.max(0, n).toFixed(2)} mm`;

/** Smallest free space between a track and a pad. */
export const trackToPad = (track, p) => Math.min(...pieces(track).map((s) => gap(s, padShape(p))));

/** Pads that belong to one net but are in separate groups. */
function openNets(board) {
  return [...new Set(board.pads.map((p) => p.net))].filter((net) => {
    const pads = board.pads.filter((p) => p.net === net), tracks = board.tracks.filter((t) => t.net === net);
    if (board.zone?.net === net) return false; // every pad here goes through the board, so the zone reaches it
    const reached = new Set([pads[0]]);
    for (let grew = true; grew;) {
      grew = false;
      for (const t of tracks) {
        const touching = pads.filter((p) => trackToPad(t, p) <= 0);
        if (touching.some((p) => reached.has(p))) for (const p of touching) if (!reached.has(p)) { reached.add(p); grew = true; }
      }
    }
    return reached.size < pads.length;
  });
}

/** A small design rules check for this board. Not KiCad's. */
export function checkBoard(board, rules = RULES) {
  const found = [], [w, h] = board.size;
  const add = (severity, title, where, at) => found.push({ severity, title, where, at });
  if (board.outlineGap) add('error', 'Board has malformed outline', 'the outline is not closed', [40, 8]);
  board.tracks.forEach((t, i) => {
    if (t.width < rules.trackWidth) add('error', 'Track width', `${t.net}: ${mm(t.width)}, smallest allowed ${mm(rules.trackWidth)}`, t.points[1]);
    const toEdge = Math.min(...t.points.flatMap(([x, y]) => [x, y, w - x, h - y])) - t.width / 2;
    if (toEdge < rules.edge) add('error', 'Board edge clearance violation', `${t.net}: ${mm(toEdge)} from the edge, smallest allowed ${mm(rules.edge)}`, t.points[1]);
    for (const p of board.pads) {
      const free = trackToPad(t, p);
      if (p.net !== t.net && free < rules.clearance) add('error', free <= 0 ? 'Items shorting two nets' : 'Clearance violation', `${t.net} track and ${name(p)}: ${mm(free)}, smallest allowed ${mm(rules.clearance)}`, [p.x, p.y]);
    }
    for (const other of board.tracks.slice(i + 1)) {
      if (other.net === t.net || other.layer !== t.layer) continue;
      const free = Math.min(...pieces(t).flatMap((s) => pieces(other).map((q) => gap(s, q))));
      if (free < rules.clearance) add('error', free <= 0 ? 'Tracks crossing' : 'Clearance violation', `${t.net} and ${other.net}: ${mm(free)}`, other.points[0]);
    }
  });
  board.pads.forEach((p, i) => {
    if ((p.size - p.drill) / 2 < rules.annular) add('error', 'Annular width', name(p), [p.x, p.y]);
    if (p.drill < rules.hole) add('error', 'Hole size out of range', name(p), [p.x, p.y]);
    if (Math.min(p.x, p.y, w - p.x, h - p.y) - p.size / 2 < rules.edge) add('error', 'Board edge clearance violation', name(p), [p.x, p.y]);
    for (const q of board.pads.slice(i + 1)) if (p.net !== q.net && gap(padShape(p), padShape(q)) < rules.clearance) add('error', 'Clearance violation', `${name(p)} and ${name(q)}`, [p.x, p.y]);
    for (const n of board.names) if (Math.abs(n.x - p.x) < 1 && Math.abs(n.y - 0.5 - p.y) < 0.6) add('warning', 'Silkscreen clipped by solder mask', `the text ${n.words} on ${name(p)}`, [p.x, p.y]);
  });
  for (const net of openNets(board)) { const p = board.pads.find((q) => q.net === net); add('error', 'Missing connection between items', `net ${net}`, [p.x, p.y]); }
  return found;
}

/** Copper that a screw head can touch. The rules check has no idea of screws. */
export const underScrews = (board) => board.tracks.filter((t) => board.holes.some((hole) => pieces(t).some((s) => gap(s, roundShape([hole.x, hole.y], [hole.x, hole.y], HEAD)) < 0))).map((t) => t.net);

/** Shortest lines that join the pads of each net, as the ratsnest does. */
export function ratsnest(pads) {
  const lines = [];
  for (const net of new Set(pads.map((p) => p.net))) {
    const rest = pads.filter((p) => p.net === net), joined = [rest.shift()];
    while (rest.length) {
      const best = joined.flatMap((a) => rest.map((b) => ({ a, b, length: Math.hypot(a.x - b.x, a.y - b.y) }))).sort((x, y) => x.length - y.length)[0];
      joined.push(...rest.splice(rest.indexOf(best.b), 1));
      lines.push({ net, from: [best.a.x, best.a.y], to: [best.b.x, best.b.y], length: best.length });
    }
  }
  return lines;
}
