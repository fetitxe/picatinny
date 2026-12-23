import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import init from 'manifold-3d';
import { metricCases } from './metric-cases.mjs';
import { resolveDesign } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { serializeDesign,parseDesign } from '../src/project.js';
import { encodeSTL } from '../src/stl.js';

const dir='artifacts/p2-5a/models';
await mkdir(dir,{recursive:true});
const wasm=await init();
wasm.setup();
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
    const {clamp,mount}=resolved;
    const x=(mount?.x??0)+(clamp.zones?.locator.x??0);
    // Straight swept volumes in both service directions, independent of generator tools.
    const path=(a,b,r,n=128,angle=0)=>own(own(own(own(M.cylinder(b-a,r,r,n))
      .rotate([0,0,angle])).rotate([90,0,0])).translate([x,b,.75]));
    const head=path(-90,-13.2,2.75), shaft=path(-90,16.8,1.5);
    const nut=path(13.2,90,5.5/Math.sqrt(3),6), keyTool=path(-90,-13.2,2.5/Math.sqrt(3));
    const punch=path(-90,90,1.6);
    const wrong=path(13.2,15.6,5.5/Math.sqrt(3),6,30);
    for(const p of parts) {
      const target=own(new M(new Mesh({numProp:3,vertProperties:p.positions,triVerts:p.indices})));
      for(const tool of [head,shaft,keyTool,nut,punch]) clear(target,tool);
      if(['clamp_a','clamp_left'].includes(p.part)) assert(common(target,own(head.translate([0,.1,0])))>.1,key);
      if(['clamp_b','clamp_right'].includes(p.part)) {
        assert(common(target,own(nut.translate([0,-.1,0])))>.1,key);
        assert(common(target,wrong)>.1,key);
      }
    }
    for (const [y,travel] of [[-60,keyTool],[60,nut]]) {
      const obstacle=own(own(M.cube([1,1,1],true)).translate([x,y,.75]));
      assert(common(travel,obstacle)>.99,key);
    }
    paths++;
  } finally {for(const p of owned.reverse()) p.delete();}
}
for (const [key,design] of metricCases()) {
  const json=serializeDesign(design);
  const copy=parseDesign(json);
  const resolved=resolveDesign(copy);
  const {errors,inventory}=resolved;
  assert.deepEqual(errors,[]);
  const {parts}=generateDesign(wasm,copy);
  checkTravel(key,resolved,parts);
  for (const [i,p] of parts.entries()) {
    await writeFile(dir+'/'+key+'_'+p.part+'.stl',Buffer.from(encodeSTL(p,inventory.parts[i])));
    models++;
  }
  await writeFile(dir+'/'+key+'.json',json);
}
assert.equal(models,129);
console.log({models,paths,checks,intermediateObstacles:2*paths});
