// Decimal lengths are integer ticks until they cross the geometry boundary.
export const SCALE = 10_000;
export const revision = 'mil-std-1913-1995-cn1-1999';
export const toMM = ticks => ticks / SCALE;
export const minFeature = 0.01; // numerical guard for this model, in mm
export function ticks(input) {
  const match = /^(-?)([0-9]{1,6})(?:[.,]([0-9]{1,4}))?$/.exec(String(input).trim());
  if (!match) return null;
  const n = Number(match[2])*SCALE + Number((match[3] || '').padEnd(4,'0'));
  return match[1] && n ? -n : n;
}
export function fromThou(thousandths) {
  if (!Number.isSafeInteger(thousandths)) throw new TypeError('inch');
  return thousandths * 254;
}

// CN1, replacement page 4, figure 1, and base page 5, figure 2.
// Nominal drawing dimensions. GD&T, production treatments and fit are separate.
export const section = Object.freeze({
  outside: fromThou(835),
  gauge: fromThou(748),
  neck: fromThou(617),
  lower: fromThou(164),
  separation: fromThou(108),
  clearance: fromThou(367),
  groove: fromThou(206),
  depth: fromThou(118),
  pitch: fromThou(394),
});

const s = section;
const shoulder = (s.outside - s.gauge) / 2;
const upper = s.lower - s.separation;
export const topWidth = s.gauge - 2*upper;

// Polygon in Y,Z. Top datum is Z = 0. Mirror the 45 degree flanks about Y = 0.
const side = [
  [s.neck/2, -s.clearance],
  [s.neck/2, -s.lower - (s.gauge-s.neck)/2],
  [s.outside/2, -s.lower + shoulder],
  [s.outside/2, -upper - shoulder],
  [topWidth/2, 0],
];
export const profile = Object.freeze([...side, ...side.toReversed().map(([y,z]) => [-y,z])]
  .map(pair => Object.freeze(pair.map(toMM))));
