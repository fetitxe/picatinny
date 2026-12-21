import { section, toMM, ticks, minFeature } from './reference.js';
import { screws } from './fixing-catalog.js';

export const tubeDefaults = ()=>({enabled:true,diameter:'25',chord:'15.6718',band:false,x:'0'});
export const bridgeLength = 20, bridgeFloor = 4;
const neck = toMM(section.neck), deck = -toMM(section.clearance);
const short = n=>n<minFeature-1e-9;

export function tubeDimensions(tube,spec,errors) {
  function read(key,field,min,max) {
    const n = ticks(tube[key]);
    if (n===null) errors.push({field,code:'decimal'});
    else if (tube.enabled && (toMM(n)<min || toMM(n)>max)) errors.push({field,code:'range',min,max});
    return n===null ? NaN : toMM(n);
  }
  const diameter = read('diameter','tubeDiameter',15,40);
  const chord = read('chord','tubeChord',8,neck);
  const x = read('x','tubeX',-999999.9999,999999.9999);
  if (!tube.enabled) {
    if (tube.band) errors.push({field:'tubeEnabled',code:'tubeNeedsSeat'});
    return;
  }
  if (spec.base.pads) errors.push({field:'tubeEnabled',code:'tubeLugs'});
  if (!errors.length && chord>=diameter) errors.push({field:'tubeChord',code:'tubeTangent'});
  if (errors.length) return;
  const r = diameter/2, half = chord/2, a = Math.asin(chord/diameter);
  const sag = half**2/(r+Math.sqrt((r-half)*(r+half)));
  const min = spec.base.thickness;
  const y = Math.max(22,r+6), span = y+6;
  // Tangents around the control cylinder, including at the crown and endpoints.
  const n = Math.ceil(a/.0035), step = a/n;
  const segment = r*r*(2*n*Math.tan(step/2)-Math.sin(a)*Math.cos(a));
  const z = deck-min-r;
  const t = {diameter,chord,r,half,sag,min,z,n,step,segment,x,y,span,band:tube.band};
  spec.tube = t;
  spec.base.thickness = min+sag;
  if (tube.band) {
    if (Math.min(-spec.base.min,spec.base.max)<span-1e-9)
      errors.push({field:'tubeBand',code:'tubeWings',min:span,max:2*span});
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
