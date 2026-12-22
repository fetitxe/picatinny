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

import {defaultZones} from '../../src/zones.js';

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

const basic = {...defaultClamp(),adjustment:null,zones:defaultZones()};
const tri = switchLayout(basic,true);
let shapes = 0, pairs = 0;
const families = [...kinds,...faceKinds];
for (const base of [basic,tri]) {
  const expect = base===basic?[0,0]:[0,2,0];
  for (const count of [2,3,4,5,6])
    for (const [clampWidth,clampHeight] of [['34.6','11'],['36','18'],['80','80'],['34.6001','79.9999']])
      for (const [clampLength,span] of [[11*count+1,'10'],[250,count===2?'120':String(Math.floor(249/count)-1)],
          [249.9999,'10.0001'],[13*count+1.0003,'12']]) {
        const clamp = {...base,clampLength:String(clampLength),clampWidth,clampHeight,zones:{...base.zones,count,span}};
        const {mesh} = generate({clamp});
        assert.deepEqual(mesh.parts.map(p=>p.stats.euler),expect);
        shapes++;
      }
  const large = {...base,clampLength:'180',clampWidth:'80',clampHeight:'27',zones:{...base.zones,span:'86'}};
  for (const [i,a] of families.entries()) for (const b of families.slice(i)) {
    const d = {clamp:add(large,a===b?[a]:[a,b])};
    assert.deepEqual(resolveDesign(d).errors,[],a+' '+b);
    assert.equal(generate(d).mesh.parts.length,expect.length);
    pairs++;
  }
  console.log({shapes,pairs});
}
const sample = {...tri,clampLength:'60',zones:{...tri.zones,count:3,span:'14'}};
const all = withStop(withStop({rail:saddle({x:'-22'},{value:'12'}),clamp:sample},'left',true),'right',true);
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
