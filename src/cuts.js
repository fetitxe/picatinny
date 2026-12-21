import { bevel } from './operations.js';

const sides = 128, step = 2*Math.PI/sides;
const area = radius=>sides*Math.sin(step)*radius**2/2;
const reach = (spec,p)=>p.y>0 ? spec.base.max-p.y : p.y-spec.base.min;
// A captive nut opens the vertical bore to a third face through the side.
export const channels = spec=>spec.cuts.reduce((n,p)=>n+(p.blind?0:p.flats?2:1),0);

// Closed-form reference, independent of the mesh. The internal hexagon
// overlaps the through bore and opens into a straight lateral service path.
function removed(spec,p) {
  const {radius:r,depth:d,rim,flats:w} = p;
  const thickness = spec.base.thickness;
  if (p.face) return p.openings.reduce((total,t)=>total+t.depth*(t.radius
    ? area(t.radius)+2*t.radius*(t.travel??0)
    : 4*t.dx*t.dy),0);
  if (!r) return 4*p.dx*p.dy*thickness;
  if (p.blind) return area(r)*d;
  if (w) return area(r)*(thickness-d) + d*(w*reach(spec,p)+Math.sqrt(3)*w*w/4);
  if (rim) {
    const seat = p.kind==='counterbore' ? area(rim) : area(1)*(r*r+r*rim+rim*rim)/3;
    return area(r)*(thickness-d)+d*seat;
  }
  return (area(r)+2*r*(p.travel||0))*thickness;
}

export function loss(spec) {
  if (!spec.cuts) return 0;
  return spec.cuts.reduce((v,p)=>v+removed(spec,p),0)
    +spec.corners.length*bevel**2/2*spec.base.thickness;
}

function rounded(r,travel=0,rotate=false) {
  const path = [];
  for (let i=0;i<sides;i++) {
    const x = r*Math.cos(step*i), y = r*Math.sin(step*i);
    const add = a=>path.push(rotate?[-y,a]:[a,y]);
    const shift = (i>sides/4 && i<=3*sides/4 ? -1:1)*travel/2;
    add(x+shift);
    if (travel && (i===sides/4||i===3*sides/4)) add(x-shift);
  }
  return path;
}

export function cuttersFor(Manifold,own,spec,top,origin=0) {
  const bottom = top-spec.base.thickness;
  const cutters = [];
  function prism(path,height,x,y,z,scale=1) {
    const extruded = own(Manifold.extrude([path],height,0,0,[scale,scale]));
    cutters.push(own(extruded.translate([origin+x,y,z])));
  }
  for (const p of spec.cuts) {
    const {x,y,dx,dy,radius:r,depth:d,rim,flats:w} = p;
    if (p.face) {
      for (const t of p.openings) {
        // The entire opening is expressed in the local support frame.
        // Rail pockets enter from below, clamp pockets from above.
        const z = spec.onClamp ? top-t.depth : bottom-1;
        const path = t.radius ? rounded(t.radius,t.travel) :
          [[-t.dx,-t.dy],[t.dx,-t.dy],[t.dx,t.dy],[-t.dx,t.dy]];
        const a = (t.angle??0)*Math.PI/180;
        const ca = Math.cos(a), sa = Math.sin(a);
        prism(a ? path.map(([u,v])=>[ca*u-sa*v,sa*u+ca*v]) : path,
          t.depth+1,x+t.x,y+t.y,z);
      }
      continue;
    }
    if (p.blind) {
      prism(rounded(r),d+1,x,y,top-d);
      continue;
    }
    const height = spec.base.thickness+2;
    if (r) prism(rounded(r,p.travel,p.angle===90),height,x,y,bottom-1);
    else cutters.push(own(own(Manifold.cube([2*dx,2*dy,height])).translate([origin+x-dx,y-dy,bottom-1])));
    if (p.kind==='countersink') {
      // Extend the cone through both adjacent faces to avoid coincident caps.
      const small = r-.25;
      prism(rounded(small),d+.5,x,y,top-d-.25,(rim+.25)/small);
    } else if (p.kind==='counterbore') {
      prism(rounded(rim),d+1,x,y,top-d);
    } else if (p.kind==='nuts') {
      const t = w/Math.sqrt(3), end = reach(spec,p)+1;
      const path = [[0,-t],[w/2,-t/2],[w/2,end],[-w/2,end],[-w/2,-t/2]];
      prism(y>0?path:path.map(([a,b])=>[-a,-b]),d,x,y,(top+bottom-d)/2);
    }
  }
  for (const {x,y,sign,side} of spec.corners) {
    const path = [[1,1],[-1-bevel,1],[1,-1-bevel]].map(([u,v])=>[sign*u,side*v]);
    if (sign!==side) path.reverse();
    prism(path,spec.base.thickness+2,x,y,bottom-1);
  }
  return cutters;
}
