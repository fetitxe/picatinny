// P2-A: alternative envelopes on unmodified P1 meshes. No exported parts or UI.
import assert from 'node:assert/strict';
import { mkdirSync,writeFileSync } from 'node:fs';
import init from 'manifold-3d';
import { section, toMM, minFeature } from '../../src/reference.js';
import { closure, defaultClamp,resolveDesign } from '../../src/assembly.js';
import { generateDesign } from '../../src/assembly-geometry.js';
import { newDesign } from '../../src/project.js';
import { switchLayout } from '../../src/fixings.js';
import { screws,seats } from '../../src/fixing-catalog.js';
import { defaultZones, resolveZones } from '../../src/zones.js';
import { inspectMesh } from '../../src/mesh.js';
import { footprint } from '../../src/operations.js';

const wasm=await init();
wasm.setup();
const {Manifold:M,Mesh}=wasm;
const out='artifacts/p2-0';
mkdirSync(out,{recursive:true});
const stack=[];
const own=m=>{stack.push(m);return m;};
function part(p) {
  const shape=own(new M(new Mesh({numProp:3,vertProperties:p.positions,triVerts:p.indices})));
  assert.equal(shape.status(),'NoError');
  return shape;
}
function checked(shape) {
  assert.equal(shape.status(),'NoError');
  const g=shape.getMesh();
  assert.equal(g.numProp,3);
  const stats=inspectMesh({positions:g.vertProperties,indices:g.triVerts});
  assert(stats.volume>0);
  assert(Math.abs(stats.volume-shape.volume())<.005);
  return stats;
}
const cylinder=(x,y,r,lo,hi,r2=r)=>own(own(M.cylinder(hi-lo,r,r2,128)).translate([x,y,lo]));
const box=(x,y,z,a,b,c)=>own(own(M.cube([a,b,c])).translate([x,y,z]));
const hit=(a,b)=>own(M.intersection(a,b)).volume();
const cut=(p,...tools)=>own(M.difference([p,...tools]));
const pitch=toMM(section.pitch), depth=toMM(section.depth), groove=toMM(section.groove);
const {leftProfile,rightProfile,...rail}=newDesign().rail;
const half={...defaultClamp(),adjustment:null};
const build=d=>generateDesign(wasm,d).parts.map(part);
const centerHoles=[], screwZones=[], centers=[], relief=[], ends=[], elevated=[];
try {
  const [bar]=build({rail});
  const first=resolveDesign({rail}).spec.centers[0];
  const bottom=-toMM(section.clearance)-Number(rail.thickness);
  for(const metric of ['M3','M4','M5']) {
    const s=screws[metric], b=s.diameter/2;
    const bore=footprint({kind:'counterbore',metric},0);
    const cone=footprint({kind:'countersink',metric},0);
    for(const [position,x] of [['groove',first+pitch],['crest',0]]) {
      const bySlot=position==='groove';
      const through=cylinder(x,0,b,bottom-1,1);
      const raw=cut(bar,through);
      const grooveHalfRemaining=groove/2-b;
      // A nominal seat at the crest plane may be interrupted by a groove.
      for(const [kind,f] of [['flat',bore],['cone',cone]]) {
        const seat=kind==='flat'?cylinder(x,0,f.rim,-f.depth,1):
          cylinder(x,0,b,-f.depth,0,f.rim);
        const shallow=cut(raw,seat);
        const shoulder=kind==='flat'?f.rim:cone.rim;
        const lowered=kind==='flat'?cylinder(x,0,f.rim,-depth-f.depth,1):
          own(M.union([cylinder(x,0,b,-depth-f.depth,-depth,f.rim),cylinder(x,0,f.rim,-depth,1)]));
        const deep=cut(raw,lowered);
        const stats=checked(deep);
        assert.equal(stats.euler,0);
        const targetZ=-depth-f.depth;
        const ring=cut(cylinder(x,0,shoulder,targetZ-.5,targetZ-.01),
          cylinder(x,0,b,targetZ-.6,targetZ));
        assert(Math.abs(hit(deep,ring)-ring.volume())<.0001);
        const z=kind==='flat'?-f.depth:-f.depth/2;
        const rad=kind==='flat'?f.rim:(f.rim+b)/2;
        const band=cylinder(x,0,rad,z-.002,z);
        const coverage=hit(bar,band)/band.volume();
        const loweredBand=cylinder(x,0,rad,z-depth-.002,z-depth);
        const lowerCover=hit(bar,loweredBand)/loweredBand.volume();
        assert(Math.abs(lowerCover-1)<1e-6);
        if (kind==='cone'&&bySlot) assert(coverage<.98);
        if (kind==='flat') assert(Math.abs(coverage-1)<1e-6);
        assert(deep.volume()<shallow.volume());
        const headSweep=cylinder(x,0,f.rim,-depth,-depth+.1);
        const gapToCrest=pitch/2-groove/2;
        const nominalCollision=hit(bar,headSweep);
        assert(nominalCollision>0);
        assert(f.rim>(bySlot?groove/2:gapToCrest));
        centerHoles.push({metric,position,kind,seatPlaneOrMidConeCoverage:coverage,lowerCover,
          nominalWall:targetZ-bottom,shallowVolume:shallow.volume(),deepVolume:stats.volume,
          grooveHalfRemaining:bySlot?grooveHalfRemaining:null});
      }
    }
  }
  // With a 0.01 mm margin a standard M5 conical seat cannot be centred
  // on the first or last pitch of a rail without extra uncut length.
  for(const metric of ['M3','M4','M5']) for(const kind of ['counterbore','countersink']) {
    const f=footprint({kind,metric},0);
    assert.equal(pitch/2-f.rim>=minFeature,!(metric==='M5'&&kind==='countersink'));
  }
  // Rounded top outline vs taper. Clip only material in the free extension.
  const length=resolveDesign({rail}).spec.length, end=length/2;
  for(const size of [2,5,10]) for(const side of [-1,1]) {
    const key=side<0?'left':'right';
    const extra={...rail,[key]:'free',[key+'Length']:String(size)};
    const [full]=build({rail:extra});
    const halfWidth=toMM(section.outside)/2, reach=halfWidth*.65;
    for(const style of ['round','taper','tangent']) {
      const tools=[];
      for (const sign of [-1,1]) {
        const at=(d,y)=>[side*(end+d),sign*y];
        if(style==='round') {
          const r=Math.min(size,halfWidth-reach);
          const outer=box(side<0?-end-size-1:end+size-r,sign<0?-halfWidth-1:halfWidth-r,-15,r+1,r+1,19);
          tools.push(cut(outer,cylinder(side*(end+size-r),sign*(halfWidth-r),r,-16,5)));
        } else {
          // Two equal-radius arcs with a common midpoint tangent. Clamp
          // the narrowing of very short ends so that each arc stays monotone.
          const dy=Math.min(.6*size,halfWidth-reach);
          const radius=(size**2+dy**2)/(4*dy);
          const curve=t=>radius-Math.sqrt(radius**2-t*t);
          assert(Math.abs(curve(size/2)-dy/2)<1e-8);
          const tangent=style==='tangent';
          const tip=tangent?halfWidth-dy:reach;
          const path=tangent?Array.from({length:257},(_,i)=>{
            const d=size*i/256;
            return at(d,i<=128 ? halfWidth-curve(d) : tip+curve(size-d));
          }):[at(0,halfWidth),at(size,reach)];
          const line=[...path,at(size+1,tip),at(size+1,halfWidth+1),at(0,halfWidth+1)];
          if(side*sign<0) line.reverse();
          tools.push(own(own(M.extrude([line],19)).translate([0,0,-15])));
        }
      }
      const result=cut(full,...tools), st=checked(result);
      const interior=box(-end+.001,-15,-15,length-.002,30,19);
      // Check overlap of removal tools directly. Subtracting separately clipped
      // Float32 bodies is also recorded, with the P1 absolute volume budget.
      const overlap=tools.reduce((n,t)=>n+hit(t,interior),0);
      assert.equal(overlap,0);
      const delta=hit(full,interior)-hit(result,interior);
      assert(Math.abs(delta)<.001,JSON.stringify({side,style,size,delta}));
      assert(result.volume()<full.volume()&&st.euler===2);
      ends.push({size,side,style,overlap,interiorDelta:delta,removed:full.volume()-result.volume()});
    }
  }
  for(const style of ['round','taper','tangent']) for(const size of [2,5,10]) {
    const pair=ends.filter(e=>e.size===size&&e.style===style);
    assert(Math.abs(pair[0].removed-pair[1].removed)<.001);
  }

  for(const metric of ['M3','M4']) {
    const s=screws[metric], nut=seats[metric], headR=(s.head+.4)/2, nutR=(nut.flats+.2)/Math.sqrt(3);
    const r=s.diameter/2;
    const slotMargin=groove/2-Math.sqrt(r*r-closure.z**2);
    assert(slotMargin>minFeature && depth+closure.z-r>minFeature);
    assert(30-2*closure.seat>nut.nutHeight && closure.seat+s.headHeight<=18);
    // Conservative circular bound for the lateral nut seat. Primary closure
    // stays the P1 M4. This tests the space for a second closure only.
    for (const tripart of [false,true]) {
      const clamp={...switchLayout(half,tripart),zones:defaultZones()};
      const {mount}=resolveDesign({rail,clamp});
      const x=mount.x+resolveZones(clamp).pads[1].x, z=6.5;
      const lateral=(x,z,r,from,to)=>own(own(own(M.cylinder(to-from,r,r,128))
        .rotate([-90,0,0])).translate([x,from,z]));
      const [support,...jaws]=build({rail,clamp});
      const bore=lateral(x,z,r,-20,20);
      const head=lateral(x,z,headR,-20,-closure.seat);
      const nutBound=lateral(x,z,nutR,closure.seat,20);
      const main=lateral(mount.slot,closure.z,closure.nutPocket/Math.sqrt(3),-20,20);
      const tools=[bore,head,nutBound];
      assert(tools.every(t=>hit(t,main)<1e-8 && hit(t,support)<1e-8));
      const positive=lateral(x,closure.z,r,-20,20);
      const blockedVolume=hit(positive,support);
      assert(blockedVolume>.001);
      const loss=jaws.map((body,i)=>{
        const hollow=cut(body,...tools);
        const s=checked(hollow);
        assert.equal(s.euler,checked(body).euler-2);
        assert.equal(hit(body,head)>1e-5,i===0);
        assert.equal(hit(body,nutBound)>1e-5,i===jaws.length-1);
        return body.volume()-hollow.volume();
      });
      assert(loss.every(v=>v>0));
      const roof=18+closure.bottom-z-Math.max(nutR,headR);
      assert(roof>1 && 11+closure.bottom-z-Math.max(nutR,headR)<0);
      elevated.push({metric,tripart,x,z,roof,blockedVolume,loss});
    }
    for (const [body,zones] of [[24,defaultZones()],[34.0152,{...defaultZones(),span:'12'}]]) {
      const z=resolveZones({...half,clampLength:String(body),zones});
      const separation=z.pads[1].x-z.pads[0].x;
      const multiples=[1,2,3,4].map(n=>Math.abs(separation-n*pitch));
      const error=Math.min(...multiples);
      const slack=z.span/2-Math.max(headR,nutR)-minFeature;
      const shared=error<=2*slack;
      assert.equal(shared,body!==24||metric==='M3');
      assert.equal(error<=slack,body!==24);
      screwZones.push({metric,body,separation,slotMargin,headR,nutR,slack,error,
        bothCentered:error<1e-8,firstCentered:error<=slack,sharedShift:shared,
        raisedLowerBound:Math.max(headR,nutR)+minFeature,
        raisedUpperBound:18+closure.bottom-Math.max(headR,nutR)-minFeature});
    }
  }
  for(const segmented of [false,true]) {
    const c={...switchLayout(half,true),clampLength:'44',...(segmented?{zones:defaultZones()}:{})};
    const [,middle]=build({clamp:c});
    const top=18+closure.bottom;
    for(const metric of ['M3','M4','M5']) {
      const ins=footprint({kind:'inserts',metric},0,true);
      // A central blind pocket can sit above the locator only if the
      // actual vertical section retains a floor over the open channel.
      const x=segmented?resolveZones(c).locator.x:0;
      const floor=top-ins.depth-(closure.z+closure.bore/2);
      const edge=6.3-ins.head;
      assert(floor>=1&&edge>=minFeature);
      const tool=cylinder(x,0,ins.radius,top-ins.depth,top+1);
      const result=cut(middle,tool);
      const st=checked(result);
      const expected=64*Math.sin(Math.PI/64)*ins.radius**2*ins.depth;
      assert(Math.abs(middle.volume()-result.volume()-expected)<.001);
      const low=11+closure.bottom-ins.depth-(closure.z+closure.bore/2);
      assert(low<1);
      centers.push({segmented,metric,floor,edge,low,volume:st.volume});
    }
    const mount=resolveDesign({rail,clamp:c}).mount;
    assert(mount);
    const x=mount.x+(segmented?resolveZones(c).locator.x:0)+pitch/2;
    const tip=cylinder(x,0,1.5,-1,top);
    assert(hit(bar,tip)>6);
  }
  for(const tripart of [false,true]) for(const segmented of [false,true]) {
    const c={...switchLayout(half,tripart),clampLength:'44',...(segmented?{zones:defaultZones()}:{})};
    const bodies=build({clamp:c});
    const initial=bodies.reduce((sum,b)=>sum+b.volume(),0);
    let loss=0;
    for(const side of [-1,1]) {
      const original=side<0?bodies[0]:bodies.at(-1);
      // Two non-through windows per outer face, clear of the roof and the fastener.
      const tools=[-18,7].map(x=>box(x,side<0?-19:15,5,11,4,5));
      const result=cut(original,...tools);
      assert.equal(checked(result).euler,checked(original).euler);
      loss+=original.volume()-result.volume();
    }
    assert(Math.abs(loss-660)<.001);
    relief.push({tripart,segmented,initial,loss,percent:100*loss/initial});
  }
  writeFileSync(out+'/geometry.json',JSON.stringify({centerHoles,ends,screwZones,elevated,centers,relief},null,2)+'\n');
  console.log({holes:centerHoles.length,ends:ends.length,screwZones:screwZones.length,
    elevated:elevated.length,inserts:centers.length,lightening:relief.map(p=>p.percent)});
} finally { for(const shape of stack.reverse()) shape.delete(); }
