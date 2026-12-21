import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { exportFile } from '../../src/exports.js';
import init from 'manifold-3d';
import {generateDesign} from '../../src/assembly-geometry.js';
import {resolveDesign,defaultClamp} from '../../src/assembly.js';
import {newDesign,serializeDesign,parseDesign} from '../../src/project.js';
import {addBlock,changeGeneral} from '../../src/fixings.js';
import {withStop} from '../../src/auxiliary.js';
import {kinds} from '../../src/fixing-catalog.js';
import {faceKinds} from '../../src/face-catalog.js';
const w=await init();w.setup();
const rail={...newDesign().rail,thickness:'17',base:'expanded',width:'64',value:'12'};
const clamp={...defaultClamp(),adjustment:null,clampHeight:'27',clampWidth:'64',clampLength:'78'};
const add=(d,ks)=>ks.reduce((r,k)=>addBlock(r,k),d);

function generate(design) {
  const copy = parseDesign(serializeDesign(design));
  assert.deepEqual(resolveDesign(copy).errors,[]);
  const mesh = generateDesign(w,copy);
  const bytes = new Uint8Array(exportFile(copy,mesh).data);
  assert(bytes.length>84);
  return {bytes,mesh};
}

for (const part of ['rail','clamp']) {
  const body = part==='rail' ? {...rail,value:'24',width:'104'} :
    {...clamp,clampLength:'200',clampWidth:'80'};
  let pairs = 0, counts = 0;
  const trial = (draft,keys)=>{
    try {
      const {mesh} = generate({[part]:draft});
      assert.equal(mesh.parts.length,part==='rail'?1:2);
    } catch (error) {
      console.error(part,keys);
      throw error;
    }
  };
  for (const k of faceKinds) {
    for (const other of [...kinds,...faceKinds]) {
      if (faceKinds.indexOf(other)>=faceKinds.indexOf(k)) continue;
      for (const order of [[k,other],[other,k]]) {
        trial(add(body,order),order);
        pairs++;
      }
    }
    for (let count=1;count<=8;count++) {
      trial(changeGeneral(addBlock(body,k),k,{count}),[k,count]);
      counts++;
    }
  }
  assert.equal(pairs,60);
  assert.equal(counts,24);
  console.log({part,pairs,counts});
}

const all = withStop(withStop({rail:add(rail,faceKinds),clamp:add(clamp,faceKinds)},'left',true),'right',true);
const digest = bytes=>createHash('sha256').update(bytes).digest('hex');
const {bytes,mesh} = generate(all);
assert.equal(mesh.parts.length,5);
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
