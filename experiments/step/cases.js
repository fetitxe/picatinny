import { resolveDesign, closure, crossSections } from '../../src/assembly.js';
import { profile, section, toMM } from '../../src/reference.js';
import { bevel } from '../../src/operations.js';

export const cases = ['plate','rail','clamp_a','tube'];

// Each recipe represents one test specimen. No arbitrary CAD commands from the editor.
export function makeSample(id,design,{box,prism,cylinder,fuse,cut}) {
  const z = [0,0,1], y = [0,1,0], x = [1,0,0];
  if (id==='plate') {
    // Blind circular pocket, off center. Top Z = 2, floor Z = -0.5.
    return cut(box([-20,-12,-2],[40,24,4]),cylinder([4,-2,-.5],z,4,4));
  }
  if (id==='tube') {
    return cut(cylinder([-9,3,-4],x,12,25),cylinder([-10,3,-4],x,9,27));
  }
  if (!['rail','clamp_a'].includes(id) || !design) throw new Error('unsupported');
  const {errors,spec,clamp,inventory} = resolveDesign(design);
  if (errors.length) throw new Error('dimensions');
  const entry = inventory.parts.find(p=>p.id===id);
  if (!entry) throw new Error('unsupported');
  const alongX = (points,start,length)=>prism(points.map(([y,z])=>[start,y,z]),[length,0,0]);
  if (id==='rail') {
    const {length:L,left,right,base,centers,cuts,corners} = spec;
    if (left.length || right.length || corners.length || cuts.length!==4 ||
        cuts.some(p=>p.kind!=='holes' || p.pattern!=='amps')) throw new Error('unsupported');
    const t = base.thickness, bottom = -toMM(section.clearance)-t;
    let shape = fuse(alongX(profile,-L/2,L),box([-L/2,base.min,bottom],[L,base.width,t]));
    const groove = toMM(section.groove), depth = toMM(section.depth), width = toMM(section.outside)+2;
    for (const center of centers)
      shape = cut(shape,box([center-groove/2,-width/2,-depth],[groove,width,depth+1]));
    for (const p of cuts) shape = cut(shape,cylinder([p.x,p.y,bottom-1],z,p.radius,t+2));
    return shape;
  }

  const [offset] = entry.origin;
  const {width,length,top,bottom} = clamp;
  const c = closure, outer = -width/2-1;
  let shape = alongX(crossSections(clamp)[0],offset-length/2,length);
  shape = cut(shape,cylinder([offset,outer,c.z],y,c.bore/2,width+2));
  shape = cut(shape,cylinder([offset,outer,c.z],y,c.headPocket/2,-c.seat-outer));
  const vertical = (path,start,h)=>prism(path.map(([a,b])=>[a,b,start]),[0,0,h]);
  for (const p of clamp.cuts.filter(p=>p.y<0)) {
    const px = offset+p.x;
    if (p.kind==='inserts' && p.blind) {
      shape = cut(shape,cylinder([px,p.y,top-p.depth],z,p.radius,p.depth+1));
    } else if (p.kind==='nuts') {
      shape = cut(shape,cylinder([px,p.y,bottom-1],z,p.radius,top-bottom+2));
      const w = p.flats, t = w/Math.sqrt(3);
      const path = [[px,p.y+t],[px-w/2,p.y+t/2],[px-w/2,outer],[px+w/2,outer],[px+w/2,p.y+t/2]];
      shape = cut(shape,vertical(path,(top+bottom-p.depth)/2,p.depth));
    } else throw new Error('unsupported');
  }
  for (const p of clamp.corners.filter(p=>p.side===-1)) {
    const tri = [[1,1],[-1-bevel,1],[1,-1-bevel]].map(([u,v])=>[offset+p.x+p.sign*u,p.y-v]);
    shape = cut(shape,vertical(tri,bottom-1,top-bottom+2));
  }
  return shape;
}
