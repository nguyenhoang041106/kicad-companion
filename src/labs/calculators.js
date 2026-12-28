// Numbers behind a track: how wide, how hot, how much voltage it loses.

const MIL = 0.0254; // mm
const OUNCE = 0.0348; // mm of copper for 1 oz per square foot
const RHO = 1.72e-5; // ohm mm, copper at 20 degrees C

/** Track width in mm after IPC-2221: I = k * dT^0.44 * A^0.725, A in square mils. */
export function trackWidth({ amps, rise, ounces = 1, inner = false }) {
  const k = inner ? 0.024 : 0.048;
  const squareMils = (amps / (k * rise ** 0.44)) ** (1 / 0.725);
  return (squareMils * MIL * MIL) / (ounces * OUNCE);
}

/** Resistance in ohm of a track, all sizes in mm. */
export const trackResistance = ({ width, length, ounces = 1 }) => (RHO * length) / (width * ounces * OUNCE);

/** The rule that applies between two items: the board minimum can only be raised. */
export const neededClearance = (boardMinimum, ...classes) => Math.max(boardMinimum, ...classes);
