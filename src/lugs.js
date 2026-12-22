import { section, minFeature, ticks, toMM, SCALE } from './reference.js';

export const lugSides = Object.freeze(['negative','positive']);
export const coreHalf = toMM(section.neck/2);
const guard = Math.round(minFeature*SCALE);
const defaultSide = ()=>({enabled:true,count:2,span:'18',reach:'16',centers:null});
export const defaultLugs = ()=>({negative:defaultSide(),positive:defaultSide()});

const exact = (obj,keys)=>obj && !Array.isArray(obj) && typeof obj==='object' &&
  Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k));
export function validLugs(lugs) {
  const keys = lugs?.expanded===true ? [...lugSides,'expanded'] : lugSides;
  return exact(lugs,keys) && lugSides.every(side=>{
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

// Growth and reach share a budget on each side. Keep half ticks on
// symmetric strips until the editable reach is bounded to whole ticks.
export function stripGrowth(rail) {
  if (rail.base!=='expanded' && !(rail.base==='lugs' && rail.lugs?.expanded)) return [0,0];
  if (rail.independent) return lugSides.map(side=>ticks(rail[side]));
  const width = ticks(rail.width);
  const half = width===null ? null : (width-section.neck)/2;
  return [half,half];
}

export function regenerateLugs(rail,side,length) {
  const row = rail.lugs[side];
  const reach = ticks(row.reach);
  const growth = stripGrowth(rail)[lugSides.indexOf(side)];
  if (growth===null || reach===null || reach<guard || reach+growth>100*SCALE || !automaticCenters(length,row).length)
    return {error:'lugSpace'};
  return {candidate:changeLug(rail,side,{centers:null})};
}

// Pads project from the solid strip. Along each side the outer edge
// alternates between the strip and the tips of the pads.
export function lugBase(lugs,length,errors,growth) {
  if (!validLugs(lugs)) throw new Error('invalidFile');
  const [negative,positive] = growth.map(n=>section.neck/2+n);
  const strip = {min:-toMM(negative),max:toMM(positive),width:toMM(negative+positive)};
  const pads = [], edges = {negative,positive};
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
    const max = Math.floor(100*SCALE-growth[lugSides.indexOf(lug)]);
    if (reach!==null && reach<guard) issue('reach','range',minFeature,100);
    else if (reach!==null && reach>max) issue('reach',lugs.expanded?'lugBudget':'range',minFeature,toMM(max));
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
    edges[lug] += reach;
  }
  return {min:-toMM(edges.negative),max:toMM(edges.positive),width:toMM(edges.negative+edges.positive),strip,pads};
}

// A footprint can straddle the join. For a disk measure to the nearest
// re-entrant corner, not to the corner of its bounding square.
export function padMargin(base,p) {
  if (!base.pads) return Infinity;
  let pad = Infinity;
  for (const sign of [-1,1]) {
    const inner = sign<0 ? -base.strip.min : base.strip.max;
    let best = inner-sign*p.y-p.dy;
    for (const q of base.pads) if (q.side===sign) {
      const end = q.length/2-Math.abs(p.x-q.x);
      const margin = p.head && end>0
        ? Math.hypot(end,Math.max(0,inner-sign*p.y))-p.head
        : end-p.dx;
      best = Math.max(best,margin);
    }
    pad = Math.min(pad,best);
  }
  return pad;
}

// Signed Y at a uniform mouth. An opening touching or straddling a
// step cannot be cut to an average depth. Require the guard on both sides.
export function exitEdge(base,p) {
  const sign = Math.sign(p.y);
  const outer = sign<0 ? base.min : base.max;
  if (!base.pads) return outer;
  // M5 has a wider head than its channel. Check the head separately at the bore.
  const half = p.flats/2;
  for (const q of base.pads) if (q.side===sign) {
    const inside = q.length/2-Math.abs(q.x-p.x);
    if (inside-half>=minFeature-1e-9) return outer;
    if (inside+half> -minFeature+1e-9) return null;
  }
  return sign<0 ? base.strip.min : base.strip.max;
}
