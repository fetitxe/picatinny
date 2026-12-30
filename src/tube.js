import { section, toMM, ticks, minFeature } from './reference.js';
import { joinPads } from './lugs.js';
import { screws } from './fixing-catalog.js';

export const tubeDefaults = ()=>({enabled:true,diameter:'25',chord:'15.6718',band:false,x:'0'});
export const bridgeLength = 20, bridgeFloor = 4;
const neck = toMM(section.neck), deck = -toMM(section.clearance);
const short = n=>n<minFeature-1e-9;

export const loopDefaults=()=>({enabled:true,count:2,span:'5.2',gap:'1.8'});
export const tubeRange=Object.freeze({min:15,max:1000});
export function autoChord(value) {
  const d=ticks(value);
  return String(d>=150000?Math.min(neck,toMM(Math.floor(d*.8))):neck);
}

// Each transverse passage is a tunnel in the solid web above the seat.
// It stays below the rail datum. Thread a flexible tie from side to side.
function tieStations(t,spec,row,errors) {
  if (!row?.enabled) return;
  const {count}=row, dx=toMM(ticks(row.span))/2, dz=toMM(ticks(row.gap))/2;
  for (const [field,v] of [['tubeSpan',row.span],['tubeGap',row.gap]]) {
    if (ticks(v)===null) errors.push({field,code:'decimal'});
    else if (short(toMM(ticks(v)))) errors.push({field,code:'range',min:minFeature,max:spec.length});
  }
  if (short(t.min-2*dz-minFeature)) errors.push({field:'thickness',code:'loopHeight',min:2*dz+2*minFeature});
  if (errors.length) return;
  const guard=minFeature, edge=spec.length/2-dx-guard;
  const intervals=t.band?[[-edge,t.x-bridgeLength/2-dx-guard],[t.x+bridgeLength/2+dx+guard,edge]]:[[-edge,edge]];
  const available=intervals.map(([a,b])=>b<a-1e-9?0:1+Math.floor((b-a+1e-9)/(2*dx+guard)));
  const sizes=available.map(()=>0);
  for (let i=0;i<count;i++) {
    const next=available.map((n,j)=>n<=sizes[j]?-1:(intervals[j][1]-intervals[j][0]+2*dx)/(sizes[j]+1));
    if (Math.max(...next)<0) {errors.push({field:'tubeCount',code:'loopSpace'});return;}
    sizes[next.indexOf(Math.max(...next))]++;
  }
  t.loops=intervals.flatMap(([a,b],i)=>Array.from({length:sizes[i]},(_,j)=>({
    x:a+(b-a)*(j+.5)/sizes[i],dx,dz,z:deck-t.min/2
  })));
}
export function tubeDimensions(tube,spec,errors) {
  function read(key,field,min,max) {
    const n = ticks(tube[key]);
    if (n===null) errors.push({field,code:'decimal'});
    else if (tube.enabled && (toMM(n)<min || toMM(n)>max)) errors.push({field,code:'range',min,max});
    return n===null ? NaN : toMM(n);
  }
  const diameter = read('diameter','tubeDiameter',tubeRange.min,tubeRange.max);
  const chord = read('chord','tubeChord',8,neck);
  const x = read('x','tubeX',-999999.9999,999999.9999);
  if (!tube.enabled) {
    if (tube.loops?.enabled || tube.band) errors.push({field:'tubeEnabled',code:'tubeNeedsSeat'});
    return;
  }
  if (!errors.length && chord>=diameter) errors.push({field:'tubeChord',code:'tubeTangent'});
  if (errors.length) return;
  const r = diameter/2, half = chord/2, a = Math.asin(chord/diameter);
  const sag = half**2/(r+Math.sqrt((r-half)*(r+half)));
  const min = spec.base.thickness;
  const y = Math.max(22,r+6), span = y+6;
  // Tangents around the control cylinder, including at the crown and endpoints.
  const n = Math.ceil(a/Math.min(.0035,Math.sqrt(.0008/r))), step = a/n;
  const segment = r*r*(2*n*Math.tan(step/2)-Math.sin(a)*Math.cos(a));
  const z = deck-min-r;
  const t = {diameter,chord,r,half,sag,min,z,n,step,segment,x,y,span,band:tube.band};
  spec.tube = t;
  spec.base.thickness = min+sag;
  tieStations(t,spec,tube.loops,errors);
  if (tube.band) {
    const {base}=spec;
    const strip=base.strip??{min:base.min,max:base.max,width:base.width};
    const pads=[-1,1].map(side=>({side,x,length:bridgeLength,
      reach:span-(side<0?-strip.min:strip.max)})).filter(p=>p.reach>1e-9);
    if(pads.length) {
      t.strip=strip;
      t.pads=joinPads([...(base.pads??[]),...pads]);
      base.strip=strip;
      base.pads=t.pads;
      base.stepped=true;
      base.min=Math.min(-span,base.min);
      base.max=Math.max(span,base.max);
      base.width=base.max-base.min;
    }
    if (Math.abs(x)+bridgeLength/2>spec.length/2+1e-9)
      errors.push({field:'tubeX',code:'tubeLength',min:bridgeLength+2*Math.abs(x)});
  }
}

// Outer YZ boundary of a solid. The lower bridge mirrors the Rail seat in Z.
export function tubeSection(t,left,right,lower=false) {
  const sign = lower?-1:1, {half,n,step,r,z} = t;
  const back = lower ? z-r-bridgeFloor : deck;
  const lip = z+sign*(r-t.sag);
  const profile = [[left,lip]];
  if (left< -half-1e-9) profile.push([-half,lip]);
  for (let i=-n;i<n;i++) {
    const a = (i+.5)*step, radius = r/Math.cos(step/2);
    profile.push([radius*Math.sin(a),z+sign*radius*Math.cos(a)]);
  }
  if (right>half+1e-9) profile.push([half,lip]);
  profile.push([right,lip],[right,back],[left,back]);
  return lower ? profile.reverse() : profile;
}

export function tubeHoles(t) {
  const m = screws.M4;
  return [-1,1].map(side=>({kind:'tubeBand',id:side<0?'a':'b',x:t.x,y:side*t.y,
    headHeight:m.headHeight,head:m.head/2,dx:m.head/2,dy:m.head/2,radius:m.diameter/2}));
}

// Keep underside access clear of the projected tube and removable bridge.
// Top-only inserts can use the flat wings above them but never a bolt path.
export function tubeConflict(t,p) {
  if (!t) return;
  if (t.loops?.some(h=>short(Math.abs(h.x-p.x)-h.dx-p.dx))) return 'loopConflict';
  const reach = Math.abs(p.y)-p.dy;
  if (short(reach-t.half)) return 'tubeCurve';
  const below = !p.blind || p.face;
  if (below && short(reach-t.r)) return 'tubeAccess';
  if (t.band) {
    const dx = Math.abs(p.x-t.x)-p.dx;
    if ((below && short(dx-bridgeLength/2) && short(reach-t.span)) ||
        (short(dx-6) && short(Math.abs(Math.abs(p.y)-t.y)-p.dy-6))) return 'tubeBolt';
  }
}

export function bridgeSpec(t) {
  const thickness = bridgeFloor+t.sag, bottom = t.z-t.r-bridgeFloor;
  return {length:bridgeLength,base:{min:-t.span,max:t.span,width:2*t.span,thickness},
    corners:[],cuts:tubeHoles(t),bottom,top:bottom+thickness};
}

export function tubeFeatures(spec) {
  const t=spec.tube;
  const strip=t?.strip??spec.base.strip??spec.base;
  const pads=t?.pads??spec.base.pads??[];
  const tunnels=(t?.loops??[]).map(h=>{
    const overhang=pads.reduce((area,p)=>area+p.reach*Math.max(0,
      Math.min(p.x+p.length/2,h.x+h.dx)-Math.max(p.x-p.length/2,h.x-h.dx)),0);
    return {
      origin:[h.x-h.dx,spec.base.min-1,h.z-h.dz],
      size:[2*h.dx,spec.base.width+2,2*h.dz],
      volume:2*h.dz*(2*h.dx*strip.width+overhang)
    };
  });
  return {strip,pads,tunnels};
}
