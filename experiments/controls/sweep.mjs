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

const basic = {...defaultClamp(),adjustment:null};
const tri = switchLayout(basic,true);
const families = [...kinds,...faceKinds];
let shapes = 0, pairs = 0;
for (const control of ['knob','cam']) for (const body of [basic,tri]) {
  const expect = body===basic?[0,0]:[0,2,0];
  const base = {...body,control};
  const maximum = control==='cam'?'77.2':'80';
  for (const count of [0,2,3,4,5,6]) {
    const min = count?11*count+1:10;
    for (const [clampWidth,clampHeight] of [['34.6','11'],['36','18'],[maximum,'80'],['47.2001','11.0001']])
      for (const clampLength of [String(min),'250']) {
        const clamp = {...base,clampWidth,clampHeight,clampLength};
        if (count) clamp.zones = {...defaultZones(),count,span:count===2 && clampLength==='250'?'120':'10'};
        assert.deepEqual(generate({clamp}).mesh.parts.map(p=>p.stats.euler),expect);
        shapes++;
      }
    if (count!==0 && count!==2) continue;
    const large = {...base,clampLength:'180',clampWidth:'76',clampHeight:'27'};
    if (count) large.zones = {...defaultZones(),span:'86'};
    for (const [i,a] of families.entries()) for (const b of families.slice(i)) {
      const d = {clamp:add(large,a===b?[a]:[a,b])};
      assert.deepEqual(resolveDesign(d).errors,[],[control,count,a,b].join(' '));
      assert.equal(generate(d).mesh.parts.length,expect.length);
      pairs++;
    }
    console.log({control,tripart:body===tri,count,pairs});
  }
}
console.log({shapes,pairs});
const sample = {...tri,control:'cam',clampLength:'60',zones:{...defaultZones(),count:3,span:'14'}};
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
