import { axesOf } from './fastening.js';
import { lidSection,lidTarget } from './lid.js';
import { hookSection } from './hook.js';
import { endTools } from './ends.js';
import { closure,clampSections } from './assembly.js';
import { halfSurface,hexagon,controlHalf,controlCenter,controlStop } from './assembly-geometry.js';
import { bodiesFor } from './inventory.js';
import { control } from './rail-geometry.js';
import { profile,section,toMM,topWidth } from './reference.js';
import { zoneRules } from './zones.js';
import { bridgeSpec,tubeFeatures } from './tube.js';
import { stop,stopSection } from './auxiliary.js';
import { visitCuts,loss } from './cuts.js';

const disk = r=>Math.PI*r*r;
function circularSegment({half,r}) {
  const u = half/r;
  return r*r*(Math.asin(u)-u*Math.sqrt(1-u*u));
}

// Analytic control volumes, separately from the STEP builder and from STL facets.
export function stepTarget({spec,clamp},{id,owner,origin:[x],side,role}) {
  if (id==='rail') {
    const tube = spec.tube;
    return control(tube?{...spec,tube:{...tube,segment:circularSegment(tube)}}:spec,disk);
  }
  if (id==='tube_bridge') {
    const t = spec.tube, b = bridgeSpec(t);
    return {min:[x-b.length/2,-t.span,b.bottom],max:[x+b.length/2,t.span,b.top],
      volume:(b.base.width*b.base.thickness-circularSegment(t))*b.length-loss(b,disk)};
  }
  if (role==='lid') return lidTarget(clamp.hook,x);
  if (owner==='clamp') return side?controlHalf(clamp,side<0?0:1,x,true):controlCenter(clamp,x,true);
  if (role==='stop') return controlStop(x,true);
  throw new Error('unsupported');
}

function fastenings(ops,spec,top,origin=0) {
  const tools = [];
  function prism(path,h,x,y,z) {
    tools.push(ops.prism(path.map(([u,v])=>[origin+x+u,y+v,z]),[0,0,h]));
  }
  function opening(t,h,x,y,z) {
    const a = (t.angle??0)*Math.PI/180, ca = Math.cos(a), sa = Math.sin(a);
    if (!t.radius) {
      const corners = [[-t.dx,-t.dy],[t.dx,-t.dy],[t.dx,t.dy],[-t.dx,t.dy]];
      prism(corners.map(([u,v])=>[ca*u-sa*v,sa*u+ca*v]),h,x,y,z);
    } else if (t.travel) {
      tools.push(ops.slot(origin+x,y,z,t.radius,t.travel,a,h));
    } else tools.push(ops.cylinder([origin+x,y,z],[0,0,1],t.radius,h));
  }
  visitCuts(spec,top,{
    prism, opening,
    // Rectangular through-openings already have their extents in project axes.
    through:(p,...args)=>opening(p.radius?p:{dx:p.dx,dy:p.dy},...args),
    sink:(small,big,h,x,y,z)=>tools.push(ops.cone(origin+x,y,z,small,big,h)),
  });
  return tools;
}

const alongX = (ops,path,x,length)=>ops.prism(path.map(([y,z])=>[x,y,z]),[length,0,0]);
const seat = (ops,t,x,len)=>ops.cylinder([x-1,0,t.z],[1,0,0],t.r,len+2);

function rail(ops,spec) {
  const {left,right,base,length,centers,tube} = spec;
  const start = -length/2, z = -toMM(section.clearance), bottom = z-base.thickness;
  const width = toMM(section.outside), groove = toMM(section.groove), depth = toMM(section.depth);
  const top = toMM(topWidth);
  // Cut each free end on a short prism. A cut spanning the full rail can
  // lose a trim at the tangent even when its bounding box is correct.
  const detached = end=>ops.localEnds && end.smooth && end.kind==='free';
  const lo = detached(left)?0:left.length, hi = detached(right)?0:right.length;
  const blank = alongX(ops,profile,start-lo,ops.localEnds?length+lo+hi:spec.total);
  const {strip,pads,tunnels}=tubeFeatures(spec);
  const additions = [ops.box([start,strip.min,bottom],[length,strip.width,base.thickness])];
  for (const p of pads) additions.push(ops.box([
    p.x-p.length/2,p.side<0?strip.min-p.reach:strip.max,bottom],[p.length,p.reach,base.thickness]));
  for (const [end,x] of [[left,start-left.length],[right,-start]]) {
    if (end.rise) additions.push(ops.box([x,-top/2,0],[end.length,top,end.rise]));
  }
  const cuts = centers.map(x=>ops.box([x-groove/2,-width/2-1,-depth],[groove,width+2,depth+1]));
  const trims = new Map();
  endTools(spec,false,(path,origin,sign,flank,...args)=>{
    const end=sign===-1?left:right;
    if(!detached(end)) cuts.push(ops.endTool(path,origin,sign,flank,...args));
    else {
      if(!trims.has(sign)) trims.set(sign,{sides:[],faces:[]});
      trims.get(sign)[flank?'sides':'faces'].push(ops.endTool(path,0,sign,flank,...args));
    }
  });
  for (const [sign,{sides,faces}] of trims) {
    const end=sign===-1?left:right;
    const at=sign===-1?-end.length:0;
    const part=ops.cut(ops.cut(alongX(ops,profile,at,end.length),sides),faces);
    additions.push(ops.translate(part,sign*length/2));
  }
  for (const h of tunnels) cuts.push(ops.box(h.origin,h.size));
  if (tube) cuts.push(seat(ops,tube,start,length));
  return ops.cut(ops.fuse(blank,additions),[...cuts,...fastenings(ops,spec,z)]);
}

function clampBody(ops,spec,{id,side,origin:[x]}) {
  const i = bodiesFor(spec).findIndex(p=>p.id===id);
  if (i<0) throw new Error('unsupported');
  let body = alongX(ops,clampSections(spec)[i],x-spec.length/2,spec.length);
  const end = spec.width/2+1;
  const closure=spec.closure;
  const tools = [];
  if (side<0 && spec.wall) {
    const {length,height,thickness,y,hole}=spec.wall;
    body=ops.fuse(body,[ops.box([x-length/2,y,spec.top],[length,thickness,height])]);
    if (hole) tools.push(ops.cylinder([x+hole.x,y-1,hole.z],[0,1,0],hole.radius,thickness+2));
  }
  for (const u of axesOf(spec)) {
    const axis=x+u;
    tools.push(ops.cylinder([axis,-end,closure.z],[0,1,0],closure.bore/2,2*end));
    if(side<0 && !spec.drive)
      tools.push(ops.cylinder([axis,-end,closure.z],[0,1,0],closure.headPocket/2,end-closure.seat));
    if(side>0) {
      const at=spec.drive?.seat??closure.seat;
      const path=hexagon(closure.nutPocket,closure.z).map(([v,z])=>[axis+v,at,z]);
      tools.push(ops.prism(path,[0,end-at,0]));
    }
  }
  if (spec.raised) {
    const at=x+spec.raised.x,z=spec.raised.z;
    tools.push(ops.cylinder([at,-end,z],[0,1,0],closure.bore/2,2*end));
    if (side<0) tools.push(ops.cylinder([at,-end,z],[0,1,0],closure.headPocket/2,end-closure.seat));
    if (side>0) tools.push(ops.prism(hexagon(closure.nutPocket,z).map(([u,h])=>[at+u,closure.seat,h]),[0,end-closure.seat,0]));
  }
  for (const [a,b] of spec.zones?.gaps??[]) {
    const lo = a===-spec.length/2?a-1:a, hi = b===spec.length/2?b+1:b;
    tools.push(ops.box([x+lo,-end,spec.bottom-1],[hi-lo,2*end,zoneRules.relief-spec.bottom+1]));
  }
  body=ops.cut(body,[...tools,...fastenings(ops,halfSurface(spec,side),spec.top,x)]);
  // Finish the carrier before fusing the overhang. Bevel tools extend past its edge.
  if (side<0 && spec.hook) {
    const h=spec.hook;
    body=ops.fuse(body,[alongX(ops,hookSection(h),x+h.lo,h.length)]);
  }
  return body;
}

export function construct(ops,{spec,clamp},entry) {
  const {id,owner,role,origin:[x]} = entry;
  if (id==='rail') return rail(ops,spec);
  if (id==='tube_bridge') {
    const t = spec.tube, b = bridgeSpec(t), start = x-b.length/2;
    const blank = ops.box([start,-t.span,b.bottom],[b.length,b.base.width,b.base.thickness]);
    return ops.cut(blank,[seat(ops,t,start,b.length),...fastenings(ops,b,b.top)]);
  }
  if (role==='lid') return alongX(ops,lidSection(clamp.hook),x+clamp.hook.lo,clamp.hook.length);
  if (owner==='clamp') return clampBody(ops,clamp,entry);
  if (role==='stop') {
    const body = alongX(ops,stopSection(),x-stop.length/2,stop.length);
    return ops.cut(body,[ops.cylinder([x,-stop.width/2-1,closure.z],[0,1,0],closure.bore/2,stop.width+2)]);
  }
  throw new Error('unsupported');
}
