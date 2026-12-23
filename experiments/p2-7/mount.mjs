// Civil optical fixture. Gauges test the published pattern, not a replica.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import init from 'manifold-3d';
import {addBlock} from '../../src/fixings.js';
import {createBlock} from '../../src/fixing-catalog.js';
import {defaultClamp,resolveDesign} from '../../src/assembly.js';
import {newDesign,serializeDesign,parseDesign} from '../../src/project.js';
import {generateDesign} from '../../src/assembly-geometry.js';
import {references} from '../../scripts/step-cases.mjs';
import {buildSTEP} from '../../src/step-kernel.js';
import {encodeSTL} from '../../src/stl.js';

const dir='artifacts/p2-7/mount';
await mkdir(dir,{recursive:true});
const w=await init();w.setup();
const oc=await createRequire(import.meta.url)('replicad-opencascadejs')({print(){},printErr(){}});
const {Manifold:M,Mesh}=w;
const draft=(angle=90,width='56')=>({
  rail:{...newDesign().rail,value:'9'},
  clamp:addBlock({...defaultClamp(),adjustment:null,finish:'auto',clampWidth:width,clampLength:'60'},
    {...createBlock('amps'),kind:'inserts',angle})
});
for(const d of [draft(0),draft(90,'36')])
  assert(resolveDesign(d).errors.some(e=>e.code==='noSpace'));
const design=draft(),json=serializeDesign(design);
const example='docs/ejemplo-p2-7.json';
if(process.argv.includes('--example'))await writeFile(example,json);
assert.deepEqual(parseDesign(await readFile(example,'utf8')),parseDesign(json));
const resolved=resolveDesign(design);
assert.deepEqual(resolved.errors,[]);
assert.equal(resolved.mount.x,0);
const mesh=generateDesign(w,design);
const refs=references(design,mesh);
const bodies=[];
for(const [i,p] of mesh.parts.entries()){
  const entry=resolved.inventory.parts[i],file=entry.id;
  await writeFile(dir+'/'+file+'.stl',Buffer.from(encodeSTL(p,entry)));
  await writeFile(dir+'/'+file+'.step',buildSTEP(oc,resolved,entry));
  bodies.push(new M(new Mesh({numProp:3,vertProperties:p.positions,triVerts:p.indices})));
}
await writeFile(dir+'/parts.json',JSON.stringify(refs));
const centers=design.clamp.blocks[0].items.map(p=>[+p.x,+p.y]);
assert.equal(centers.length,4);
const roof=12.6;
const overlap=(a,b)=>Math.abs(M.intersection(a,b).volume());
const clear=(a,b)=>assert(overlap(a,b)<.0001);
const disk=(x,y,z,r,h)=>M.cylinder(h,r,r,128).translate([x,y,z]);
const offset=Math.hypot((1.19-1.181)*12.7,(1.50-1.496)*12.7);
for(const [dx,dy] of [[14.9987,18.9992],[1.19*12.7,1.50*12.7]]){
  // Synthetic 4 mm stock and 5.08 mm holes. No assumed commercial thickness.
  const plate=M.difference([M.cube([43.18,50.8,4]).translate([-21.59,-25.4,roof]),
    ...centers.map(([x,y])=>disk(Math.sign(x)*dx,Math.sign(y)*dy,roof-1,2.54,6))]);
  const keepOut=disk(0,0,roof+4,12.7,55);
  for(const body of bodies.slice(1)){
    clear(plate,body);
    assert(overlap(plate.translate([0,0,-.05]),body)>40);
  }
  for(const [x,y] of centers){
    assert(Math.abs(x)===14.9987 && Math.abs(y)===18.9992);
    const shank=disk(x,y,roof-3,2,7);
    const access=disk(x,y,roof+4,4,50);
    clear(shank,plate);
    clear(access,keepOut);
    for(const body of bodies) {
      clear(body,shank);
      clear(body,access);
      clear(body,disk(x,y,roof-4,2.8,50));
    }
    const owner=bodies[y<0?1:2];
    assert(overlap(owner,shank.translate([0,0,-2.1]))>.5);
    assert(overlap(plate,shank.translate([Math.sign(x)*.9,0,0]))>.1);
  }
}
console.log({centers,offset,radialMargin:2.54-2-offset,access:Math.hypot(...centers[0])-12.7-4});
