import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import init from 'manifold-3d';
import { dualCases } from './dual-cases.mjs';
import { resolveDesign } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { serializeDesign,parseDesign } from '../src/project.js';
import { encodeSTL } from '../src/stl.js';

const dir='artifacts/p2-5b/models';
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
    const m3=clamp.closure.metric==='M3';
    const [seat,r,headR,af,keyAF,drift,thick]=m3?[13.2,1.5,2.75,5.5,2.5,1.6,2.4]:[12.7,2,3.5,7,3,2.1,3.2];
    const bodies=parts.map(p=>[p.part,own(new M(new Mesh({numProp:3,vertProperties:p.positions,triVerts:p.indices})))]);
    const low=clamp.zones.locator.x,high=clamp.raised.x;
    assert.notEqual(low,high);
    let previous=[];
    for (const [at,z] of [[low,.75],[high,6.5]]) {
      const x=(mount?.x??0)+at;
      const path=(a,b,r,n=128,angle=0)=>own(own(own(own(M.cylinder(b-a,r,r,n))
        .rotate([0,0,angle])).rotate([90,0,0])).translate([x,b,z]));
      const head=path(-90,-seat,headR), shaft=path(-90,30-seat,r);
      const nut=path(seat,90,af/Math.sqrt(3),6), keyTool=path(-90,-seat,keyAF/Math.sqrt(3));
      const punch=path(-90,90,drift), wrong=path(seat,seat+thick,af/Math.sqrt(3),6,30);
      const tools=[head,shaft,keyTool,nut,punch];
      for (const tool of tools) for (const other of previous) clear(tool,other);
      previous=tools;
      for(const [id,target] of bodies) {
        for(const tool of tools) clear(target,tool);
        if(['clamp_a','clamp_left'].includes(id)) assert(common(target,own(head.translate([0,.1,0])))>.1,key);
        if(['clamp_b','clamp_right'].includes(id)) {
          assert(common(target,own(nut.translate([0,-.1,0])))>.1,key);
          assert(common(target,wrong)>.1,key);
        }
      }
      for (const [y,travel] of [[-60,keyTool],[60,nut]]) {
        const obstacle=own(own(M.cube([1,1,1],true)).translate([x,y,z]));
        assert(common(travel,obstacle)>.99,key);
      }
      paths++;
    }
  } finally {for(const p of owned.reverse()) p.delete();}
}
for (const [key,design] of dualCases()) {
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
assert.equal(models,208);
console.log({models,paths,checks,intermediateObstacles:2*paths});
