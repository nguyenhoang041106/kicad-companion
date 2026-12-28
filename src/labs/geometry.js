// Distances between copper shapes, in millimetres.

const pointToSegment = ([px, py], [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};

const side = ([ax, ay], [bx, by], [px, py]) => Math.sign((bx - ax) * (py - ay) - (by - ay) * (px - ax));

/** Two segments that properly cross each other, not counting a shared end. */
export const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

export const segmentDistance = (a, b, c, d) => (cross(a, b, c, d) ? 0 : Math.min(pointToSegment(a, c, d), pointToSegment(b, c, d), pointToSegment(c, a, b), pointToSegment(d, a, b)));

/** A shape is a set of segments with a radius. A square pad is its outline and knows what lies inside. */
export const roundShape = (from, to, width) => ({ lines: [[from, to]], r: width / 2 });
export const squareShape = ([x, y], size) => {
  const h = size / 2, p = [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]];
  return { lines: p.map((corner, i) => [corner, p[(i + 1) % 4]]), r: 0, holds: ([px, py]) => Math.abs(px - x) <= h && Math.abs(py - y) <= h };
};

const inside = (s, t) => Boolean(s.holds) && t.lines.some(([a, b]) => s.holds(a) || s.holds(b));

/** Free space between two shapes. Zero or less means that they touch. */
export function gap(s, t) {
  const apart = inside(s, t) || inside(t, s) ? 0 : Math.min(...s.lines.flatMap(([a, b]) => t.lines.map(([c, d]) => segmentDistance(a, b, c, d))));
  return apart - s.r - t.r;
}
