import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import init from 'manifold-3d';
import { endCases,bar,mounting,clamps } from './end-cases.mjs';
import { clampSections,resolveDesign } from '../src/assembly.js';
import { contours } from '../src/ends.js';
import { generateRail } from '../src/rail-geometry.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { serializeDesign,parseDesign } from '../src/project.js';
import { encodeSTL } from '../src/stl.js';

const dir='artifacts/p2-1e/models';
await mkdir(dir,{recursive:true});
const wasm=await init();
wasm.setup();
const {Manifold:M}=wasm;
let models=0;
for (const [key,design] of endCases()) {
  const json=serializeDesign(design);
  const copy=parseDesign(json);
  const {errors,inventory}=resolveDesign(copy);
  assert.deepEqual(errors,[]);
  const {parts}=generateDesign(wasm,copy);
  const mesh=parts[0];
  if (key.startsWith('end-floor') || key.startsWith('end-crest') || key.startsWith('end-slide')) {
    const {blocks,...plain}=copy.rail;
    assert.equal(blocks[0].kind,'axial');
    await mkdir(dir+'/bare',{recursive:true});
    await writeFile(dir+'/bare/'+key+'.stl',Buffer.from(encodeSTL(generateRail(wasm,plain))));
  }
  if (key==='end-slide3') {
    await mkdir(dir+'/assembly',{recursive:true});
    for (const [i,p] of parts.entries())
      await writeFile(dir+'/assembly/'+p.part+'.stl',Buffer.from(encodeSTL(p,inventory.parts[i])));
  }
  const stl=Buffer.from(encodeSTL(mesh));
  assert.deepEqual(stl,Buffer.from(encodeSTL(generateRail(wasm,design.rail))));
  await writeFile(dir+'/'+key+'.json',json);
  await writeFile(dir+'/'+key+'.stl',stl);
  models++;
}

// Sweep the uncut section of each jaw over the full approach and return.
// This also encloses the partial supports of the segmented layouts. The
// transverse locator is installed afterwards. Check it in every slot.
const {Mesh}=wasm;
const comparison=[];
let paths=0,poses=0,blocked=0,slots=0,pinConflicts=0;
for (const length of [5,10,100]) {
  const run=length-2,inset=Math.min(.6*run,3.7);
  const radius=(run**2+inset**2)/(4*inset);
  const [a,b]=contours({kind:'free',rise:0,length}).plan;
  // Compare both plan views with identical land, final width and drop.
  // The double arc ends parallel to X, at right angles to the front.
  const stations=[.25,.5,.75].map(t=>{
    const d=t*run, u=2+d;
    const curve=x=>radius-Math.sqrt(radius**2-x*x);
    const double=t<=.5 ? curve(d) : inset-curve(run-d);
    const arc=c=>c.v+Math.sqrt(c.r**2-(u-c.u)**2);
    const blend=10.6045-(u<=a.u+a.r*Math.sin(a.b)?arc(a):u>=b.u+b.r*Math.sin(b.a)?arc(b):
      a.v+a.r/Math.cos(a.b)-(u-a.u)*Math.tan(a.b));
    assert(double>0 && double<inset && blend>0 && blend<inset);
    return {t,double,blend};
  });
  comparison.push({length,radius,stations});
  for (const sign of [-1,1]) for (const kind of ['free','stop']) for (const datum of ['floor','crest']) {
    const side=sign<0?'left':'right';
    const rail=mounting(bar({value:'9',[side]:kind,[side+'Length']:String(length)}),datum);
    const {spec}=resolveDesign({rail});
    const edge=spec.length/2;
    generateRail(wasm,rail,solid=>{
      const owned=[];
      const own=s=>{owned.push(s);return s;};
      const hit=(s,t)=>{
        const m=M.intersection(s,t);
        try {
          assert.equal(m.status(),'NoError');
          return m.volume()>.00001;
        } finally {m.delete();}
      };
      try {
        const heads=spec.cuts.map(p=>{
          const tool=(r,lo,hi)=>own(own(M.cylinder(hi-lo,r,r,128)).translate([p.x,0,lo]));
          assert(!hit(solid,tool(p.shankRadius,-65,60)));
          assert(!hit(solid,tool(p.headRadius,p.seat,60)));
          assert(hit(solid,tool(p.rim+.2,p.seat,60)));
          return tool(p.headRadius,p.seat,p.headTop);
        });
        for (const x of spec.centers) for (const direction of [-1,1]) {
          const pin=own(own(M.cylinder(120,2.25,2.25,128))
            .transform([1,0,0,0,0,0,direction,0,0,-direction,0,0,x,60*direction,.75,1]));
          assert(!hit(solid,pin));
          const blocked=heads.some(h=>hit(h,pin));
          assert.equal(blocked,datum==='crest' && spec.cuts.some(p=>p.x===x));
          if (blocked) pinConflicts++;
          slots++;
        }
        for(const clamp of clamps()) {
          const c=resolveDesign({rail,clamp}).clamp;
          for(const direction of [-1,1]) {
            let collision=false;
            const bound=edge+length+c.length;
            for (const outline of clampSections(c)) {
              const profile=direction>0?outline:outline.map(([y,z])=>[-y,z]).reverse();
              const sweep=own(own(M.extrude([profile],2*bound))
                .transform([0,direction,0,0,0,0,1,0,direction,0,0,0,-direction*bound,0,0,1]));
              if (hit(solid,sweep)) collision=true;
              for (const h of heads) assert(!hit(h,sweep));
            }
            assert.equal(collision,kind==='stop');
            paths++;
          }
          // Check the actual trimmed meshes at the raised face as well.
          const jaws=generateDesign(wasm,{clamp}).parts.map(p=>
            own(new M(new Mesh({numProp:3,vertProperties:p.positions,triVerts:p.indices}))));
          for (const overlap of [-1,1,4]) {
            const moved=jaws.map(j=>own(j.translate([sign*(edge-c.length/2+overlap),0,0])));
            const collision=moved.some(p=>hit(solid,p));
            assert.equal(collision,kind==='stop' && overlap>0);
            for (const h of heads) assert(!moved.some(p=>hit(h,p)));
            if (collision) blocked++;
            poses++;
          }
        }
      } finally {for(const s of owned.reverse()) s.delete();}
    });
  }
}
const counts={models,paths,poses,blocked,slots,pinConflicts};
assert.deepEqual(counts,{models:38,paths:192,poses:288,blocked:96,slots:432,pinConflicts:48});
await writeFile(dir+'/comparison.json',JSON.stringify(comparison,null,2));
console.log(counts);
