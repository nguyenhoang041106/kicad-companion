// What KiCad counts as connected, on a small drawing.
// Rules from the manual: wires and pins join where their ends coincide exactly,
// and a junction joins every wire that passes through it. A crossing joins nothing.

const same = (a, b) => a[0] === b[0] && a[1] === b[1];

export function onSegment([x, y], [[x1, y1], [x2, y2]]) {
  return (x2 - x1) * (y - y1) === (y2 - y1) * (x - x1) && x >= Math.min(x1, x2) && x <= Math.max(x1, x2) && y >= Math.min(y1, y2) && y <= Math.max(y1, y2);
}

/**
 * wires: [[from, to], …], pins: { name: point }, junctions: [point, …]
 * Returns the pins grouped into nets, the loose pins and the loose wire ends.
 */
export function connect({ wires, pins, junctions = [] }) {
  const names = Object.keys(pins);
  const parent = [...wires, ...names].map((_, i) => i);
  const root = (i) => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  const join = (a, b) => { parent[root(a)] = root(b); };
  wires.forEach((a, i) => wires.forEach((b, j) => { if (j > i && a.some((p) => b.some((q) => same(p, q)))) join(i, j); }));
  names.forEach((name, n) => wires.forEach((w, i) => { if (w.some((p) => same(p, pins[name]))) join(i, wires.length + n); }));
  for (const point of junctions) {
    const through = wires.flatMap((w, i) => (onSegment(point, w) ? [i] : []));
    through.slice(1).forEach((i) => join(through[0], i));
  }
  const groups = new Map();
  names.forEach((name, n) => { const r = root(wires.length + n); groups.set(r, [...(groups.get(r) ?? []), name]); });
  const touched = (p, own) => wires.some((w, i) => i !== own && w.some((q) => same(p, q))) || Object.values(pins).some((q) => same(p, q)) || junctions.some((q) => same(p, q));
  return {
    nets: [...groups.values()],
    loosePins: names.filter((name) => !wires.some((w) => w.some((p) => same(p, pins[name])))),
    looseEnds: wires.flatMap((w, i) => w.filter((p) => !touched(p, i))),
  };
}
