import { endLoss,endTools } from './ends.js';
import { profile, section, toMM, topWidth } from './reference.js';
import { resolveProject } from './fixings.js';
import { overlap, loss, channels, cuttersFor } from './cuts.js';
import { inspectMesh } from './mesh.js';
import { meshBudget } from './inventory.js';
import { tubeSection,tubeFeatures } from './tube.js';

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
export function control(spec,areaFn) {
  const { base, left, right, length, total, centers } = spec;
  const {strip,pads,tunnels}=tubeFeatures(spec);
  const area=pads.reduce((a,p)=>a+p.length*p.reach,length*strip.width);
  return {
    min: [-length/2-left.length, Math.min(-outside/2,base.min), -clearance-base.thickness],
    max: [length/2+right.length, Math.max(outside/2,base.max), Math.max(left.rise,right.rise)],
    volume: total*crossArea - centers.length*groove*removedArea
      + area*base.thickness + top*(left.rise*left.length + right.rise*right.length)
      - (spec.tube?.segment??0)*length - loss(spec,areaFn)
      - tunnels.reduce((sum,h)=>sum+h.volume,0) - endLoss(left,!areaFn) - endLoss(right,!areaFn),
  };
}

function inspectRail(mesh, spec, solid) {
  const stats = inspectMesh(mesh);
  const target = control(spec);
  if (stats.euler !== 2-2*channels(spec) || solid.genus() !== channels(spec)) throw new Error('mesh');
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
    // Only horizontal faces belong to the floor. A thin side facet can have
    // all three Z values within the dimensional tolerance of that plane.
    if (p[a+2]!==p[b+2] || p[a+2]!==p[c+2] || Math.abs(p[a+2]+depth)>.0001) continue;
    const x = (p[a]+p[b]+p[c])/3;
    const index = Math.round((x-spec.centers[0])/toMM(section.pitch));
    if (index < 0 || index >= floor.length ||
        [a,b,c].some(j => Math.abs(p[j]-spec.centers[index]) > groove/2+.0001)) throw new Error('dimensions');
    floor[index] += ((p[b]-p[a])*(p[c+1]-p[a+1])-(p[b+1]-p[a+1])*(p[c]-p[a]))/2;
  }
  for (const p of spec.cuts) if (p.kind==='axial')
    for (const [i,x] of spec.centers.entries()) floor[i] += overlap(p,x);
  if (floor.some(area => Math.abs(area-outside*groove) > .005)) throw new Error('dimensions');
  return stats;
}

export function generateRail({ Manifold }, input, inspectAssembly,charge=meshBudget()) {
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
    const bottom = -clearance-base.thickness;
    const pieces = [body];
    const {strip,pads,tunnels}=tubeFeatures(spec);
    if (spec.tube) {
      const baseShape = own(Manifold.extrude([tubeSection(spec.tube,strip.min,strip.max)],length));
      pieces.push(own(baseShape.transform([0,1,0,0, 0,0,1,0, 1,0,0,0, -length/2,0,0,1])));
    } else pieces.push(box([length,base.strip?.width??base.width,base.thickness],
      [-length/2,base.strip?.min??base.min,bottom]));
    for (const p of pads) {
      pieces.push(box([p.length,p.reach,base.thickness],
        [p.x-p.length/2,p.side<0?strip.min-p.reach:strip.max,bottom]));
    }
    for (const [end,x] of [[left,-length/2-left.length],[right,length/2]]) {
      if (end.rise) pieces.push(box([end.length,top,end.rise],[x,-top/2,0]));
    }
    const joined = own(Manifold.union(pieces));
    const cutters = centers.map(x => box([groove,outside+2,depth+1],[x-groove/2,-outside/2-1,-depth]));
    endTools(spec,true,(path,origin,sign,flank,mirror=1)=>{
      const tool = own(Manifold.extrude([path],flank?62:24));
      cutters.push(own(tool.transform(flank ?
        [sign,0,0,0, 0,flank,0,0, 0,0,1,0, origin,0,-11,1] :
        [sign,0,0,0, 0,0,mirror,0, 0,1,0,0, origin,-12,0,1])));
    });
    for (const h of tunnels) cutters.push(box(h.size,h.origin));
    cutters.push(...cuttersFor(Manifold,own,spec,-clearance));
    const solid = own(Manifold.difference([joined,...cutters]));
    if (solid.status() !== 'NoError' || solid.isEmpty()) throw new Error('mesh');
    charge(solid.numVert(),solid.numTri());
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
