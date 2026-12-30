import { minFeature, section, toMM } from './reference.js';

// Commercial envelopes, nominal stack and digital reserves. See docs/ACCIONAMIENTOS.md.
// Coordinates for the handle are X relative to the bolt, D outwards from side A.
export const boltLengths = Object.freeze([40,45,50,60]);
export const hexHead = Object.freeze({flats:7,cornersMin:7.66,height:2.8,depth:3});
export const knob = Object.freeze({radius:8,boss:4,neck:6,height:9.5,travel:.7});
export const cam = Object.freeze({washer:1.5,radius:8,plate:7.5,arm:44,half:6,axis:13.2,
  travel:.5,adjust:2,recess:2.2,thread:8});
export const nameOf = key=>key==='knob'?'handKnob':key==='cam'?'quickCam':'originalBolt';
export function selectControl(body,key) {
  const {control,bolt,...rest} = body;
  return key==='standard'?rest:key==='m3'?{...rest,bolt:'M3'}:{...rest,control:key};
}

// All dimensions in the axial stack are nominal. Move the seat of the
// replaceable head within B, never the outer faces, pads or holes.
export function resolveControl(key,width) {
  if ((key!=='knob' && key!=='cam') || !Number.isFinite(width)) return null;
  const half = width/2;
  const quick = key==='cam';
  const base = quick ? cam.washer+cam.recess : 0;
  const [min,max,target] = quick ? [base+5,base+cam.thread-1,base+6] : [7.3,knob.height,knob.height];
  for (const length of boltLengths) {
    const low = Math.max(min,length-width+hexHead.depth);
    const high = Math.min(max,length-half-12.7);
    if (high<low-1e-9) continue;
    const tip = Math.max(low,Math.min(target,high));
    const seat = length-half-tip;
    return {key,half,length,tip,seat,depth:half-seat,engaged:tip-base,
      minOverlap:tip-base-(quick?cam.adjust+cam.travel:knob.travel),
      closed:quick?cam.washer+cam.axis+cam.adjust+cam.half:knob.height,
      open:quick?cam.washer+cam.axis+cam.adjust+cam.arm+cam.half:knob.height+knob.travel};
  }
  return null;
}

export function washerFlight(spec,z,bevel) {
  const end = spec.zones ? spec.zones.span/2 :
    spec.length/2-(spec.corners?.some(c=>c.side<0) ? bevel : 0);
  return Math.max(0,cam.radius-Math.min(z-spec.bottom,spec.top-z,end));
}

// Exact distance from a point to the quarter disk swept by all centre lines
// of the radial arm, including the full adjustment interval of the pivot.
function distanceToSector(x,y) {
  if (x<0) return Math.hypot(x,Math.max(-y,y-cam.arm,0));
  if (y<0) return Math.hypot(Math.max(0,x-cam.arm),y);
  return Math.max(0,Math.hypot(x,y)-cam.arm);
}

// Distance to the closest point of an axis-aligned rectangle. With the
// pivot interval subtracted this also covers every intermediate setting.
export function armDistance(x,d,dx,dd,pose='sweep') {
  const nearest = (lo,hi)=>lo>0?lo:hi<0?hi:0;
  const pivot = cam.washer+cam.axis;
  const travel = pose==='closed'?0:cam.travel;
  const u = nearest(x-dx,x+dx), v = nearest(d-dd-pivot-cam.adjust,d+dd-pivot+travel);
  if (pose==='closed') return Math.hypot(Math.max(-u,u-cam.arm,0),v);
  if (pose==='open') return Math.hypot(u,Math.max(-v,v-cam.arm,0));
  return distanceToSector(u,v);
}

// Rail straps have no upper limit. For screw heads only the part above
// the base matters. Use a circumscribing box for cuts with a round head.
export function controlObstacle(control,p,axis,z,pose='sweep') {
  const x = p.x-axis, d = -p.y-control.half;
  const top = p.headHeight===undefined?Infinity:p.headHeight-toMM(section.clearance);
  const close = distance=>distance<minFeature-1e-9;
  if (p.headHeight===undefined && p.y>0 && close(Math.abs(x)-p.dx-hexHead.flats/Math.sqrt(3)))
    return 'boltAccess';
  const radius = control.key==='cam'?cam.radius:knob.radius;
  if (d+p.dy < -minFeature || !close(z-radius-top)) return;
  // Direct withdrawal and insertion along Y use the entire 16 mm diameter.
  if (close(Math.abs(x)-p.dx-radius)) return 'handleAccess';
  if (control.key==='cam' && close(z-cam.half-top) &&
      close(armDistance(x,d,p.dx,p.dy,pose)-cam.half)) return 'armBlocked';
}

// The handle stays outside the solid. Retain the access corridor of a
// replaceable side nut and the contact area under A's knob or washer.
export function controlCut(spec,p) {
  if (!spec.control || p.y>=0) return false;
  const dx = Math.min(...(spec.axes??[spec.zones?.locator.x??0]).map(u=>Math.abs(p.x-u)))-p.dx;
  return !!p.flats && dx<(spec.control==='cam'?cam.radius:knob.radius)+minFeature-1e-9;
}
