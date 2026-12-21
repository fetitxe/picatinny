import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import init from 'manifold-3d';
import {generateDesign} from '../../src/assembly-geometry.js';
import {resolveDesign,defaultClamp} from '../../src/assembly.js';
import {newDesign,serializeDesign,parseDesign} from '../../src/project.js';
import {addBlock,switchLayout} from '../../src/fixings.js';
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

const tri = switchLayout({...defaultClamp(),adjustment:null},true);
let shapes = 0, pairs = 0;
for (const clampWidth of ['34.6','34.6001','36','64','79.9999','80'])
  for (const clampHeight of ['11','11.0001','18','79.9999','80'])
    for (const clampLength of ['10','10.0001','24','249.9999','250']) {
      const clamp = {...tri,clampLength,clampWidth,clampHeight};
      const {mesh} = generate({clamp});
      assert.deepEqual(mesh.parts.map(p=>p.stats.euler),[0,2,0]);
      shapes++;
    }
console.log({shapes});
const large = {...tri,clampLength:'180',clampWidth:'80',clampHeight:'27'};
const families = [...kinds,...faceKinds];
for (const [i,a] of families.entries()) for (const b of families.slice(i)) {
  const d = {clamp:add(large,a===b?[a]:[a,b])};
  assert.deepEqual(resolveDesign(d).errors,[],a+' '+b);
  assert.equal(generate(d).mesh.parts.length,3);
  pairs++;
}
console.log({pairs});
const all = withStop(withStop({rail:saddle({x:'-22'},{value:'12'}),clamp:tri},'left',true),'right',true);
const digest = bytes=>createHash('sha256').update(bytes).digest('hex');
const {bytes,mesh} = generate(all);
assert.equal(mesh.parts.length,7);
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
