import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';
import init from 'manifold-3d';
import { blank, resolveRail } from '../src/rail.js';
import { serialize, parseProject } from '../src/project.js';
import { generateRail, control } from '../src/rail-geometry.js';
import { encodeSTL } from '../src/stl.js';

const dir = new URL('../artifacts/stage2/models/',import.meta.url);
await mkdir(dir,{recursive:true});
const wasm = await init();
wasm.setup();
const files = [];
async function check(name,choices) {
  const rail = {...blank(),...choices};
  const json = serialize(rail);
  const restored = parseProject(json);
  const {spec} = resolveRail(restored);
  const start = performance.now();
  const mesh = generateRail(wasm,restored);
  const stl = Buffer.from(encodeSTL(mesh));
  const ms = performance.now()-start;
  assert.deepEqual(stl,Buffer.from(encodeSTL(generateRail(wasm,rail))));
  await writeFile(new URL(name+'.json',dir),json);
  await writeFile(new URL(name+'.stl',dir),stl);
  files.push({name,sha256:createHash('sha256').update(stl).digest('hex'),
    triangles:mesh.stats.triangles,ms,volume:mesh.stats.volume,target:control(spec).volume});
}
await check('picatinny_rail_mm',{});
const modes = ['none','free','stop'];
for (const left of modes) for (const right of modes) {
  const common = { driver:'length',value:'57.1357',left,right,leftLength:'3.25',
    rightLength:'7',leftRise:'1.2',rightRise:'3.5' };
  const id = left+'-'+right;
  await check(id+'-minimal',common);
  await check(id+'-symmetric',{...common,base:'expanded',width:'33.0135',thickness:'7'});
  await check(id+'-asymmetric',{...common,base:'expanded',width:'32',thickness:'4.5',
    leftRise:'2',independent:true,negative:'0',positive:'12'});
}
for (const count of [1,2,3,6,32,64]) {
  for (const delta of [-1,0,1]) {
    if (count===1 && delta===-1) continue;
    await check('threshold-'+count+'-'+(delta+1),{driver:'length',value:String((count*100076+delta)/1e4)});
  }
}
await check('small',{value:'1',base:'expanded',width:'15.6918',thickness:'0.01',left:'stop',
  leftLength:'0.01',leftRise:'0.01',right:'free',rightLength:'0.01'});
await check('large',{driver:'length',value:'650.4939',left:'stop',right:'stop',leftLength:'100',
  rightLength:'100',leftRise:'50',rightRise:'50',base:'expanded',width:'215.6718',thickness:'50'});
await check('one-sided',{base:'expanded',independent:true,negative:'100',positive:'0',right:'stop'});
for (let count=1;count<=64;count++) {
  const rail = {...blank(),value:String(count),left:'stop',right:'free',leftLength:'4.1717',
    rightLength:'2.66',base:'expanded',independent:true,negative:'0'};
  const mesh = generateRail(wasm,rail);
  assert.equal(resolveRail(rail).spec.centers.length,count);
  assert.equal(mesh.stats.euler,2);
}
const seed = 8121;
let state = seed;
function randomBelow(n) {
  state = (Math.imul(state,1664525)+1013904223)>>>0;
  return Math.floor(state*(n/4294967296));
}
const sample = max=>String((randomBelow(max*10000-100)+100)/10000);
for (let i=0;i<400;i++) {
  const rail = { ...blank(),left:modes[randomBelow(3)],right:modes[randomBelow(3)],
    leftLength:sample(100),rightLength:sample(100),leftRise:sample(50),rightRise:sample(50),
    thickness:sample(50),driver:'length',value:String((100076+randomBelow(6404864))/10000),
    base:randomBelow(2)?'minimal':'expanded',width:String((156918+randomBelow(1999800))/10000),
    independent:!!randomBelow(2),negative:sample(100),positive:sample(100) };
  assert.equal(generateRail(wasm,rail).stats.euler,2);
}
const summary = {node:process.version,count:files.length,sweep:64,seed,samples:400,
  maxRelativeVolumeError:Math.max(...files.map(f=>Math.abs(f.volume/f.target-1)))};
await writeFile(new URL('../report.json',dir),JSON.stringify({...summary,files},null,2)+'\n');
console.log(summary);
