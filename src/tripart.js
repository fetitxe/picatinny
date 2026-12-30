import { faceKinds } from './fixing-catalog.js';
import { minFeature, toMM, topWidth } from './reference.js';

// Half widths in Y and ordinates in Z. These are digital conventions, not
// dimensions specified by the Rail standard. See docs/P1-8-ESTUDIO.md.
const foot = 7.5, neck = 6.3, ledge = 3.5, gap = .3;
const lower = foot+gap, upper = neck+gap, lip = ledge+gap;
export const shoulder = Object.freeze({foot,neck,ledge,gap,lower,upper,lip});

export function checkTripart(spec,c) {
  return gap>=minFeature && foot-upper>=minFeature && toMM(topWidth)/2-lower>=minFeature &&
    ledge-c.z-c.bore/2>=minFeature && spec.top-lip>=minFeature-1e-9 &&
    c.seat-lower>=minFeature && c.z+c.diameter/2>gap &&
    spec.length/2-c.bore/2>=minFeature && c.bore>c.diameter;
}

// Both side profiles continue the existing lower flanks. The centre has
// an open groove, so it must have its own profile and volume calculation.
export function steppedSections(spec,halves) {
  const z = spec.top;
  const center = [[-foot,0],[foot,0],[foot,ledge],[neck,ledge],[neck,z],
    [-neck,z],[-neck,ledge],[-foot,ledge]];
  const jaws = halves.map((points,i)=>{
    const sign = i?1:-1;
    const wall = (i?points:points.toReversed()).slice(1,-1);
    const jaw = [[sign*lower,0],...wall,[sign*upper,z],[sign*upper,lip],[sign*lower,lip]];
    return i?jaw:jaw.reverse();
  });
  return [jaws[0],center,jaws[1]];
}

export function faceSide(spec,y) {
  if (!spec.tripart?.active) return Math.sign(y-spec.seam);
  return Math.abs(y)<=neck ? 0 : Math.sign(y);
}

export const upperLanes = base=>[[-neck,neck],[upper,base.max],[base.min,-upper]];

export function steppedMargin(p) {
  const y = Math.abs(p.y);
  return Math.max(neck-y,y-upper)-p.dy;
}

// A blind pocket on a side wing can enter the void above the centre's foot.
// Check each tool's own reach, including rotated slots, against the lip.
export function lipConflict(spec,p,floor) {
  if (!spec.tripart?.active || !p.face || Math.abs(p.y)<=neck) return false;
  return p.openings.some(t=>{
    const dy = t.dy ?? t.radius+Math.abs(Math.sin((t.angle??0)*Math.PI/180))*(t.travel??0)/2;
    return Math.abs(p.y+t.y)-dy<lower+minFeature-1e-9 && spec.roof-t.depth<lip+floor-1e-9;
  });
}

// Pending references always come from the other layout. Returning to it
// restores that association. Other manual points retain their local X/Y.
export function clearPending(draft,block,id) {
  if (!draft.tripart?.pending.length) return draft;
  const {tripart,...rest} = draft;
  const pending = tripart.pending.filter(p=>p.block!==block || (id && p.id!==id));
  if (pending.length===tripart.pending.length) return draft;
  return tripart.active || pending.length ? {...rest,tripart:{...tripart,pending}} : rest;
}

export function consistentTargets(clamp,tripart) {
  const keys = new Set();
  return tripart.pending.every(({block:target,id,side})=>{
    const key = target+':'+id;
    const block = clamp.blocks?.find(b=>b.id===target);
    if (keys.has(key) || block?.mode!=='manual' || !faceKinds.includes(block.kind) || !block.items.some(i=>i.id===id) ||
        (tripart.active && side===0)) return false;
    keys.add(key);
    return true;
  });
}
