import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import init from 'manifold-3d';
import { axialCases } from './step-cases.mjs';
import { clampSections,resolveDesign,closure } from '../src/assembly.js';
import { stopSection } from '../src/auxiliary.js';
import { pinGap,blocksPin } from '../src/axial.js';
import { generateRail } from '../src/rail-geometry.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { serializeDesign,parseDesign } from '../src/project.js';
import { encodeSTL } from '../src/stl.js';

const dir='artifacts/p2-1c/models';
await mkdir(dir,{recursive:true});
const wasm=await init();
wasm.setup();
const {Manifold:M}=wasm;
let models=0,poses=0,blocked=0,paths=0,bodies=0;
for (const [key,design] of axialCases()) {
  const json=serializeDesign(design);
  const copy=parseDesign(json);
  const {spec,clamp,errors,inventory}=resolveDesign(copy);
  assert.deepEqual(errors,[]);
  const {parts}=generateDesign(wasm,copy);
  const mesh=parts[0];
  if (key==='axial-cam3') {
    await mkdir(dir+'/assembly',{recursive:true});
    for (const [i,p] of parts.entries())
      await writeFile(dir+'/assembly/'+p.part+'.stl',Buffer.from(encodeSTL(p,inventory.parts[i])));
  }
  const stl=Buffer.from(encodeSTL(mesh));
  assert.deepEqual(stl,Buffer.from(encodeSTL(generateRail(wasm,design.rail))));
  await writeFile(dir+'/'+key+'.json',json);
  await writeFile(dir+'/'+key+'.stl',stl);
  models++;

  // Continuous swept solids, no sampling along the movement axis. Compare
  // both directions with the empty holes and with the screws installed.
  generateRail(wasm,copy.rail,rail=>{
    const owned=[];
    const own=s=>{owned.push(s);return s;};
    const intersect=(a,b)=>{
      const result=M.intersection(a,b);
      try {
        assert.equal(result.status(),'NoError');
        return result.volume()>.00001;
      } finally { result.delete(); }
    };
    try {
      const heads=spec.cuts.map(p=>{
        const vertical=(r,lo,hi)=>own(own(M.cylinder(hi-lo,r,r,128)).translate([p.x,0,lo]));
        assert(!intersect(rail,vertical(p.shankRadius,-65,60)));
        assert(!intersect(rail,vertical(p.headRadius,p.seat,60)));
        // A wider tool cannot pass the entry in either direction.
        assert(intersect(rail,vertical(p.rim+.2,p.seat,60)));
        return vertical(p.headRadius,p.seat,p.headTop);
      });
      if (/^axial-M/.test(key)) for (const x of spec.centers) {
        poses++;
        for (const diameter of [4,4.5]) {
          const pin={...closure,bore:diameter};
          const conflicts=spec.cuts.map(p=>blocksPin(p,x,pin));
          const center=spec.cuts.find(p=>p.x===x);
          if (center) {
            const expected=center.headTop> -1 ? (diameter===4?-1.05:-1.30) : (diameter===4?1.9472:1.6972);
            assert(Math.abs(pinGap(center,x,pin)-expected)<1e-8);
          }
          if (diameter===4 && conflicts.some(Boolean)) blocked++;
          for (const sign of [-1,1]) {
            const sweep=own(own(M.cylinder(120,diameter/2,diameter/2,128))
              .transform([1,0,0,0,0,0,sign,0,0,-sign,0,0,x,60*sign,.75,1]));
            assert(!intersect(rail,sweep));
            assert.deepEqual(heads.map(h=>intersect(h,sweep)),conflicts);
            paths++;
          }
        }
      }
      if (clamp) {
        // Sweep full uncut sections, conservative even in segmented gaps.
        const end=spec.length/2+clamp.length;
        for (const outline of [...clampSections(clamp),stopSection()]) {
          for (const sign of [-1,1]) {
            const oriented=sign>0 ? outline : outline.map(([y,z])=>[-y,z]).reverse();
            const sweep=own(own(M.extrude([oriented],2*end))
              .transform([0,sign,0,0,0,0,1,0,sign,0,0,0,-sign*end,0,0,1]));
            assert(!intersect(rail,sweep));
            for (const head of heads) assert(!intersect(head,sweep));
            bodies++;
          }
        }
      }
    } finally { for (const s of owned.reverse()) s.delete(); }
  });
}
assert.deepEqual({models,poses,blocked,paths,bodies},{models:31,poses:80,blocked:12,paths:320,bodies:84});
console.log({models,poses,blocked,paths,bodies});
