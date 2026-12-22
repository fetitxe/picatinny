import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import init from 'manifold-3d';
import { hookCases } from './hook-cases.mjs';
import { resolveDesign } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { serializeDesign,parseDesign } from '../src/project.js';
import { encodeSTL } from '../src/stl.js';

const dir='artifacts/p2-3/models';
await mkdir(dir+'/bare',{recursive:true});
const wasm=await init();
wasm.setup();
// Independent sweep: convex hull of two straight cylinders, including the
// complete overhang. Compare against the actual triangulated parts, not
// against the section used to build the hook.
const {Manifold:M,Mesh}=wasm;
let models=0,paths=0,checks=0;
function checkTravel(key,resolved,parts) {
  const owned=[];
  const own=s=>{owned.push(s);return s;};
  const common=(a,b)=>{
    const m=own(M.intersection(a,b));
    assert.equal(m.status(),'NoError');
    return Math.abs(m.volume());
  };
  const clear=(a,b)=>{assert(common(a,b)<.0001,key);checks++;};
  try {
    const {clamp,mount}=resolved,h=clamp.hook,c=h.cable;
    const origin=mount?.x??0;
    const cable=z=>own(own(M.cylinder(h.length+20,h.diameter/2,h.diameter/2,128))
      .transform([0,1,0,0, 0,0,1,0, 1,0,0,0, origin+h.lo-10,c.y,z,1]));
    const low=cable(c.z),high=cable(c.start);
    const sweep=own(M.hull([low,high]));
    paths++;
    assert.equal(sweep.status(),'NoError');
    const solid=p=>own(new M(new Mesh({numProp:3,vertProperties:p.positions,triVerts:p.indices})));
    for (const p of parts) {
      const target=solid(p);
      clear(target,sweep);
      if (p.part==='clamp_a') {
        assert(common(target,own(low.translate([0,0,-.1])))>.01,key+' floor contact');
        assert(common(target,own(low.translate([0,-.5,0])))>.01,key+' lip');
        assert(common(target,own(low.translate([0,.5,0])))>.01,key+' back');
      }
    }
    const bolt=own(own(M.cylinder(100,4.2,4.2,128)).rotate([90,0,0]));
    for (const x of [origin,...resolved.auxiliaries.map(a=>a.x)])
      clear(sweep,own(bolt.translate([x,50,.75])));
    // A small obstacle in the external segment misses BOTH endpoints.
    const block=own(own(M.cube([1,.4,.4],true)).translate([origin+h.hi+4,c.y+.75*c.radius,(c.z+c.start)/2]));
    clear(low,block);
    clear(high,block);
    assert(common(sweep,block)>.15,key+' intermediate obstruction');
  } finally {for(const p of owned.reverse()) p.delete();}
}
for (const [key,design] of hookCases()) {
  const json=serializeDesign(design);
  const copy=parseDesign(json);
  const resolved=resolveDesign(copy);
  const {errors,inventory}=resolved;
  assert.deepEqual(errors,[]);
  const {parts}=generateDesign(wasm,copy);
  checkTravel(key,resolved,parts);
  const {hook,...body}=copy.clamp;
  const bare=generateDesign(wasm,{...copy,clamp:body}).parts;
  assert.equal(parts.length,bare.length);
  assert.equal(parts.filter(p=>p.part.startsWith('clamp_')).length,2);
  for (const [i,p] of parts.entries()) {
    const data=Buffer.from(encodeSTL(p,inventory.parts[i]));
    const other=Buffer.from(encodeSTL(bare[i],inventory.parts[i]));
    if (p.part==='clamp_a') {
      assert.notDeepEqual(data,other);
      await writeFile(dir+'/bare/'+key+'.stl',other);
    } else assert.deepEqual(data,other);
    await writeFile(dir+'/'+key+'_'+p.part+'.stl',data);
    models++;
  }
  await writeFile(dir+'/'+key+'.json',json);
}
assert.equal(models,31);
console.log({models,paths,checks,intermediateObstacles:paths,unchanged:models-paths});
