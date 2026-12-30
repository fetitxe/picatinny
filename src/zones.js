import { isBand } from './fixing-catalog.js';
import { ticks, toMM, SCALE, minFeature } from './reference.js';

// The stock has a continuous roof at Z >= relief. Keep the two outside
// chamfers clear of every lower pad, even in a manually edited layout.
export const zoneRules = Object.freeze({edge:1,gap:1,relief:.5,min:10,max:120,first:2,last:6});
export const bodyLengthRange = Object.freeze([10,250]);
const r = zoneRules;
export const defaultZones = ()=>({enabled:true,count:2,span:'10',centers:null});
export const zoneCounts = Array.from({length:r.last-r.first+1},(_,i)=>i+r.first);
export const zoneValues = row=>[row.span,...(row.centers??[])];

export function uniformCenters(length,row) {
  const size = ticks(length), span = ticks(row.span), n = row.count;
  if (!zoneCounts.includes(n) || span<r.min*SCALE || span>r.max*SCALE || !size) return [];
  const edge = Math.floor((size-span)/2)-r.edge*SCALE;
  if (edge*2<(n-1)*(span+r.gap*SCALE)) return [];
  return Array.from({length:n},(_,i)=>{
    const x = edge*(2*i+1-n)/(n-1);
    return String(toMM(Math.sign(x)*Math.round(Math.abs(x))));
  });
}

// Keep editor order for identity. Geometry and measurements use a sorted copy.
export function resolveZones(draft,errors=[]) {
  const row = draft.zones;
  if (!row?.enabled) return;
  const {count,span,centers} = row;
  const size = ticks(draft.clampLength), width = ticks(span);
  const issue = (field,code,min,max)=>errors.push({field,component:'clamp',zone:true,code,min,max});
  const start = errors.length;
  if (!zoneCounts.includes(count)) issue('zoneCount','range',r.first,r.last);
  if (width===null) issue('zoneSpan','decimal');
  else if (width<r.min*SCALE || width>r.max*SCALE) issue('zoneSpan','range',r.min,r.max);
  const xs = (centers??uniformCenters(draft.clampLength,row)).map(ticks);
  xs.forEach((v,i)=>{ if (v===null) issue('zoneX'+i,'decimal'); });
  if (centers && centers.length!==count) issue('zoneCount','zoneMismatch',centers.length,count);
  if (!size || width===null || width<r.min*SCALE || width>r.max*SCALE || !zoneCounts.includes(count)) return;
  const edge = Math.floor((size-width)/2)-r.edge*SCALE;
  const pitch = width+r.gap*SCALE;
  if (edge*2<(count-1)*pitch) issue('zoneSpan','zoneSpace',
    toMM((count-1)*pitch+width+2*r.edge*SCALE+((count-1)*pitch%2)));
  if (edge>=0) xs.forEach((x,i)=>{
    if (x===null) return;
    if (Math.abs(x)>edge) issue('zoneX'+i,'range',-toMM(edge),toMM(edge));
    if (xs.slice(0,i).some(other=>other!==null && Math.abs(x-other)<pitch))
      issue('zoneX'+i,'zoneOverlap');
  });
  if (errors.length!==start || xs.length!==count) return;
  const half = toMM(width)/2;
  const pads = xs.map((v,id)=>({id,x:toMM(v),lo:toMM(v)-half,hi:toMM(v)+half})).sort((a,b)=>a.x-b.x);
  const locator = pads.reduce((a,b)=>Math.abs(a.x)<=Math.abs(b.x)?a:b);
  const end = toMM(size)/2;
  const gaps = pads.map(({lo},i)=>[i?pads[i-1].hi:-end,lo]);
  gaps.push([pads.at(-1).hi,end]);
  return {pads,gaps,locator,span:toMM(width),free:toMM(size-count*width)};
}

export function padClearance(zones,x,dx) {
  return Math.max(...zones.pads.map(p=>zones.span/2-Math.abs(x-p.x)-dx));
}

// Measure each blind opening separately. The deepest opening of a pattern
// may be on a pad while its shallow slots reach into the next gap.
export function zoneBottom(spec,p) {
  return Math.min(...p.openings.map(t=>{
    const dx = t.dx ?? t.radius+Math.abs(Math.cos((t.angle??0)*Math.PI/180))*(t.travel??0)/2;
    const overGap = padClearance(spec.zones,p.x+t.x,dx)<minFeature-1e-9;
    return spec.roof-t.depth-(overGap?r.relief:0);
  }));
}

export function zoneConflict(spec,p,floor) {
  if (!spec.zones || isBand(p.kind)) return;
  if (!p.face) return padClearance(spec.zones,p.x,p.dx)<minFeature-1e-9?'zoneFootprint':undefined;
  if (zoneBottom(spec,p)<floor-1e-9 && p.openings.every(t=>spec.roof-t.depth>=floor-1e-9))
    return 'zoneFloor';
}

export function regenerateZones(draft) {
  const length = ticks(draft.clampLength);
  if (length<bodyLengthRange[0]*SCALE || length>bodyLengthRange[1]*SCALE) return {error:'checkInputs'};
  const candidate = {...draft,zones:{...draft.zones,centers:null}};
  if (!resolveZones(candidate)) return {error:'zoneImpossible'};
  return {candidate};
}
