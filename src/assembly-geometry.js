import { closure as c, resolveDesign, crossSections } from './assembly.js';
import { toMM, topWidth } from './reference.js';
import { generateRail } from './rail-geometry.js';
import { stop, stopSection } from './auxiliary.js';
import { inspectMesh } from './mesh.js';
import { modelStats } from './exports.js';
import { checkModel, meshBudget } from './inventory.js';
import { loss, channels, cuttersFor } from './cuts.js';

function halfSurface(spec,side) {
  return {...spec,cuts:spec.cuts.filter(p=>Math.sign(p.y-spec.seam)===side),
    corners:spec.corners.filter(p=>p.side===side)};
}

const facets = 128;
function circle(radius,z) {
  return Array.from({length:facets},(_,i)=>{
    const a = i*2*Math.PI/facets;
    return [radius*Math.cos(a),z+radius*Math.sin(a)];
  });
}
function hexagon(flats,z) {
  const x = flats/Math.sqrt(3);
  return [[-x,z],[-x/2,z-flats/2],[x/2,z-flats/2],[x,z],[x/2,z+flats/2],[-x/2,z+flats/2]];
}
const bore = circle(c.bore/2,c.z);
const pockets = [circle(c.headPocket/2,c.z),hexagon(c.nutPocket,c.z)];

// Shoelace area and integral of Z over a polygon, independent of the CSG.
function integrals(poly) {
  let area = 0, moment = 0;
  for (const [i,[x,z]] of poly.entries()) {
    const [u,v] = poly[(i+1)%poly.length];
    const cross = x*v-z*u;
    area += cross/2;
    moment += cross*(z+v)/6;
  }
  return {area,moment};
}
function boreBelow(plane) {
  return integrals(bore.flatMap(([x,z],i)=>{
    const [u,v] = bore[(i+1)%bore.length];
    const pts = z<plane ? [[x,z]] : [];
    if ((z<plane)!==(v<plane)) pts.push([x+(u-x)*(z-plane)/(z-v),plane]);
    return pts;
  }));
}
const below = boreBelow(0);
const above = integrals(bore).area-below.area;

export function controlHalf(spec,index,x) {
  const side = index===0?-1:1;
  const edge = spec.split+side*c.gap/2;
  const span = spec.width/2;
  // Below the datum the cavity wall follows |Y| = topWidth/2 + relief − Z.
  const removed = above*(c.seat-side*edge) + below.area*(c.seat-toMM(topWidth)/2-c.relief)
    + below.moment + integrals(pockets[index]).area*(span-c.seat);
  const gross = integrals(crossSections(spec)[index]).area*spec.length;
  return {min:[x-spec.length/2,side<0?-span:edge,spec.bottom],
    max:[x+spec.length/2,side<0?edge:span,spec.top],volume:gross-removed-loss(halfSurface(spec,side))};
}

export function controlStop(x) {
  const {length,width,bottom,top,gap} = stop;
  const cut = boreBelow(gap);
  // The portion of the bore inside the cavity was already empty.
  const overlap = 2*((toMM(topWidth)/2+gap)*cut.area-cut.moment);
  return {min:[x-length/2,-width/2,bottom],max:[x+length/2,width/2,top],
    volume:integrals(stopSection()).area*length-integrals(bore).area*width+overlap};
}

function verifySolid(solid,part,expected,genus,charge) {
  if (solid.status()!=='NoError' || solid.isEmpty()) throw new Error('mesh');
  charge(solid.numVert(),solid.numTri());
  const raw = solid.getMesh();
  const mesh = {part,indices:new Uint32Array(raw.triVerts),
    positions:new Float32Array(raw.numVert*3)};
  for (let i=0;i<raw.numVert;i++)
    mesh.positions.set(raw.vertProperties.subarray(i*raw.numProp,i*raw.numProp+3),3*i);
  const stats = inspectMesh(mesh);
  if (stats.euler!==2-2*genus || solid.genus()!==genus) throw new Error('mesh');
  for (const k of ['min','max']) {
    if (stats[k].some((v,i)=>Math.abs(v-expected[k][i])>.0001)) throw new Error('dimensions');
  }
  for (const vol of [stats.volume,solid.volume()]) {
    if (!Number.isFinite(vol) || Math.abs(vol-expected.volume)>Math.max(.001,expected.volume*1e-5))
      throw new Error('dimensions');
  }
  return {...mesh,stats};
}

function withSolids({Manifold},x,generate) {
  const owned = [];
  const own = solid=>{owned.push(solid);return solid;};
  function alongY(profile,from,to) {
    // Local XZ coordinates. Extrude from +Y to -Y to preserve handedness.
    const prism = own(Manifold.extrude([profile],to-from));
    return own(prism.transform([1,0,0,0, 0,0,1,0, 0,-1,0,0, x,to,0,1]));
  }
  function separate(a,b) {
    const common = own(Manifold.intersection(a,b));
    if (common.status()!=='NoError' || !Number.isFinite(common.volume()) || Math.abs(common.volume())>.0001)
      throw new Error('interference');
  }
  function alongX(section,from,to) {
    const extrusion = own(Manifold.extrude([section],to-from));
    return own(extrusion.transform([0,1,0,0, 0,0,1,0, 1,0,0,0, from,0,0,1]));
  }
  try {
    return generate({Manifold,own,alongX,alongY,separate});
  } finally {
    for (let i=owned.length-1;i>=0;i--) owned[i].delete();
  }
}

function clampParts(wasm,spec,x,rail,charge) {
  return withSolids(wasm,x,({Manifold,own,alongX,alongY,separate})=>{
    const end = spec.width/2+1;
    const through = alongY(bore,-end,end);
    const seats = [alongY(pockets[0],-end,-c.seat),alongY(pockets[1],c.seat,end)];
    const halves = crossSections(spec).map((section,i)=>{
      const body = alongX(section,x-spec.length/2,x+spec.length/2);
      const tools = cuttersFor(Manifold,own,halfSurface(spec,i?1:-1),spec.top,x);
      return own(Manifold.difference([body,through,seats[i],...tools]));
    });
    const meshes = halves.map((half,i)=>verifySolid(half,i?'clamp_b':'clamp_a',controlHalf(spec,i,x),
      1+channels(halfSurface(spec,i?1:-1)),charge));
    separate(halves[0],halves[1]);
    // Nominal hardware envelopes and direct outside insertion paths. Keep them
    // out of the part inventory and the STL files.
    const shaft = alongY(circle(c.diameter/2,c.z),-c.seat,c.length-c.seat);
    const headPath = alongY(circle(c.head/2,c.z),-end,-c.seat);
    const nutPath = alongY(hexagon(c.nutFlats,c.z),c.seat,end);
    for (const half of halves) {
      for (const hardware of [shaft,headPath,nutPath]) separate(half,hardware);
      if (rail) separate(half,rail);
    }
    if (rail) for (const envelope of [through,headPath,nutPath]) separate(rail,envelope);
    return meshes;
  });
}

function stopPart(wasm,{id,side,x},spec,rail,charge) {
  return withSolids(wasm,x,({Manifold,own,alongX,alongY,separate})=>{
    const section = stopSection(), expected = controlStop(x);
    const start = spec.length/2+stop.length;
    const [a,b] = [expected.min[0],expected.max[0]];
    // Continuous insertion/removal sweep from completely outside, before fitting the M4.
    separate(rail,alongX(section,side==='left'?-start:a,side==='right'?start:b));
    const seat = stop.width/2, end = Math.max(spec.base.max,-spec.base.min,c.length+seat)+1;
    const through = alongY(bore,-end,end);
    const body = own(Manifold.difference([alongX(section,a,b),through]));
    const shaft = alongY(circle(c.diameter/2,c.z),-end,c.length-seat);
    const head = alongY(circle(c.head/2,c.z),-end,-seat);
    const nut = alongY(hexagon(c.nutFlats,c.z),seat,end);
    for (const envelope of [body,through,head,nut]) separate(rail,envelope);
    for (const hardware of [shaft,head,nut]) separate(body,hardware);
    return verifySolid(body,id,expected,2,charge);
  });
}

export function generateDesign(wasm,design) {
  const {errors,clamp,mount,inventory,auxiliaries,spec} = resolveDesign(design);
  if (errors.length) throw new Error('dimensions');
  const charge = meshBudget();
  let halves = [], extras = [];
  const parts = [];
  if (design.rail) {
    const rail = generateRail(wasm,design.rail,solid=>{
      if (clamp) halves = clampParts(wasm,clamp,mount.x,solid,charge);
      extras = auxiliaries.map(p=>stopPart(wasm,p,spec,solid,charge));
    },charge);
    parts.push(rail);
  } else halves = clampParts(wasm,clamp,0,null,charge);
  parts.push(...halves,...extras);
  checkModel(inventory,{parts});
  return {parts,stats:modelStats(parts)};
}
