import { axesOf,anchorOf } from './fastening.js';
import { guide } from './joint.js';
import { lidSection,lidTarget } from './lid.js';
import { hookSection,hookRules,sweptSection } from './hook.js';
import { post } from './bracket.js';
import { closure as c, resolveDesign, crossSections, clampSections } from './assembly.js';
import { shoulder,faceSide } from './tripart.js';
import { zoneRules } from './zones.js';
import { bevel } from './operations.js';
import { knob, cam, hexHead } from './controls.js';
import { section, toMM, topWidth } from './reference.js';
import { generateRail } from './rail-geometry.js';
import { stop, stopSection } from './auxiliary.js';
import { inspectMesh } from './mesh.js';
import { modelStats } from './exports.js';
import { checkModel, meshBudget, bodiesFor } from './inventory.js';
import { loss, channels, cuttersFor } from './cuts.js';
import { bridgeSpec, tubeSection } from './tube.js';

export function halfSurface(spec,side) {
  return {...spec,cuts:spec.cuts.filter(p=>faceSide(spec,p.y)===side),
    corners:spec.corners.filter(p=>p.side===side)};
}

const facets = 128;
function circle(radius,z) {
  return Array.from({length:facets},(_,i)=>{
    const a = i*2*Math.PI/facets;
    return [radius*Math.cos(a),z+radius*Math.sin(a)];
  });
}
export function hexagon(flats,z) {
  const x = flats/Math.sqrt(3);
  return [[-x,z],[-x/2,z-flats/2],[x/2,z-flats/2],[x,z],[x/2,z+flats/2],[-x/2,z+flats/2]];
}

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
function boreBelow(plane,bore) {
  return integrals(bore.flatMap(([x,z],i)=>{
    const [u,v] = bore[(i+1)%bore.length];
    const pts = z<plane ? [[x,z]] : [];
    if ((z<plane)!==(v<plane)) pts.push([x+(u-x)*(z-plane)/(z-v),plane]);
    return pts;
  }));
}

const disk = r=>Math.PI*r*r;
// Area and first moment of the circular segment below the plane.
function circularBelow(plane,c) {
  const r = c.bore/2, h = c.z-plane, l = Math.sqrt(r*r-h*h);
  const area = r*r*Math.acos(h/r)-h*l;
  return {area,moment:c.z*area-2*l**3/3};
}
function toolsFor(c) {
  const bore = circle(c.bore/2,c.z);
  const pockets = [circle(c.headPocket/2,c.z),hexagon(c.nutPocket,c.z)];
  const below = boreBelow(0,bore), segment = circularBelow(0,c);
  return {bore,pockets,below,segment,above:integrals(bore).area-below.area,cap:disk(c.bore/2)-segment.area};
}

export function controlHalf(spec,index,x,analytic=false) {
  const c=spec.closure, {above,below,segment,cap,pockets}=toolsFor(c);
  const side = index===0?-1:1;
  const stepped = spec.tripart?.active;
  const edge = stepped ? side*shoulder.lower : spec.split+side*c.gap/2;
  const span = spec.width/2;
  // Below the datum the cavity wall follows |Y| = topWidth/2 + relief − Z.
  const seat = spec.drive ? (side<0?span:spec.drive.seat) : c.seat;
  const lower = analytic?segment:below;
  const pocket = analytic && index===0 ? disk(c.headPocket/2) : integrals(pockets[index]).area;
  const removed = (analytic?cap:above)*(seat-side*edge) + lower.area*(seat-toMM(topWidth)/2-c.relief)
    + lower.moment + pocket*(span-seat);
  const inner = stepped ? side*shoulder.upper : edge;
  const gross = integrals(clampSections(spec)[stepped?2*index:index]).area*spec.length;
  const surface = halfSurface(spec,side);
  let volume = gross-removed*axesOf(spec).length-loss(surface,analytic?disk:undefined);
  if (spec.zones) {
    // At and above the datum the wall is straight up to the shoulder.
    // The lower strip includes the tapered lip. All bevels end in a gap.
    const area = integrals(crossSections({...spec,split:edge-side*c.gap/2,top:zoneRules.relief})[index]).area;
    volume -= spec.zones.free*area;
    volume += surface.corners.length*bevel**2/2*(zoneRules.relief-spec.bottom);
  }
  if (spec.raised) {
    // Entire upper bore lies above the stepped lip on both architectures.
    const area=analytic?disk(c.bore/2):above+below.area;
    volume-=area*(seat-side*inner)+pocket*(span-seat);
  }
  const w = side<0 && spec.wall;
  if (w) {
    const area = !w.hole ? 0 : analytic ? disk(w.hole.radius) : integrals(circle(w.hole.radius,0)).area;
    volume += w.thickness*(w.length*w.height-area);
  }
  const h=side<0 && spec.hook;
  if (h) {
    const {gauge,depth,back}=hookRules;
    volume+=h.length*gauge*(back+h.opening+gauge+depth);
  }
  return {min:[x-spec.length/2,h?.outer??(side<0?-span:inner),spec.bottom],
    max:[x+spec.length/2,side<0?inner+(spec.vJoint&&!stepped?guide.reach:0):span,h?.top??w?.top??spec.top],volume};
}

export function controlCenter(spec,x,analytic=false) {
  const {above,below,cap}=toolsFor(spec.closure);
  const {foot,neck,ledge} = shoulder;
  const gross = 2*spec.length*(foot*ledge+neck*(spec.top-ledge)+(spec.vJoint?guide.reach**2:0));
  const gaps = (spec.zones?.free??0)*2*foot*zoneRules.relief;
  const upper = spec.raised ? 2*neck*(analytic?disk(spec.closure.bore/2):above+below.area) : 0;
  return {min:[x-spec.length/2,-foot,0],max:[x+spec.length/2,foot,spec.top],
    volume:gross-upper-2*foot*axesOf(spec).length*(analytic?cap:above)-loss(halfSurface(spec,0),analytic?disk:undefined)-gaps};
}

export function controlStop(x,analytic=false) {
  const {length,width,bottom,top,gap} = stop;
  const {bore}=toolsFor(c);
  const cut = analytic?circularBelow(gap,c):boreBelow(gap,bore);
  // The portion of the bore inside the cavity was already empty.
  const overlap = 2*((toMM(topWidth)/2+gap)*cut.area-cut.moment);
  return {min:[x-length/2,-width/2,bottom],max:[x+length/2,width/2,top],
    volume:integrals(stopSection()).area*length-(analytic?disk(c.bore/2):integrals(bore).area)*width+overlap};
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
  // A thin bridge far from the origin can lose a float32 ULP at each
  // face. Bound that error by the actual quantisation of its flat planes.
  const rounding=part==='tube_bridge'?
    (expected.max[0]-expected.min[0])*(expected.max[1]-expected.min[1])*
    [expected.max[2],expected.min[2]].reduce((sum,z)=>sum+Math.abs(z-Math.fround(z)),0):0;
  for (const vol of [stats.volume,solid.volume()]) {
    if (!Number.isFinite(vol) || Math.abs(vol-expected.volume)>Math.max(.001,expected.volume*1e-5)+rounding)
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
  const c=spec.closure, {bore,pockets}=toolsFor(c);
  const axis=x+anchorOf(spec);
  const offsets=axesOf(spec).slice(1).map(u=>u-anchorOf(spec));
  return withSolids(wasm,axis,({Manifold,own,alongX,alongY,separate})=>{
    const end = spec.width/2+1;
    const gaps = (spec.zones?.gaps??[]).map(([a,b])=>{
      const lo = a===-spec.length/2?a-1:a, hi = b===spec.length/2?b+1:b;
      const box = own(Manifold.cube([hi-lo,2*end,zoneRules.relief-spec.bottom+1]));
      return own(box.translate([x+lo,-end,spec.bottom-1]));
    });
    const through = alongY(bore,-end,end);
    const {drive} = spec;
    const seats = [drive?null:alongY(pockets[0],-end,-c.seat),alongY(pockets[1],drive?.seat??c.seat,end)];
    const translated=(solid,dx)=>own(solid.translate([dx,0,0]));
    const more=offsets.map(dx=>[translated(through,dx),...seats.map(s=>s && translated(s,dx))]);
    const upper=spec.raised;
    const atUpper=(path,a,b)=>alongY(path.map(([u,z])=>[u+upper.x-anchorOf(spec),z+upper.z-c.z]),a,b);
    const second=upper && atUpper(bore,-end,end);
    const entries = bodiesFor(spec);
    const bodies = clampSections(spec).map((section,i)=>{
      const {side} = entries[i];
      let body = alongX(section,x-spec.length/2,x+spec.length/2);
      const tools = cuttersFor(Manifold,own,halfSurface(spec,side),spec.top,x);
      if (side<0 && spec.wall) {
        const {length,height,thickness,y,inner,hole}=spec.wall;
        const wall=own(own(Manifold.cube([length,thickness,height])).translate([x-length/2,y,spec.top]));
        body=own(Manifold.union(body,wall));
        if (hole) tools.push(alongY(circle(hole.radius,hole.z).map(([u,z])=>[u+hole.x,z]),y-1,inner+1));
      }
      if (side && (side>0 || !drive)) tools.unshift(seats[side<0?0:1]);
      for (const [hole,left,right] of more) {
        tools.push(hole);
        if (side && (side>0 || !drive)) tools.push(side<0?left:right);
      }
      if (upper) {
        tools.push(second);
        if (side<0) tools.push(atUpper(pockets[0],-end,-c.seat));
        if (side>0) tools.push(atUpper(pockets[1],c.seat,end));
      }
      body=own(Manifold.difference([body,through,...tools,...gaps]));
      // Finish the carrier before fusing the overhang. Bevel tools extend past its edge.
      if (side<0 && spec.hook) {
        const h=spec.hook;
        body=own(Manifold.union(body,alongX(hookSection(h),x+h.lo,x+h.hi)));
      }
      return body;
    });
    const meshes = bodies.map((body,i)=>{
      const {id,side} = entries[i];
      for (let j=0;j<i;j++) separate(body,bodies[j]);
      const expected = side ? controlHalf(spec,side<0?0:1,x) : controlCenter(spec,x);
      return verifySolid(body,id,expected,axesOf(spec).length*Math.abs(side)+Number(!!upper)+channels(halfSurface(spec,side))+(side<0 && spec.wall?.hole?1:0),charge);
    });
    // Nominal hardware envelopes and direct outside insertion paths. Keep them
    // out of the part inventory and the STL files.
    if (drive) {
      // The DIN 933 enters from B. From A only a flat face and the bore
      // are required. The arm moves outside A, above the Rail base.
      const far = end+drive.length+drive.open;
      const shaft = alongY(circle(c.diameter/2,c.z),drive.seat-drive.length,far);
      const head = alongY(hexagon(hexHead.flats,c.z),drive.seat,far);
      const handle = alongY(circle(drive.key==='cam'?cam.radius:knob.radius,c.z),-far,-drive.half);
      for (const dx of offsets) {
        for (const hardware of [shaft,head,handle]) {
          const moved=translated(hardware,dx);
          for (const body of bodies) separate(body,moved);
          if (rail) separate(rail,moved);
        }
        if (rail) separate(rail,translated(through,dx));
      }
      for (const hardware of [shaft,head,handle]) {
        for (const body of bodies) separate(body,hardware);
        if (rail) separate(rail,hardware);
      }
      if (rail) separate(rail,through);
      return meshes;
    }
    if (spec.hook) {
      const {cable}=spec.hook;
      const path=alongX(sweptSection(cable),x+cable.lo,x+cable.hi);
      for (const body of bodies) separate(body,path);
      if (rail) separate(rail,path);
      const h=spec.hook;
      if (h.lid) {
        const prism=profile=>alongX(profile,x+h.lo,x+h.hi);
        const lid=prism(lidSection(h)), travel=prism(lidSection(h,true));
        const installed=alongX(sweptSection({...cable,start:cable.z}),x+cable.lo,x+cable.hi);
        for (const target of [...bodies,installed,...(rail?[rail]:[])]) separate(target,travel);
        separate(path,own(lid.translate([0,0,h.lid.lift])));
        meshes.push(verifySolid(lid,'hook_lid',lidTarget(h,x),0,charge));
        bodies.push(travel);
      }
    }
    if (spec.wall?.hole) {
      const {y,inner,hole}=spec.wall;
      const path=(r,a,b)=>alongY(circle(r,hole.z).map(([u,z])=>[u+hole.x,z]),a,b);
      const approach=path(post.tool,inner,end+post.length);
      const object=path(post.radius,y-post.length,y);
      const screw=path(2,y,inner); // independent M4 post
      for (const target of [...bodies,...(rail?[rail]:[])])
        for (const test of [approach,object,screw]) separate(target,test);
    }
    const reach = end+c.length+c.headHeight;
    const shaft = alongY(circle(c.diameter/2,c.z),-reach,c.length-c.seat);
    const headPath = alongY(circle(c.head/2,c.z),-reach,-c.seat);
    const nutPath = alongY(hexagon(c.nutFlats,c.z),c.seat,reach);
    const paths=[shaft,headPath,nutPath];
    for(const dx of offsets) {
      if(rail) separate(rail,translated(through,dx));
      paths.push(...[shaft,headPath,nutPath].map(p=>translated(p,dx)));
    }
    if (upper) {
      const extra=[atUpper(circle(c.diameter/2,c.z),-reach,c.length-c.seat),
        atUpper(circle(c.head/2,c.z),-reach,-c.seat),atUpper(hexagon(c.nutFlats,c.z),c.seat,reach)];
      for (const a of extra) for (const b of paths) separate(a,b);
      if (rail) for (const a of [second,...extra]) separate(rail,a);
      paths.push(...extra);
    }
    for (const body of bodies) {
      for (const hardware of paths) separate(body,hardware);
      if (rail) separate(body,rail);
    }
    if (rail) for (const envelope of [through,...paths]) separate(rail,envelope);
    return meshes;
  });
}

function stopPart(wasm,{id,side,x},spec,rail,charge) {
  return withSolids(wasm,x,({Manifold,own,alongX,alongY,separate})=>{
    const {bore}=toolsFor(c);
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

// Sweep the installed head and the straight driver up to free space.
// The clamp and stops are removed for servicing. Their transverse bolts
// are checked with the head in its final position, in both directions.
function checkAxial(wasm,p,rail,axes,spec) {
  withSolids(wasm,0,({Manifold,own,alongY,separate})=>{
    const vertical = (radius,a,b)=>own(own(Manifold.cylinder(b-a,radius,radius,facets)).translate([p.x,0,a]));
    if(!p.headRadius) return;
    const head = p.cone ? own(own(Manifold.cylinder(p.cone,p.radius-.1,p.headRadius,facets)).translate([p.x,0,p.seat])):
      vertical(p.headRadius,p.seat,p.headTop);
    const above = Math.max(spec.left.rise,spec.right.rise)+1;
    const below = -toMM(section.clearance)-spec.base.thickness-1;
    separate(rail,head);
    separate(rail,vertical(p.headRadius,p.cone?p.headTop:p.seat,above));
    separate(rail,vertical(p.shankRadius,below,above));
    for (const {x,pin} of axes) {
      const travel = circle(pin.bore/2,pin.z).map(([u,z])=>[x+u,z]);
      separate(head,alongY(travel,-p.headRadius-1,p.headRadius+1));
    }
  });
}

function tubePart(wasm,spec,rail,charge) {
  const t = spec.tube;
  return withSolids(wasm,0,({Manifold,own,alongX,separate})=>{
    // Inscribed control cylinder. The exact radial limits of both seats
    // are checked separately in the section tests on the exported mesh.
    const path = circle(t.r,t.z);
    const tube = alongX(path,-spec.total-1,spec.total+1);
    separate(rail,tube);
    if (!t.band) return;
    const b = bridgeSpec(t), a = t.x-b.length/2, end = a+b.length;
    const blank = alongX(tubeSection(t,-t.span,t.span,true),a,end);
    const solid = own(Manifold.difference([blank,...cuttersFor(Manifold,own,b,b.top)]));
    separate(rail,solid);
    separate(tube,solid);
    // Hardware is installed before the removable Clamp and stops.
    const deck = t.z+t.r+t.min;
    for (const {x,y} of b.cuts) {
      const vertical = (radius,lo,hi)=>own(own(Manifold.cylinder(hi-lo,radius,radius,64)).translate([x,y,lo]));
      const shaft = vertical(c.diameter/2,b.bottom-c.nutThickness,deck);
      const head = vertical(c.head/2,deck,50);
      const nut = vertical(c.nutFlats/Math.sqrt(3),b.bottom-c.nutThickness-10,b.bottom);
      for (const envelope of [shaft,head,nut])
        for (const target of [rail,solid,tube]) separate(target,envelope);
    }
    return verifySolid(solid,'tube_bridge',{min:[a,-t.span,b.bottom],max:[end,t.span,b.top],
      volume:(b.base.width*b.base.thickness-t.segment)*b.length-loss(b)},2,charge);
  });
}

export function generateDesign(wasm,design) {
  const {errors,clamp,mount,inventory,auxiliaries,spec} = resolveDesign(design);
  if (errors.length) throw new Error('dimensions');
  const charge = meshBudget();
  let halves = [], extras = [], bridge;
  const parts = [];
  if (design.rail) {
    const rail = generateRail(wasm,design.rail,solid=>{
      const axes = auxiliaries.map(p=>({x:p.x,pin:c}));
      if (mount) for(const u of axesOf(clamp)) axes.push({x:mount.x+u,pin:clamp.closure});
      if (mount && clamp.raised) axes.push({x:mount.x+clamp.raised.x,pin:{...clamp.closure,z:clamp.raised.z}});
      for (const p of spec.cuts) if (p.kind==='axial') checkAxial(wasm,p,solid,axes,spec);
      if (spec.tube) bridge = tubePart(wasm,spec,solid,charge);
      if (clamp) halves = clampParts(wasm,clamp,mount.x,solid,charge);
      extras = auxiliaries.map(p=>stopPart(wasm,p,spec,solid,charge));
    },charge);
    parts.push(rail);
    if (bridge) parts.push(bridge);
  } else halves = clampParts(wasm,clamp,0,null,charge);
  parts.push(...halves,...extras);
  checkModel(inventory,{parts});
  return {parts,stats:modelStats(parts)};
}
