// Synthetic samples independent of the product catalogue.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import init from 'manifold-3d';
import { cuttersFor, loss } from '../../src/cuts.js';
import { inspectMesh } from '../../src/mesh.js';
import { encodeSTL } from '../../src/stl.js';

const wasm = await init();
wasm.setup();
const {Manifold} = wasm;
const folder = 'artifacts/p1-6/controls';
await mkdir(folder,{recursive:true});
for (const onClamp of [false,true]) {
  const name = onClamp?'upper':'lower';
  const openings = [{x:0,y:0,dx:1,dy:1.5,depth:2},
    {x:6,y:0,radius:1,depth:3},{x:0,y:6,radius:1.25,depth:4,travel:2,angle:45}];
  const spec = {onClamp,base:{thickness:8},corners:[],
    cuts:[{x:3,y:-5,face:true,blind:true,openings}]};
  const owned = [], keep = solid=>{owned.push(solid);return solid;};
  try {
    const blank = keep(keep(Manifold.cube([40,40,8])).translate([10,-20,-6]));
    const tools = cuttersFor(Manifold,keep,spec,2,30);
    const result = keep(Manifold.difference([blank,...tools]));
    assert.equal(result.status(),'NoError');
    const raw = result.getMesh();
    assert.equal(raw.numProp,3);
    const mesh = {part:'plate',positions:raw.vertProperties,indices:raw.triVerts};
    const stats = inspectMesh(mesh);
    assert.equal(stats.euler,2);
    assert(Math.abs(stats.volume+loss(spec)-12800)<.001);
    const bytes = encodeSTL(mesh);
    await writeFile(folder+'/'+name+'.stl',new Uint8Array(bytes));
    console.log(name,stats.triangles,stats.volume);
  } finally { for (const solid of owned.reverse()) solid.delete(); }
}
