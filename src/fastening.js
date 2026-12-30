import {section,toMM,ticks,minFeature,SCALE} from './reference.js';
import {cam,knob,boltLengths,hexHead} from './controls.js';
import {closureFor} from './closure.js';

const pitch=toMM(section.pitch);
const snap=x=>Math.round(x*SCALE)/SCALE;
export function bodyMinimum(body) {
  const c=closureFor(body);
  // Keep the seat and some engagement of the anti-rotation pocket. A
  // projecting head, nut or tip is an envelope to check, not a cut.
  const reach=body.control==='cam'?cam.washer+cam.recess+cam.thread-1:knob.height;
  const width=body.control?boltLengths[0]+hexHead.depth-reach:2*(c.seat+minFeature);
  return {width:snap(width),
    height:snap(Math.max(body.tripart?.active?3.8:0,c.z+Math.max(c.headPocket,c.nutPocket)/2)-c.bottom+minFeature)};
}
export function projections(spec) {
  const c=spec.closure, half=spec.width/2;
  return spec.drive?[0,0]:[c.seat+c.headHeight-half,c.length-c.seat-half].map(n=>Math.max(0,snap(n)));
}
function spacing(body) {
  // Adjacent independent sweeps must be disjoint even with one lever
  // open while the other moves. Controls point towards positive X.
  return body.control==='cam'?cam.arm+cam.half+cam.radius+minFeature:
    body.control==='knob'?2*knob.radius+minFeature:2*closureFor(body).band+minFeature;
}
function ranges(body,length,zones,raised) {
  const d=closureFor(body).band+minFeature;
  let intervals=(zones?.pads??[{lo:-length/2,hi:length/2}])
    .map(p=>[p.lo+d,p.hi-d]).filter(([a,b])=>a<=b);
  if(raised) intervals=intervals.flatMap(([a,b])=>[[a,Math.min(b,raised.x-2*d)],[Math.max(a,raised.x+2*d),b]]).filter(([a,b])=>a<=b);
  return intervals;
}
// Reserve the rightmost feasible stations before balancing the interior.
function spacedRow(slots,count,distance) {
  if(slots.length<count) return;
  const last=slots.at(-1),first=slots[0], row=[first];
  const latest=[last];
  for(let i=1;i<count;i++){
    const prev=slots.findLast(x=>x<=latest[0]-distance+1e-9);
    if(prev==null) break;
    latest.unshift(prev);
  }
  if(latest.length!==count) return;
  let deviation=0;
  for(let i=1;i<count;i++){
    const goal=first+(last-first)*i/(count-1);
    const options=slots.filter(x=>x>=row.at(-1)+distance-1e-9 && x<=latest[i]+1e-9);
    const next=options.reduce((a,b)=>Math.abs(a-goal)<=Math.abs(b-goal)?a:b);
    row.push(next);
    deviation+=Math.abs(next-goal);
  }
  const value=(last-first)*100-Math.abs(last+first)-deviation/100;
  return {row,value};
}
function distribute(intervals,count,distance) {
  // Feasibility changes only when a pitch lattice meets an interval
  // endpoint. Also test centred lattices and the interior of every cell.
  const phase=x=>((x%pitch)+pitch)%pitch;
  const stops=[0,pitch/2,pitch,...intervals.flat().map(phase)].sort((a,b)=>a-b);
  const phases=[...stops,...stops.slice(1).map((b,i)=>(b+stops[i])/2)];
  let best,score=-Infinity;
  for(const s of phases){
    const slots=intervals.flatMap(([a,b])=>{
      const xs=[];
      for(let i=Math.ceil((a-s-1e-8)/pitch);i*pitch+s<=b+1e-8;i++) {
        const x=snap(i*pitch+s);
        if(x>=a-1e-9 && x<=b+1e-9) xs.push(x);
      }
      return xs;
    });
    const candidate=spacedRow(slots,count,distance);
    if(!candidate) continue;
    const {row,value}=candidate;
    if(value>score+1e-8){score=value;best=row;}
  }
  return best;
}
export function closurePattern(body,length,zones,raised,errors=[]) {
  const {count=1,centers=null}=body.fastening??{};
  const issue=(code,field='boltCount',min)=>errors.push({component:'clamp',field,code,min});
  const intervals=ranges(body,length,zones,raised), distance=spacing(body);
  const fallback=[zones?.locator.x??0];
  if(!Number.isInteger(count)||count<1||count>64) {issue('boltSpace');return fallback;}
  if(centers!==null) {
    if (centers.length!==count) issue('boltMismatch');
    const xs=centers.map((s,i)=>{
      const v=ticks(s);
      if(v===null) issue('decimal','boltX'+i);
      return toMM(v);
    });
    xs.forEach((x,i)=>{
      if(!intervals.some(([a,b])=>x>=a-1e-9 && x<=b+1e-9)) issue('boltPad','boltX'+i);
      if(xs.slice(0,i).some(u=>Math.abs(u-x)<distance-1e-9)) issue('boltMotion','boltX'+i,distance);
      if(i && (ticks(centers[i])-ticks(centers[0]))%section.pitch) issue('boltPitch','boltX'+i);
    });
    return xs;
  }
  if(count===1) return fallback;
  const row=distribute(intervals,count,distance);
  if(!row) issue('boltSpace');
  return row??fallback;
}
// Try alternative phases of the same lattice. Keep manual rows and the
// single locator fixed. Do not shift the body just to accommodate a stop.
export function alternateRow(body,spec,rail,usable,clear) {
  const {count,centers}=body.fastening??{};
  if(centers!==null || !(count>=2) || spec.axisErrors?.length || !spec.axes) return;
  const bands=ranges(body,spec.length,spec.zones,spec.raised);
  const half=spec.length/2, step=spacing(body);
  const origins=new Set([0]);
  if(count>(rail?.centers.length??Infinity)) return;
  const offsets=[...bands.flat(),0,pitch/2,-pitch/2,...spec.axes];
  for(const p of spec.cuts) for(const side of [-1,1])
    offsets.push(p.x+side*(p.dx+spec.closureBand+minFeature+.0001));
  const slots=rail?.centers??Array.from({length:51},(_,i)=>(i-25)*pitch);
  for(const x of slots) for(const offset of offsets) {
    const v=snap(x-offset);
    if(!rail && Math.abs(v)>pitch) continue;
    if(rail && (half-v>rail.length/2+(rail.left.length||0)+1e-9 ||
                half+v>rail.length/2+(rail.right.length||0)+1e-9)) continue;
    origins.add(v);
  }
  const available=new Map();
  for(const origin of [...origins].sort((a,b)=>Math.abs(a)-Math.abs(b)||a-b)) {
    const local=[];
    for(const slot of slots) {
      const x=snap(slot-origin);
      if(Math.abs(x)>half || !bands.some(([a,b])=>x>=a-1e-9 && x<=b+1e-9)) continue;
      if(!available.has(x)) available.set(x,usable(x));
      if(available.get(x) && clear(origin,x)) local.push(x);
    }
    const selected=spacedRow(local,count,step);
    if(selected) return selected.row;
  }
}

export const axesOf=spec=>spec.axes??[spec.zones?.locator.x??0];
export const anchorOf=spec=>axesOf(spec)[0];
