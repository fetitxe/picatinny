import { resolveLid } from './lid.js';
import { ticks,toMM,minFeature,SCALE } from './reference.js';

// Basler 2200000620 specifies the cable diameter only. All other
// dimensions here are project conventions for a straight local segment.
export const hookRules=Object.freeze({gauge:3,depth:5,back:10,clearance:.3,extra:10});
export const defaultHook=()=>({enabled:true,length:'12',diameter:'5.7',x:null});
const short=d=>d<minFeature-1e-9;

export function resolveHook(draft,spec,errors=[]) {
  const b=draft.hook;
  if (!b?.enabled) return;
  const issue=(field,code,min,max)=>errors.push({field,code,min,max,component:'clamp'});
  if (draft.tripart?.active || draft.zones?.enabled) issue('hookEnabled','hookLayout');
  if (draft.control) issue('control','hookControl');
  if (draft.bracket?.enabled) issue('hookEnabled','hookWall');
  function number(field,value,min,max) {
    const n=ticks(value);
    if (n===null) issue(field,'decimal');
    else if (min!==undefined && (n<min*SCALE || n>max*SCALE)) issue(field,'range',min,max);
    else return toMM(n);
  }
  const length=number('hookLength',b.length,8,40);
  const diameter=number('hookDiameter',b.diameter,2,8);
  const x=number('hookX',b.x??'0');
  if (!spec || !length || !diameter || x===undefined) return;
  const {gauge,depth,back,clearance,extra}=hookRules;
  const lo=x-length/2,hi=x+length/2;
  const y=spec.base.min,inner=y+gauge,roof=spec.roof;
  const opening=diameter+2*clearance,outer=y-opening-gauge;
  const floor=roof+gauge,lip=floor+depth,top=roof+back;
  const radius=diameter/2;
  const cable={radius,y:y-opening/2,lo:lo-extra,hi:hi+extra,z:floor+radius,start:top+radius+clearance};
  const h={x,lo,hi,length,diameter,opening,y,inner,outer,roof,floor,lip,top,cable};
  if (b.lid) h.lid=resolveLid(h);
  return h;
}

// Single CCW section. Only [y,inner] touches the roof of A.
export function hookSection({y,inner,outer,roof,floor,lip,top}) {
  const edge=outer+hookRules.gauge;
  return [[outer,roof],[inner,roof],[inner,top],[y,top],[y,floor],[edge,floor],[edge,lip],[outer,lip]];
}

export function hookSupport(h,spec,bevel) {
  const margin=sign=>spec.corners.some(c=>c.side<0 && c.sign===sign)?bevel+minFeature:0;
  return h.lo>=-spec.length/2+margin(-1)-1e-9 && h.hi<=spec.length/2-margin(1)+1e-9 &&
    !short(spec.seam-spec.halfGap-(h.lid?.right??h.inner));
}

// Exact distance from the finite swept cylinder to an axis-aligned box.
// The disk centre travels along the entire vertical interval [z,start].
export function cableClearance(c,box) {
  const dx=Math.max(0,c.lo-box.x1,box.x0-c.hi);
  const dy=Math.max(0,c.y-box.y1,box.y0-c.y);
  const dz=Math.max(0,c.z-box.z1,box.z0-c.start);
  return Math.hypot(dx,Math.max(0,Math.hypot(dy,dz)-c.radius));
}

// Straps need an uninterrupted vertical corridor. On the Clamp the
// footprint also includes the approach to each vertical fixing.
export function hookConflict(h,p,origin=0) {
  if (!h) return false;
  const x=p.x-origin;
  const dx=Math.max(0,h.lo-x,x-h.hi),dy=Math.max(0,(h.lid?.left??h.outer)-p.y,p.y-(h.lid?.right??h.inner));
  if (short(p.head?Math.hypot(dx,dy)-p.head:Math.max(dx-p.dx,dy-p.dy))) return true;
  return short(cableClearance(h.cable,{x0:x-p.dx,x1:x+p.dx,y0:p.y-p.dy,y1:p.y+p.dy,
    z0:h.roof,z1:p.headHeight===undefined?Infinity:h.roof+p.headHeight}));
}

// The union of the disk at every height is a stadium. Use the same
// tessellation as the other circular installation envelopes.
export function sweptSection(c,n=128) {
  return [c.start,c.z].flatMap((height,i)=>Array.from({length:n/2+1},(_,k)=>{
    const a=i*Math.PI+2*k*Math.PI/n;
    return [c.y+c.radius*Math.cos(a),height+c.radius*Math.sin(a)];
  }));
}
