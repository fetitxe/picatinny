import { ShapeUtils, Vector2 } from 'three';
import { bounds } from './inspection.js';

// Classify against the same nominal limits displayed in the numeric control.
// At the ends show either the entire part or nothing, never a zero-thickness face.
export function sectionState(stats,{mode,axis,position,keep}) {
  if (mode!=='sectionView') return 'full';
  const [min,max] = bounds(stats,axis);
  if (position<=min) return keep===1?'full':'empty';
  if (position>=max) return keep===1?'empty':'full';
  return 'cut';
}

function contains(ring,p) {
  let inside = false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a = ring[i], b = ring[j];
    if ((a.y>p.y)!==(b.y>p.y) && p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) inside = !inside;
  }
  return inside;
}

// Follow indexed edges on the checked closed mesh. Two adjacent triangles share
// one crossing key even at tiny features. At a coplanar face take the limit from
// the retained side. Project all intersections back onto the requested plane.
export function sectionMesh(positions,indices,{axis,position,keep}) {
  const count = positions.length/3, u = (axis+1)%3, v = (axis+2)%3;
  const level = Math.fround(position);
  const links = new Map(), points = new Map();
  const inside = i=>keep*(positions[3*i+axis]-level)>0;
  function crossing(i,j) {
    const key = Math.min(i,j)*count+Math.max(i,j);
    if (!points.has(key)) {
      const a = i*3, b = j*3;
      const t = (level-positions[a+axis])/(positions[b+axis]-positions[a+axis]);
      const at = k=>t===1 ? positions[b+k] : positions[a+k]+t*(positions[b+k]-positions[a+k]);
      points.set(key,new Vector2(at(u),at(v)));
    }
    return key;
  }
  for (let i=0;i<indices.length;i+=3) {
    const a = indices[i], b = indices[i+1], c = indices[i+2];
    const ia = inside(a), ib = inside(b), ic = inside(c);
    if (ia===ib && ib===ic) continue;
    // Rotate to put the lone vertex first, preserving the triangle's winding.
    const [p,q,r] = ia===ib?[c,a,b]:ib===ic?[a,b,c]:[b,c,a];
    const first = crossing(p,q), second = crossing(p,r);
    if (inside(p)) links.set(first,second);
    else links.set(second,first);
  }
  const rings = [];
  while (links.size) {
    const start = links.keys().next().value, ring = [];
    let key = start;
    do {
      const point = points.get(key);
      if (!links.has(key)) throw new Error('section');
      if (!ring.length || !point.equals(ring.at(-1))) ring.push(point);
      const next = links.get(key);
      links.delete(key);
      key = next;
    } while (key!==start);
    if (ring[0].equals(ring.at(-1))) ring.pop();
    const area = keep*ShapeUtils.area(ring);
    if (ring.length>=3 && Math.abs(area)>1e-10) rings.push({ring,area,holes:[]});
  }

  // The oriented mesh and cyclic projection give positive area for material.
  // At tangencies two outer contours can share a vertex. Classify by winding
  // first, then assign each void to the smallest enclosing outer contour.
  const outer = rings.filter(r=>r.area>0).sort((a,b)=>a.area-b.area);
  for (const {area,ring} of rings) {
    if (area>0) continue;
    const parent = outer.find(r=>r.area>-area && ring.some(p=>contains(r.ring,p)));
    if (parent) parent.holes.push(ring);
  }
  const vertices = [], faces = [], lines = [];
  const xyz = p=>axis===0?[level,p.x,p.y]:axis===1?[p.y,level,p.x]:[p.x,p.y,level];
  for (const {ring,area,holes} of rings) {
    for (let i=0;i<ring.length;i++) lines.push(...xyz(ring[i]),...xyz(ring[(i+1)%ring.length]));
    if (area<0) continue;
    const base = vertices.length/3;
    for (const tri of ShapeUtils.triangulateShape(ring,holes))
      faces.push(base+tri[0],base+tri[1],base+tri[2]);
    for (const path of [ring,...holes]) for (const p of path) vertices.push(...xyz(p));
  }
  return {vertices,faces,lines};
}
