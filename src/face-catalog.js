import { faceKinds } from './fixing-catalog.js';
import { minFeature, ticks, toMM } from './reference.js';
import { floorRemaining } from './face-layout.js';

// See docs/FIJACIONES-DE-CARA.md. Every feature is a single reservation,
// even when its blind tools have different shapes and depths.
export { faceKinds };
export const isFace = kind=>faceKinds.includes(kind);
export const hasFaces = design=>[design.rail,design.clamp].some(d=>d?.blocks?.some(b=>isFace(b.kind)));
export const faceFloor = 1;
export const tapeWidth = 12.4;
const magnet = {radius:5.15,depth:3.2};
const pinlock = {pitch:15,travel:.4,radius:1.5,depth:5.2,seat:11,pilot:7.9375/2,drill:16};

function receiver(upper) {
  // Viewed from outside, +X is rightwards on both faces. Looking from
  // below reverses Y in the global frame, including the radial slot axis.
  const side = upper ? 1 : -1;
  const {pitch,travel,radius,depth,pilot,drill} = pinlock;
  const openings = [{x:0,y:0,radius:pilot,depth:drill}];
  for (let i=0;i<8;i++) {
    const a = i*Math.PI/4;
    openings.push({x:pitch/2*Math.cos(a),y:side*pitch/2*Math.sin(a),radius,depth,
      ...(i>=4 ? {travel,angle:side*i*45} : {})});
  }
  return openings;
}

export function faceShape(block,angle,upper=false) {
  const shape = {face:true,blind:true,headHeight:0};
  if (block.kind==='tape') {
    const span = toMM(ticks(block.span));
    const dx = (angle?tapeWidth:span)/2, dy = (angle?span:tapeWidth)/2;
    return {...shape,dx,dy,openings:[{x:0,y:0,dx,dy,depth:.3}]};
  }
  const disc = block.kind==='magnet';
  const head = disc ? magnet.radius : pinlock.seat;
  return {...shape,dx:head,dy:head,head,
    openings:disc ? [{x:0,y:0,...magnet}] : receiver(upper)};
}

export function faceIssues(block,spec) {
  const {kind} = block, issues = [];
  if (kind==='tape') {
    const n = ticks(block.span);
    if (n===null || toMM(n)<minFeature)
      issues.push({kind,field:'tape-span',code:n===null?'decimal':'tapeLength',min:minFeature});
  }
  if (spec) {
    const {openings} = faceShape(block,block.angle,spec.onClamp);
    const remaining = floorRemaining(spec,openings);
    if (remaining<faceFloor-1e-9) issues.push({kind,field:spec.onClamp?'clampHeight':'thickness',
      code:spec.onClamp?'faceRoof':'faceBase',
      min:Math.ceil((spec.base.thickness-remaining+faceFloor-(spec.tube?.sag??0)-1e-9)*10000)/10000});
  }
  return issues;
}
