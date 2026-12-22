import { ticks,toMM,minFeature,SCALE } from './reference.js';
import { screws } from './fixing-catalog.js';

// M-SP-1 external envelope only. No assumptions about the thread depth.
export const post = Object.freeze({radius:6.35,length:25.4,tool:4});
export const wallRanges = {length:[14,120],height:[14,80],thickness:[2,10]};
export const defaultBracket = ()=>({enabled:true,length:'20',height:'20',thickness:'4',through:false,point:null});
export function bracketPoint(b) {
  if (b.point) return b.point;
  const height=ticks(b.height);
  return {x:'0',z:height===null?'':String(toMM(Math.round(height/2)))};
}
const short = d=>d<minFeature-1e-9;

// X is local to the Clamp, Z is measured from the top of the original
// body. A manual point stays in this frame, including when its face is lost.
export function resolveBracket(draft,spec,errors=[]) {
  const b=draft.bracket;
  if (!b?.enabled) return;
  const issue=(field,code,min,max)=>errors.push({field,code,min,max,component:'clamp'});
  const values={};
  for (const [k,[min,max]] of Object.entries(wallRanges)) {
    const field='wall'+k[0].toUpperCase()+k.slice(1);
    const n=ticks(b[k]);
    if (n===null) issue(field,'decimal');
    else if (n<min*SCALE || n>max*SCALE) issue(field,'range',min,max);
    else values[k]=toMM(n);
  }
  if (draft.tripart?.active || draft.zones?.enabled) issue('wallEnabled','wallLayout');
  if (draft.control) issue('control','wallControl');
  if (!spec || Object.keys(values).length!==3) return;
  const {length,height,thickness}=values;
  const y=spec.base.min, inner=y+thickness;
  if (short(spec.seam-spec.halfGap-inner)) issue('wallThickness','wallSplit');
  if (length>spec.length+1e-9) issue('wallLength','wallSupport');
  const wall={length,height,thickness,y,inner,top:spec.roof+height};
  if (!b.through) return wall;
  const point=bracketPoint(b), x=ticks(point.x), z=ticks(point.z);
  if (x===null) issue('wallX','decimal');
  if (z===null) issue('wallZ','decimal');
  if (x===null || z===null) return wall;
  if (short(length/2-Math.abs(toMM(x))-post.radius)) issue('wallX','wallSeat');
  if (short(Math.min(toMM(z),height-toMM(z))-post.radius)) issue('wallZ','wallSeat');
  wall.hole={x:toMM(x),z:spec.roof+toMM(z),radius:(screws.M4.diameter+spec.delta)/2};
  return wall;
}

// A finite object on the outside and a straight tool on the inside.
// The post also needs a clear approach from the exterior. Rail bands
// continue vertically and may block the approach or closure from either side.
export function wallPath(wall,p,origin,roof) {
  if (!wall?.hole) return false;
  const {x,z}=wall.hole;
  const r=p.y<wall.y ? post.radius : post.tool;
  const dx=Math.max(0,Math.abs(p.x-origin-x)-p.dx);
  const dz=p.headHeight===undefined ? 0 : Math.max(0,z-roof-p.headHeight);
  return short(Math.hypot(dx,dz)-r);
}

export function wallConflict(spec,p) {
  const w=spec.wall;
  if (!w) return false;
  const dx=Math.max(0,Math.abs(p.x)-w.length/2);
  const dy=Math.max(0,w.y-p.y,p.y-w.inner);
  const root=p.head ? Math.hypot(dx,dy)-p.head : Math.max(dx-p.dx,dy-p.dy);
  return short(root) || wallPath(w,p,0,spec.roof);
}
