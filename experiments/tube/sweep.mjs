import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import init from 'manifold-3d';
import {generateDesign} from '../../src/assembly-geometry.js';
import {resolveDesign,defaultClamp} from '../../src/assembly.js';
import {newDesign,serializeDesign,parseDesign} from '../../src/project.js';
import {addBlock} from '../../src/fixings.js';
import {kinds} from '../../src/fixing-catalog.js';
import {faceKinds} from '../../src/face-catalog.js';
import {tubeDefaults} from '../../src/tube.js';
import {withStop} from '../../src/auxiliary.js';
import {exportFile} from '../../src/exports.js';

const w = await init();
w.setup();
const add = (d,ks)=>ks.reduce(addBlock,d);
const saddle = (opts={},r={})=>({...newDesign().rail,base:'expanded',width:'64',tube:{...tubeDefaults(),band:true,...opts},...r});

function generate(design) {
  const d = parseDesign(serializeDesign(design));
  assert.deepEqual(resolveDesign(d).errors,[]);
  const mesh = generateDesign(w,d);
  const bytes = new Uint8Array(exportFile(d,mesh).data);
  return {bytes,mesh};
}

let seats = 0, pairs = 0;
for (const diameter of ['15','15.6719','20','25','29.5','35.4','40'])
  for (const chord of ['8','12',diameter==='15'?'14.9999':'15.6718'])
    for (const thickness of ['0.01','3','50'])
      for (const band of [false,true]) {
        const rail = saddle({diameter,chord,band},{base:band?'expanded':'minimal',thickness});
        const {mesh} = generate({rail});
        assert.equal(mesh.parts.length,band?2:1);
        seats++;
      }
console.log({seats});
for (const band of [false,true]) for (const kind of [...kinds,...faceKinds]) {
  const rail = saddle({band,diameter:'20'},{value:'12',width:'104',thickness:'17'});
  const {mesh} = generate({rail:addBlock(rail,kind)});
  assert.equal(mesh.parts.length,band?2:1);
  pairs++;
}
console.log({pairs});
for (const order of [faceKinds,faceKinds.toReversed()]) {
  const rail = add(saddle({},{width:'104',value:'12',thickness:'17'}),order);
  generate({rail});
}
const all = withStop(withStop({rail:saddle({x:'-22'},{value:'12'}),
  clamp:{...defaultClamp(),adjustment:null}},'left',true),'right',true);
const digest = bytes=>createHash('sha256').update(bytes).digest('hex');
const {bytes,mesh} = generate(all);
assert.equal(mesh.parts.length,6);
const sha256 = digest(bytes);
for (let i=0;i<5;i++) assert.equal(digest(generate(all).bytes),sha256);
const heap = ()=>{global.gc?.();return process.memoryUsage().heapUsed;};
const before = heap();
const times = Array.from({length:25},()=>{
  const start = performance.now();
  const result = generate(all);
  const elapsed = performance.now()-start;
  assert.equal(digest(result.bytes),sha256);
  return elapsed;
}).sort((a,b)=>a-b);
console.log({sha256,triangles:mesh.stats.triangles,bytes:bytes.length,median:times[12],max:times.at(-1),
  heapChange:global.gc ? heap()-before : null});
