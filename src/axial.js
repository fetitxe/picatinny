import { section, toMM, minFeature } from './reference.js';

const halfGroove = toMM(section.groove)/2;
const depth = toMM(section.depth);
const short = d=>d<minFeature-1e-9;

// Z=0 at the crests. The tool and head follow the same vertical approach.
// Reserve the nominal head even though the fastening is never exported.
export function axialSeat(screw,datum,metric) {
  const rim = (screw.head+.4)/2;
  const headTop = (datum==='floor' ? -depth : 0)-.2;
  const seat = headTop-screw.headHeight;
  return {rim,shankRadius:Number(metric.slice(1))/2,depth:-seat,seat,headTop,headRadius:screw.head/2};
}

export function axialIssue(spec,p) {
  if (!spec.minimal || p.y!==0) return 'axialBase';
  // The entire annulus must be below every groove and above the base floor.
  if (short(-depth-p.seat) || short(p.seat+toMM(section.clearance)+spec.base.thickness) ||
      short(p.headRadius-p.radius) || short(p.rim-p.headRadius) || short(-p.headTop)) return 'axialSeat';
  // Prevent a tangency or a hairline web at either end of a groove.
  for (const x of spec.centers) for (const side of [-1,1])
    if (short(Math.abs(Math.abs(x+side*halfGroove-p.x)-p.rim))) return 'axialTangent';
}

// Minimum XZ distance to the installed head along the full transverse
// insertion path. The smaller vertical shank lies below the head.
export function pinGap(p,x,pin) {
  return Math.hypot(Math.max(0,Math.abs(x-p.x)-p.headRadius),Math.max(0,pin.z-p.headTop))-pin.bore/2;
}
export const blocksPin = (p,x,pin)=>short(pinGap(p,x,pin));
export const touchesGroove = (p,x)=>Math.abs(x-p.x)<halfGroove+p.rim;
