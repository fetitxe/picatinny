import { minFeature } from './reference.js';
import { coreHalf } from './lugs.js';
import { steppedMargin, upperLanes } from './tripart.js';

// Until the top clears the profile cavity, some of the specified clamp height
// is already empty. Restrict blind cuts to the continuous roof above Z = 0.
export function floorRemaining(spec,openings) {
  const thickness = spec.onClamp ? spec.roof : spec.base.thickness;
  return thickness-openings.reduce((deepest,t)=>Math.max(deepest,t.depth),0);
}

// Face pockets can cross the root of a lug. The full part of the footprint
// beyond the continuous strip must fit within a single interval on that side.
// At a step a disk may overhang the inner corner with its centre still on
// the core. Measure to the corner instead of requiring its entire square.
export function faceMargins(spec,p) {
  const {base,length} = spec;
  const x = length/2-Math.abs(p.x)-p.dx;
  const y = Math.min(base.max-p.y-p.dy,p.y-p.dy-base.min);
  let pad = Infinity;
  if (base.pads) for (const sign of [-1,1]) {
    const strip = coreHalf-sign*p.y-p.dy;
    let best = strip;
    for (const q of base.pads) if (q.side===sign) {
      const end = q.length/2-Math.abs(p.x-q.x);
      const margin = p.head && end>0
        ? Math.hypot(end,Math.max(0,coreHalf-sign*p.y))-p.head
        : end-p.dx;
      best = Math.max(best,margin);
    }
    pad = Math.min(pad,best);
  }
  const profile = spec.tripart?.active ? steppedMargin(p) :
    spec.onClamp ? Math.abs(p.y-spec.seam)-spec.halfGap-p.dy : Infinity;
  return {edge:Math.min(x,y,pad),pad,profile};
}

// Outer faces only. No longitudinal extensions or material beyond a lug.
// Keep symmetry for a free surface, then look beside reserved rectangles.
export function* facePositions(spec,shape,count,obstacles) {
  const {base,length} = spec;
  const {dx,dy} = shape;
  const room = length/2-dx-minFeature;
  if (room< -1e-9) return;
  const lanes = spec.tripart?.active ? upperLanes(base) : spec.onClamp
    ? [[spec.seam+spec.halfGap,base.max],[base.min,spec.seam-spec.halfGap]]
    : [base.pads?[-coreHalf,coreHalf]:[base.min,base.max]];
  const rows = lanes.filter(([a,b])=>b-a>=2*(dy+minFeature)-1e-9)
    .map(([a,b])=>[(a+b)/2,a+dy+minFeature,b-dy-minFeature]);
  const columns = Math.ceil(count/Math.max(1,rows.length));
  if (spec.onClamp) {
    // A shallow recess can sit directly above the screw if the roof is thick enough.
    if (columns===1) for (const [y] of rows) yield [0,y];
    if (spec.zones) {
      const axis = spec.zones.locator.x;
      for (const {x} of spec.zones.pads) for (const [y] of rows) yield [x,y];
      for (const sign of [-1,1]) for (const [y] of rows)
        yield [axis+sign*(spec.closureBand+dx+minFeature+.0001),y];
    }
    const start = spec.closureBand+dx+minFeature+.0001;
    const n = Math.ceil(columns/2);
    for (let i=0;i<n;i++) for (const sign of [-1,1]) for (const [y] of rows)
      yield [sign*(start+(room-start)*(i+.5)/n),y];
    if (columns>1) for (let i=0;i<columns;i++) for (const [y] of rows)
      yield [(i-(columns-1)/2)*Math.min(length/columns,2*room/(columns-1)),y];
  } else {
    const pitch = columns>1?Math.min(length/columns,2*room/(columns-1)):0;
    for (let i=0;i<columns;i++) for (const [y] of rows)
      yield [(i-(columns-1)/2)*pitch,y];
  }
  for (const pad of base.pads??[]) {
    const y = pad.side*(coreHalf+pad.reach/2);
    yield [pad.x,y];
    yield [pad.x,pad.side*(coreHalf+pad.reach-dy-minFeature)];
    // A wide footprint may require a pair of opposed lugs.
    yield [pad.x,0];
  }
  const xs = new Set([0,-room,room]);
  const ys = new Set(rows.flat());
  for (const sign of [-1,1]) {
    if (spec.onClamp) xs.add((spec.zones?.locator.x??0)+sign*(spec.closureBand+dx+minFeature+.0001));
    for (const q of obstacles) {
      xs.add(q.x+sign*(q.dx+dx+minFeature+.0001));
      ys.add(q.y+sign*(q.dy+dy+minFeature+.0001));
    }
  }
  for (let i=0;i<count;i++) xs.add(-room+i*(2*dx+minFeature+.0001));
  for (const x of xs) if (Math.abs(x)<=room+1e-8)
    for (const y of rows.flat()) yield [x,y];
  // Bound the search even for a draft with hundreds of reservations.
  for (const y of ys) for (const x of [0,-room,room]) yield [x,y];
}
