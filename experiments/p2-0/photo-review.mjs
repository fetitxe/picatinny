// Isolated civil mount checks. Dimensions are P1 conventions or test inputs,
// never measurements of the two photos. Nothing here is an exportable design.
import assert from 'node:assert/strict';
import { mkdirSync,writeFileSync } from 'node:fs';
import init from 'manifold-3d';
import { section,toMM } from '../../src/reference.js';
import { defaultClamp,resolveDesign } from '../../src/assembly.js';
import { generateDesign } from '../../src/assembly-geometry.js';
import { m4,requestedStops } from '../../src/auxiliary.js';
import { newDesign } from '../../src/project.js';
import { switchLayout } from '../../src/fixings.js';
import { defaultZones } from '../../src/zones.js';
import { screws } from '../../src/fixing-catalog.js';
import { footprint } from '../../src/operations.js';
import { inspectMesh } from '../../src/mesh.js';

const wasm=await init();
wasm.setup();
const {Manifold:M,Mesh}=wasm;
const stack=[], ends=[], pairs=[];
const own=m=>{stack.push(m);return m;};
function volume(m) {
  assert.equal(m.status(),'NoError');
  assert(Number.isFinite(m.volume()));
  return m.volume();
}
function parts(design) {
  return generateDesign(wasm,design).parts.map(p=>
    own(new M(new Mesh({numProp:3,vertProperties:p.positions,triVerts:p.indices}))));
}
function meshCheck(m,euler) {
  assert(volume(m)>0);
  const g=m.getMesh();
  const stats=inspectMesh({positions:g.vertProperties,indices:g.triVerts});
  assert.equal(stats.euler,euler);
}
const hit=(a,b)=>Math.abs(volume(own(M.intersection(a,b))));
const {leftProfile,rightProfile,...bar}=newDesign().rail;
const half={...defaultClamp(),adjustment:null};
const depth=toMM(section.depth), tol=.0001;
const vertical=(x,r,lo,hi)=>own(own(M.cylinder(hi-lo,r,r,128)).translate([x,0,lo]));
const transverse=(x,d)=>own(own(own(M.cylinder(m4.length,d/2,d/2,128))
  .rotate([-90,0,0])).translate([x,-m4.length/2,m4.z]));

try {
  const layouts=[];
  for(const tripart of [false,true]) for(const segmented of [false,true]) {
    const clamp={...switchLayout(half,tripart),...(segmented?{zones:defaultZones()}:{})};
    layouts.push({tripart,segmented,jaws:parts({clamp})});
  }
  // Take an inclined cut on the exterior only. Leave the first 2 mm of
  // extension intact. The optional lateral cuts also narrow the last 3 mm.
  for(const side of [-1,1]) for(const kind of ['free','stop']) {
    const key=side<0?'left':'right';
    const rail={...bar,[key]:kind,[key+'Length']:'5',[key+'Rise']:'2'};
    const {spec}=resolveDesign({rail});
    const edge=spec.length/2;
    const [original]=parts({rail});
    const trim=(m,normal,limit)=>own(m.trimByPlane(normal,-limit/Math.hypot(...normal)));
    const inclined=trim(original,[-side,0,-1],edge+2+spec[key].rise);
    const limit=edge+2+toMM(section.outside)/2;
    const tapered=trim(trim(inclined,[-side,1,0],limit),[-side,-1,0],limit);
    assert(volume(original)>volume(inclined) && volume(inclined)>volume(tapered));
    for(const [shape,part] of [['original',original],['inclined',inclined],['tapered',tapered]]) {
      meshCheck(part,2);
      // Before the shoulder, inside its intact strip and across the slope.
      // Static samples without transverse hardware, not a sliding test.
      for(const overlap of [-1,1,4]) {
        const sample=own(part.translate([side*(Number(half.clampLength)/2-overlap-edge),0,0]));
        for(const {tripart,segmented,jaws} of layouts) {
          const intersection=jaws.reduce((v,jaw)=>v+hit(sample,jaw),0);
          const blocked=kind==='stop' && overlap>0;
          assert(blocked ? intersection>tol : intersection<=tol,
            JSON.stringify({side,kind,shape,overlap,tripart,segmented,intersection}));
          if(blocked && shape!=='original') {
            const reference=ends.find(e=>e.side===side && e.kind===kind && e.shape==='original' &&
              e.overlap===overlap && e.tripart===tripart && e.segmented===segmented);
            assert(overlap===1 ? Math.abs(reference.intersection-intersection)<=tol :
              reference.intersection>intersection+tol);
          }
          ends.push({side,kind,shape,overlap,tripart,segmented,intersection});
        }
      }
    }
  }

  // First/last are deliberately the same stations as the removable stops.
  // They are stress cases, not a pattern inferred from the images.
  for(const count of [1,2,5,13]) {
    const rail={...bar,value:String(count)};
    const {spec}=resolveDesign({rail});
    const slots=spec.centers;
    const xs=requestedStops({rail,auxiliaries:['left','right'].map(side=>({side,kind:'stop'}))})
      .map(s=>s.x);
    assert.deepEqual(xs,[slots[0],slots.at(-1)]);
    if(count===1) {assert.equal(xs[0],xs[1]); continue;}
    const [stock]=parts({rail});
    const bottom=-toMM(section.clearance)-spec.base.thickness;
    const axes=slots.map(x=>[transverse(x,m4.diameter),transverse(x,m4.bore)]);
    for(const metric of ['M3','M4']) for(const datum of ['crest','floor']) {
      const s=screws[metric], f=footprint({kind:'counterbore',metric},0);
      const seat=(datum==='crest'?0:-depth)-f.depth, top=seat+s.headHeight;
      const tools=xs.flatMap(x=>[vertical(x,s.diameter/2,bottom-1,1),vertical(x,f.rim,seat,1)]);
      const cut=own(M.difference([stock,...tools]));
      meshCheck(cut,-2); // two through holes
      const heads=own(M.union(xs.map(x=>vertical(x,s.head/2,seat,top))));
      assert(hit(cut,heads)<=tol);
      const gaps=[m4.diameter,m4.bore].map(d=>m4.z-d/2-top);
      const intersections=axes.map(([shaft,path],i)=>{
        const same=xs.includes(slots[i]);
        return [shaft,path].map((axis,k)=>{
          assert(hit(cut,axis)<=tol);
          const v=hit(heads,axis);
          assert(same && datum==='crest' ? v>tol : v<=tol);
          if(same) assert.equal(gaps[k]<0,v>tol);
          return v;
        });
      });
      pairs.push({count,metric,datum,top,gaps,intersections});
    }
  }
  const out='artifacts/p2-0';
  mkdirSync(out,{recursive:true});
  writeFileSync(out+'/photo-review.json',JSON.stringify({ends,pairs},null,2)+'\n');
  console.log({endChecks:ends.length,blocked:ends.filter(e=>e.intersection>tol).length,
    pairs:pairs.length,stations:pairs.reduce((n,p)=>n+p.count,0),
    gaps:pairs.slice(0,2).map(p=>p.gaps)});
} finally {
  for(const m of stack.reverse()) m.delete();
}
