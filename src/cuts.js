import { exitEdge } from './lugs.js';
import { section, toMM } from './reference.js';
import { zoneRules } from './zones.js';
import { bevel } from './operations.js';

const sides = 128, step = 2*Math.PI/sides;
const polygonArea = radius=>sides*Math.sin(step)*radius**2/2;
function reach(spec,p) {
  const edge = exitEdge(spec.base,p);
  if (edge===null) throw new Error('dimensions');
  return Math.abs(edge-p.y);
}
// A captive nut opens the vertical bore to a third face through the side.
export const channels = spec=>(spec.tube?.loops?.length??0)+spec.cuts.reduce((n,p)=>n+(p.blind?0:p.flats?2:1),0);

// Area already absent in one groove, clipped to either the tessellated
// mouth (STL) or the true circular arc (STEP). Integrate the upper half.
export function overlap(p,x,polygon=true) {
  if(p.blind) return 0;
  if(p.travel) {
    // Decompose a longitudinal slot into a strip and two semicircles.
    const half=toMM(section.groove)/2, a=p.x-p.travel/2, b=p.x+p.travel/2;
    const clipped=(lo,hi,center)=>{
      if(hi<=lo) return 0;
      return circularOverlap(p.rim,lo-center,hi-center,polygon);
    };
    return clipped(x-half,Math.min(a,x+half),a)+clipped(Math.max(b,x-half),x+half,b)+
      2*p.rim*Math.max(0,Math.min(x+half,b)-Math.max(x-half,a));
  }
  const r = p.rim, half = toMM(section.groove)/2;
  return circularOverlap(r,x-p.x-half,x-p.x+half,polygon);
}
function circularOverlap(r,start,end,polygon) {
  const a=Math.max(-r,start),b=Math.min(r,end);
  if (a>=b) return 0;
  if (!polygon) {
    const integral = u=>u*Math.sqrt(Math.max(0,r*r-u*u))+r*r*Math.asin(u/r);
    return integral(b)-integral(a);
  }
  let sum = 0, right = r, high = 0;
  for (let i=1;i<=sides/2;i++) {
    const left = r*Math.cos(step*i), low = r*Math.sin(step*i);
    const u = Math.max(a,left), v = Math.min(b,right);
    if (v>u) sum += (v-u)*(2*low+(high-low)*(u+v-2*left)/(right-left));
    right = left;
    high = low;
  }
  return sum;
}

// Closed-form reference, independent of the mesh. The internal hexagon
// overlaps the through bore and opens into a straight lateral service path.
function removed(spec,p,area) {
  const {radius:r,depth:d,rim,flats:w} = p;
  const thickness = spec.base.thickness;
  if (p.face) return p.openings.reduce((total,t)=>total+t.depth*(t.radius
    ? area(t.radius)+2*t.radius*(t.travel??0)
    : 4*t.dx*t.dy),0);
  if (p.kind==='axial') {
    if(p.blind) return area(r)*d;
    const voidArea = spec.centers.reduce((sum,x)=>sum+overlap(p,x,area===polygonArea),0);
    if(w || p.travel) {
      const areaThrough=area(r)+2*r*(p.travel??0);
      const channel=w?d*(w*reach(spec,p)+Math.sqrt(3)*w*w/4-area(r)):0;
      return areaThrough*(toMM(section.clearance)+thickness)-toMM(section.depth)*voidArea+channel;
    }
    const cone=p.cone?area(1)*(r*r+r*rim+rim*rim)*p.cone/3:0;
    return area(r)*(toMM(section.clearance)+thickness-d)+area(rim)*(d-(p.cone??0))+cone-toMM(section.depth)*voidArea;
  }
  if (!r) {
    // At a gap the tunnel stops on the raised underside instead of the lip.
    const empty=(spec.zones?.gaps??[]).reduce((sum,[a,b])=>
      sum+Math.max(0,Math.min(p.x+p.dx,b)-Math.max(p.x-p.dx,a)),0);
    return 2*p.dy*(2*p.dx*thickness-empty*(zoneRules.relief-(spec.bottom??0)));
  }
  if (p.blind) return area(r)*d;
  if (w) return area(r)*(thickness-d) + d*(w*reach(spec,p)+Math.sqrt(3)*w*w/4);
  if (rim) {
    const seat = p.kind==='counterbore' ? area(rim) : area(1)*(r*r+r*rim+rim*rim)/3;
    return area(r)*(thickness-d)+d*seat;
  }
  return (area(r)+2*r*(p.travel||0))*thickness;
}

export function loss(spec,area=polygonArea) {
  if (!spec.cuts) return 0;
  return spec.cuts.reduce((v,p)=>v+removed(spec,p,area),0)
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
  const cutters = [];
  function prism(path,height,x,y,z,scale=1) {
    const extruded = own(Manifold.extrude([path],height,0,0,[scale,scale]));
    cutters.push(own(extruded.translate([origin+x,y,z])));
  }
  visitCuts(spec,top, {
    prism,
    opening(t,height,x,y,z) {
      const path = t.radius ? rounded(t.radius,t.travel) :
        [[-t.dx,-t.dy],[t.dx,-t.dy],[t.dx,t.dy],[-t.dx,t.dy]];
      const a = (t.angle??0)*Math.PI/180, ca = Math.cos(a), sa = Math.sin(a);
      prism(a ? path.map(([u,v])=>[ca*u-sa*v,sa*u+ca*v]) : path,height,x,y,z);
    },
    through(p,height,x,y,z) {
      if (p.radius) prism(rounded(p.radius,p.travel,p.angle===90),height,x,y,z);
      else cutters.push(own(own(Manifold.cube([2*p.dx,2*p.dy,height])).translate([origin+x-p.dx,y-p.dy,z])));
    },
    sink:(small,big,h,x,y,z)=>prism(rounded(small),h,x,y,z,big/small),
  });
  return cutters;
}

// Local support coordinates. Both kernels use the same entry faces and depths.
export function visitCuts(spec,top,{prism,opening,through,sink}) {
  const bottom = top-spec.base.thickness;
  for (const p of spec.cuts) {
    const {x,y,radius:r,depth:d,rim,flats:w} = p;
    if (p.face) {
      for (const t of p.openings) {
        // The entire opening is expressed in the local support frame.
        // Rail pockets enter from below, clamp pockets from above.
        const z = spec.onClamp ? top-t.depth : bottom-1;
        opening(t,t.depth+1,x+t.x,y+t.y,z);
      }
      continue;
    }
    if (p.kind==='axial' && p.blind) {
      opening({radius:r},d+1,x,y,bottom-1);
      continue;
    }
    if (p.kind==='axial' && !w) {
      through(p,p.seat+(p.cone??0)-bottom+2,x,y,bottom-1);
      if (!p.headRadius) continue;
      if (p.cone) sink(r,rim,p.cone,x,y,p.seat);
      const start=p.seat+(p.cone??0);
      opening({radius:rim},1-start,x,y,start);
      continue;
    }
    if (p.blind) {
      opening({radius:r},d+1,x,y,top-d);
      continue;
    }
    const height = spec.base.thickness+2+(p.kind==='axial'?-top:0);
    through(p,height,x,y,bottom-1);
    if (p.kind==='countersink') {
      // Extend the cone through both adjacent faces to avoid coincident caps.
      const small = r-.25;
      sink(small,rim+.25,d+.5,x,y,top-d-.25);
    } else if (p.kind==='counterbore') {
      opening({radius:rim},d+1,x,y,top-d);
    } else if (w) {
      const t = w/Math.sqrt(3), end = reach(spec,p)+1;
      const path = [[0,-t],[w/2,-t/2],[w/2,end],[-w/2,end],[-w/2,-t/2]];
      prism((p.exit??y)>0?path:path.map(([a,b])=>[-a,-b]),d,x,y,(top+bottom-d)/2);
    }
  }
  for (const {x,y,sign,side} of spec.corners) {
    const path = [[1,1],[-1-bevel,1],[1,-1-bevel]].map(([u,v])=>[sign*u,side*v]);
    if (sign!==side) path.reverse();
    prism(path,spec.base.thickness+2,x,y,bottom-1);
  }
}
