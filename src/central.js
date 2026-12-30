import { axesOf } from './fastening.js';
import { minFeature } from './reference.js';
import { shoulder } from './tripart.js';
import { zoneBottom } from './zones.js';

export const central=b=>b.target==='center';
export function remaining(spec,p) {
  let floor=spec.zones?zoneBottom(spec,p):spec.roof-p.depth;
  const r=spec.closure.bore/2;
  for (const axis of [...axesOf(spec).map(x=>({x,z:spec.closure.z})),spec.raised]) {
    if (axis && Math.abs(axis.x-p.x)-p.dx<r+minFeature-1e-9)
      floor=Math.min(floor,spec.roof-p.depth-axis.z-r);
  }
  return floor;
}
export function centralIssue(spec,p) {
  if (!spec.tripart?.active) return 'centerOnly';
  if (shoulder.neck-Math.abs(p.y)-p.dy<minFeature-1e-9) return 'centerMargin';
  if (remaining(spec,p)<1-1e-9) return 'centerFloor';
}

// Prefer a symmetric row in X. Then try the ends and the sides of each
// reserved interval. All automatic proposals stay on the selected body.
export function* centerPositions(spec,p,count,others) {
  const edge=spec.length/2-p.dx-minFeature;
  if (edge< -1e-9) return;
  const step=count===1?0:Math.min(spec.length/count,2*edge/(count-1));
  for (let i=0;i<count;i++) yield [(i-(count-1)/2)*step,0];
  const r=spec.closure.bore/2;
  const obstacles=[...others,...axesOf(spec).map(x=>({x,dx:r}))];
  if (spec.raised) obstacles.push({x:spec.raised.x,dx:r});
  for (const sign of [-1,1]) {
    yield [sign*edge,0];
    for (const q of obstacles) yield [q.x+sign*(q.dx+p.dx+minFeature+.0001),0];
  }
  for(let i=0;i<count;i++) yield [-edge+i*(2*p.dx+minFeature),0];
}
