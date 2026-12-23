import { minFeature } from './reference.js';
import { shoulder } from './tripart.js';

export const guide = Object.freeze({start:9,peak:10.2,end:11.4,reach:1.2,roof:1});
export const jointHeight=17.8;

// Only the long internal vertical edges are replaced. The stepped sole,
// seating planes and top face stay at their original coordinates.
export function guidedSections(spec,sections) {
  if (!spec.vJoint || spec.top<guide.end+guide.roof-1e-9) return sections;
  const stepped=spec.tripart?.active;
  return sections.map(points=>points.flatMap(([y,z],i)=>{
    const [u,h]=points[(i+1)%points.length];
    if (y!==u || Math.abs(y)>=spec.width/2 || Math.min(z,h)>=guide.start || Math.max(z,h)<=guide.end)
      return [[y,z]];
    const sign=stepped?Math.sign(y):1;
    const v=[[y,guide.start],[y+sign*guide.reach,guide.peak],[y,guide.end]];
    return [[y,z],...(h>z?v:v.reverse())];
  }));
}

// A cut on the receiving side must clear the swept inner edge, including
// the wall allowance. A shallow recess can end above the entire guide.
export function guideConflict(spec,p) {
  if (!spec.vJoint || !spec.onClamp) return false;
  const offset=spec.tripart?.active ? Math.abs(p.y)-shoulder.upper : p.y-spec.seam-spec.halfGap;
  if (offset<0 || offset-p.dy>=guide.reach+minFeature-1e-9) return false;
  if (!p.face) return true;
  return p.openings.some(t=>spec.roof-t.depth<guide.end+guide.roof-1e-9);
}
