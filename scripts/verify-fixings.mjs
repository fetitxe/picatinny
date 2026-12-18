import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import init from 'manifold-3d';
import { blank } from '../src/rail.js';
import { addBlock, changeItem, changeGeneral, resolveProject } from '../src/fixings.js';
import { generateRail } from '../src/rail-geometry.js';
import { encodeSTL } from '../src/stl.js';
import { serialize, parseProject } from '../src/project.js';

const dir = new URL('../artifacts/stage3/models/',import.meta.url);
await mkdir(dir,{recursive:true});
const wasm = await init();
wasm.setup();
const wide = {...blank(),base:'expanded',width:'50'};
const records = [];
async function check(name,draft) {
  const json = serialize(draft);
  const restored = parseProject(json);
  const {errors,spec} = resolveProject(restored);
  assert.deepEqual(errors,[],name);
  const mesh = generateRail(wasm,restored);
  const stl = Buffer.from(encodeSTL(mesh));
  assert.deepEqual(stl,Buffer.from(encodeSTL(generateRail(wasm,draft))));
  assert.equal(mesh.stats.euler,2-2*spec.cuts.length);
  await writeFile(new URL(name+'.json',dir),json);
  await writeFile(new URL(name+'.stl',dir),stl);
  records.push({name,cuts:spec.cuts.length,triangles:mesh.stats.triangles,
    sha256:createHash('sha256').update(stl).digest('hex')});
}
const mixed = addBlock(addBlock(wide,'amps'),'ties');
await check('mixed',mixed);
await check('three-groups',addBlock(mixed,'holes'));
for (const metric of ['M3','M4','M5']) for (const angle of [0,90]) {
  const base = {...wide,left:'free',right:'stop',thickness:'4.75'};
  const single = changeGeneral(addBlock(base,'amps'),'amps',{metric,angle});
  await check('amps-'+metric+'-'+angle,single);
  await check('mixed-'+metric+'-'+angle,changeGeneral(addBlock(single,'ties'),'ties',{angle}));
}
for (const sign of ['positive','negative']) {
  const one = {...wide,independent:true,negative:'0',positive:'0',[sign]:'25'};
  await check('one-'+sign,addBlock(addBlock(one,'holes'),'ties'));
}
const manual = changeItem(changeItem(mixed,'amps','p1',{x:'-22'}),'ties','p2',{angle:90,y:'-22.3'});
await check('custom-fixings',manual);
await check('thin',addBlock({...wide,thickness:'0.01'},'amps'));
await check('large',addBlock({...wide,driver:'length',value:'650.4939',width:'215.6718',thickness:'50'},'ties'));
let many = {...wide,value:'64',width:'100'};
for (const kind of ['amps','holes','ties']) {
  many = addBlock(many,kind);
  if (kind!=='amps') many = changeGeneral(many,kind,{count:8});
}
await check('twenty',many);
await writeFile(new URL('results.json',dir),JSON.stringify(records,null,2)+'\n');
console.log({files:records.length,cuts:records.reduce((n,r)=>n+r.cuts,0)});
