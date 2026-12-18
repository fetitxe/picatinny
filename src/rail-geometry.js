import { profile, section, toMM, topWidth } from './reference.js';
import { resolveProject } from './fixings.js';
import { inspectMesh } from './mesh.js';

const outside = toMM(section.outside), neck = toMM(section.neck), top = toMM(topWidth);
const clearance = toMM(section.clearance), depth = toMM(section.depth), groove = toMM(section.groove);
const upper = toMM(section.lower-section.separation);
const headStart = upper+(outside-toMM(section.gauge))/2;
const headEnd = toMM(section.lower)-(outside-toMM(section.gauge))/2;
const neckStart = toMM(section.lower)+(toMM(section.gauge)-neck)/2;

// Trapezoids above and below the outer flats. Groove floors fall on those flats.
const crossArea = (top+outside)*headStart/2 + outside*(headEnd-headStart)
  + (outside+neck)*(neckStart-headEnd)/2 + neck*(clearance-neckStart);
const removedArea = (top+outside)*headStart/2 + outside*(depth-headStart);
const sides = 128;
const step = 2*Math.PI/sides;

function cutArea(cut) {
  return cut.radius ? sides*Math.sin(step)*cut.radius**2/2 : 4*cut.dx*cut.dy;
}

export function control(spec) {
  const { base, left, right, length, total, centers } = spec;
  return {
    min: [-length/2-left.length, Math.min(-outside/2,base.min), -clearance-base.thickness],
    max: [length/2+right.length, Math.max(outside/2,base.max), Math.max(left.rise,right.rise)],
    volume: total*crossArea - centers.length*groove*removedArea
      + length*base.width*base.thickness + top*(left.rise*left.length + right.rise*right.length)
      - (spec.cuts || []).reduce((sum,c)=>sum+cutArea(c),0)*base.thickness,
  };
}

function inspectRail(mesh, spec, solid) {
  const stats = inspectMesh(mesh);
  const target = control(spec);
  if (stats.euler !== 2-2*spec.cuts.length || solid.genus() !== spec.cuts.length) throw new Error('mesh');
  for (const limit of ['min','max']) {
    if (stats[limit].some((x,i) => Math.abs(x-target[limit][i]) > 1e-4)) throw new Error('dimensions');
  }
  const tolerance = Math.max(.001, target.volume*1e-5);
  for (const volume of [solid.volume(),stats.volume]) {
    if (!Number.isFinite(volume) || Math.abs(volume-target.volume)>tolerance) throw new Error('dimensions');
  }
  // Inspect the actual floor of each opening in the exported coordinate precision.
  const floor = new Array(spec.centers.length).fill(0);
  const { positions:p, indices:t } = mesh;
  for (let i=0; i<t.length; i+=3) {
    const [a,b,c] = [3*t[i],3*t[i+1],3*t[i+2]];
    if ([a,b,c].some(j => Math.abs(p[j+2]+depth) > .0001)) continue;
    const x = (p[a]+p[b]+p[c])/3;
    const index = Math.round((x-spec.centers[0])/toMM(section.pitch));
    if (index < 0 || index >= floor.length ||
        [a,b,c].some(j => Math.abs(p[j]-spec.centers[index]) > groove/2+.0001)) throw new Error('dimensions');
    floor[index] += ((p[b]-p[a])*(p[c+1]-p[a+1])-(p[b+1]-p[a+1])*(p[c]-p[a]))/2;
  }
  if (floor.some(area => Math.abs(area-outside*groove) > .005)) throw new Error('dimensions');
  return stats;
}

export function generateRail({ Manifold }, input, inspectAssembly) {
  const { spec,errors } = resolveProject(input);
  if (!spec || errors.length) throw new Error('dimensions');
  const { left, right, length, total, base, centers } = spec;
  const owned = [];
  function own(solid) { owned.push(solid); return solid; }
  function box(size, origin) { return own(own(Manifold.cube(size)).translate(origin)); }
  try {
    // Map extrusion coordinates [Y,Z,X] to the common project frame [X,Y,Z].
    const extrusion = own(Manifold.extrude([profile.map(([y,z]) => [y,z])],total));
    const body = own(extrusion.transform([0,1,0,0, 0,0,1,0, 1,0,0,0, -length/2-left.length,0,0,1]));
    const pieces = [body, box([length,base.width,base.thickness],
      [-length/2,base.min,-clearance-base.thickness])];
    for (const [end,x] of [[left,-length/2-left.length],[right,length/2]]) {
      if (end.rise) pieces.push(box([end.length,top,end.rise],[x,-top/2,0]));
    }
    const joined = own(Manifold.union(pieces));
    const cutters = centers.map(x => box([groove,outside+2,depth+1],[x-groove/2,-outside/2-1,-depth]));
    for (const {x,y,radius,dx,dy} of spec.cuts) {
      const z = -clearance-base.thickness-1, h = base.thickness+2;
      if (radius) {
        const path = Array.from({length:sides},(_,i)=>[radius*Math.cos(step*i),radius*Math.sin(step*i)]);
        cutters.push(own(own(Manifold.extrude([path],h)).translate([x,y,z])));
      } else {
        cutters.push(box([2*dx,2*dy,h],[x-dx,y-dy,z]));
      }
    }
    const solid = own(Manifold.difference([joined,...cutters]));
    if (solid.status() !== 'NoError' || solid.isEmpty()) throw new Error('mesh');
    const raw = solid.getMesh();
    const positions = new Float32Array(raw.numVert * 3);
    for (let i=0; i<raw.numVert; i++)
      positions.set(raw.vertProperties.subarray(i*raw.numProp,i*raw.numProp+3),3*i);
    const mesh = { part:'rail', positions, indices:new Uint32Array(raw.triVerts) };
    const stats = inspectRail(mesh,spec,solid);
    inspectAssembly?.(solid);
    return { ...mesh, stats };
  } finally {
    for (let i=owned.length-1;i>=0;i--) owned[i].delete();
  }
}
