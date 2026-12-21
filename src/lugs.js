import { section, minFeature, ticks, toMM, SCALE } from './reference.js';

export const lugSides = Object.freeze(['negative','positive']);
export const coreHalf = toMM(section.neck/2);
const guard = Math.round(minFeature*SCALE);
const defaultSide = ()=>({enabled:true,count:2,span:'18',reach:'16',centers:null});
export const defaultLugs = ()=>({negative:defaultSide(),positive:defaultSide()});

const exact = (obj,keys)=>obj && !Array.isArray(obj) && typeof obj==='object' &&
  Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k));
export function validLugs(lugs) {
  return exact(lugs,lugSides) && lugSides.every(side=>{
    const row = lugs[side];
    if (!exact(row,['enabled','count','span','reach','centers'])) return false;
    const {enabled,count,span,reach,centers} = row;
    return typeof enabled==='boolean' && Number.isInteger(count) && count>=1 && count<=4 &&
      typeof span==='string' && typeof reach==='string' && (centers===null ||
      (Array.isArray(centers) && centers.length>=1 && centers.length<=4 &&
        Array.from(centers).every(x=>typeof x==='string')));
  });
}

// Prefer cell midpoints. Near the packing limit reduce the whole pitch
// uniformly, keeping the outer guards and symmetry at 0.0001 mm precision.
export function automaticCenters(length,row) {
  const span = ticks(row.span);
  if (!length || span===null || span<guard) return [];
  const edge = Math.floor((length-span)/2)-guard;
  if (edge*2<(row.count-1)*(span+guard)) return [];
  const pitch = row.count===1 ? 0 : Math.min(length/row.count,2*edge/(row.count-1));
  return Array.from({length:row.count},(_,i)=>{
    const x = (2*i+1-row.count)*pitch/2;
    return String(toMM(Math.sign(x)*Math.round(Math.abs(x)+1e-8)));
  });
}

export function changeLug(rail,side,changes) {
  return {...rail,lugs:{...rail.lugs,[side]:{...rail.lugs[side],...changes}}};
}

export function regenerateLugs(rail,side,length) {
  const row = rail.lugs[side];
  const reach = ticks(row.reach);
  if (reach===null || reach<guard || reach>100*SCALE || !automaticCenters(length,row).length)
    return {error:'lugSpace'};
  return {candidate:changeLug(rail,side,{centers:null})};
}

// The central strip is always solid. Each usable side is a disjoint list
// of intervals and has one common outside Y edge for lateral nut access.
export function lugBase(lugs,length,errors) {
  if (!validLugs(lugs)) throw new Error('invalidFile');
  const pads = [], edges = {negative:coreHalf,positive:coreHalf};
  if (!lugSides.some(side=>lugs[side].enabled))
    errors.push({field:'lug-negative-enabled',lug:'negative',code:'lugEmpty'});
  for (const lug of lugSides) {
    const row = lugs[lug], sign = lug==='negative'?-1:1;
    const issue = (name,code,min,max)=>errors.push({field:'lug-'+lug+'-'+name,lug,code,min,max});
    const span = ticks(row.span), reach = ticks(row.reach);
    const centers = row.centers ?? automaticCenters(length,row);
    const xs = centers.map(ticks);
    if (span===null) issue('span','decimal');
    if (reach===null) issue('reach','decimal');
    xs.forEach((x,i)=>{ if (x===null) issue('x'+i,'decimal'); });
    if (!row.enabled) continue;
    if (reach!==null && (reach<guard || reach>100*SCALE)) issue('reach','range',minFeature,100);
    if (!length || span===null) continue;
    if (span<guard || span>length-2*guard) {
      issue('span','range',minFeature,toMM(length-2*guard));
      continue;
    }
    if (!centers.length) issue('span','lugSpace');
    else if (row.count!==centers.length) issue('count','lugCount',centers.length,row.count);
    const space = Math.floor((length-span)/2)-guard;
    for (const [i,x] of xs.entries()) {
      if (x===null) continue;
      if (Math.abs(x)>space) issue('x'+i,'range',-toMM(space),toMM(space));
      if (xs.slice(0,i).some(other=>other!==null && Math.abs(x-other)<span+guard))
        issue('x'+i,'lugOverlap');
      pads.push({side:sign,x:toMM(x),length:toMM(span),reach:toMM(reach)});
    }
    edges[lug] = toMM(section.neck/2+reach);
  }
  return {min:-edges.negative,max:edges.positive,width:toMM(Math.round((edges.negative+edges.positive)*SCALE)),pads};
}

export function padMargin(pads,p) {
  let best = -Infinity;
  for (const pad of pads) {
    if (pad.side===Math.sign(p.y))
      best = Math.max(best,pad.length/2-Math.abs(p.x-pad.x)-p.dx);
  }
  return best;
}
