import { blocksPin } from './axial.js';
import { section, toMM, topWidth } from './reference.js';
import { lengthPlan } from './rail.js';
import { short, closureZ } from './operations.js';
import { screws } from './fixing-catalog.js';

// Nominal hardware shared by the clamp and the removable stops. No hardware STL.
export const m4 = Object.freeze({
  diameter:4, length:30, thread:20, head:screws.M4.head, headHeight:screws.M4.headHeight,
  nutFlats:7, nutThickness:3.2, nutCornersMin:7.66, bore:screws.M4.diameter, z:closureZ,
});
export const stop = Object.freeze({
  kind:'stop', length:9.8, width:25.4, top:5.6, bottom:-5.4, gap:.3,
});
export const sides = Object.freeze(['left','right']);

export function validRequests(list) {
  return Array.isArray(list) && list.length>=1 && list.length<=2 &&
    Array.from(list).every(p=>p?.kind===stop.kind && sides.includes(p.side) && Object.keys(p).length===2) &&
    new Set(list.map(p=>p.side)).size===list.length;
}

export function withStop(design,side,enabled) {
  if (!sides.includes(side)) throw new Error('archive');
  const {auxiliaries=[],...support} = design;
  const active = sides.filter(s=>s===side ? enabled : auxiliaries.some(p=>p.side===s));
  return active.length ? {...support,auxiliaries:active.map(s=>({kind:stop.kind,side:s}))} : support;
}

// Keep identity even if the rail is absent or its dimensions are incomplete.
export function requestedStops(design) {
  if (!Object.hasOwn(design,'auxiliaries')) return [];
  if (!validRequests(design.auxiliaries)) throw new Error('archive');
  const {rail} = design;
  const count = rail && lengthPlan(rail.driver,rail.value).count;
  return sides.filter(s=>design.auxiliaries.some(p=>p.side===s)).map(side=>{
    const index = count ? (side==='left' ? 0 : count-1) : null;
    const x = count ? toMM((2*index+1-count)*section.pitch/2) : 0;
    return {side,id:'stop_'+side,index,x};
  });
}

// A band reserves the vertical passage. In addition to the entire slide,
// keep the lateral approach to the M4 head and nut clear on their own sides.
export function blocksStop(cut,{x,side}) {
  if (cut.kind==='axial') return blocksPin(cut,x,m4);
  const dx = (cut.x-x)*(side==='left'?1:-1);
  if (cut.headHeight===undefined) {
    const radius = cut.y<0 ? m4.head/2 : m4.nutFlats/Math.sqrt(3);
    if (short(Math.abs(dx)-cut.dx-radius)) return true;
  } else if (!short(stop.bottom+toMM(section.clearance)-cut.headHeight)) return false;
  return short(dx-cut.dx-stop.length/2) && short(Math.abs(cut.y)-cut.dy-stop.width/2);
}

export function resolveStops(design,{spec,mount,clamp}) {
  const requests = requestedStops(design);
  for (const p of requests) {
    if (!design.rail) p.code = 'stopNeedsRail';
    else if (design.rail[p.side]!=='none') p.code = 'stopEnd';
    else if (spec) {
      if (requests.length===2 && spec.centers.length===1) p.code = 'stopShared';
      else if (mount && short(Math.abs(mount.x-p.x)-(clamp.length+stop.length)/2)) p.code = 'stopClamp';
      else if (spec.cuts.some(cut=>cut.kind==='axial' && blocksStop(cut,p))) p.code = 'axialStop';
      else if (spec.cuts.some(cut=>blocksStop(cut,p))) p.code = 'stopAccess';
    }
  }
  return requests;
}

// YZ cavity. Relief is measured along Y on the flanks and along Z at the roof.
export function stopSection() {
  const {gap,bottom,width,top} = stop;
  const outer = toMM(section.outside)/2, half = toMM(topWidth)/2;
  const low = toMM(section.lower)-(outer-toMM(section.gauge)/2);
  const wall = [[half,gap],[outer+gap,half-outer],[outer+gap,-low],[outer+low+bottom+gap,bottom]];
  return [...wall.toReversed().map(([y,z])=>[-y,z]),...wall,
    [width/2,bottom],[width/2,top],[-width/2,top],[-width/2,bottom]];
}
