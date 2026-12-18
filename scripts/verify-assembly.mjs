import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import init from 'manifold-3d';
import { blank } from '../src/rail.js';
import { addBlock, changeItem } from '../src/fixings.js';
import { defaultClamp,resolveDesign,slotCheck } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { serializeDesign,parseDesign } from '../src/project.js';
import { exportFile } from '../src/exports.js';

const wasm = await init();
wasm.setup();
const root = new URL('../artifacts/stage4/',import.meta.url);
const records = [];
async function check(name,clamp,rail) {
  const d = {clamp:{...defaultClamp(),...clamp}};
  if (rail) d.rail = {...blank(),...rail};
  const text = serializeDesign(d);
  const loaded = parseDesign(text);
  const {mount,errors} = resolveDesign(loaded);
  assert.deepEqual(errors,[],name);
  const start = performance.now();
  const model = generateDesign(wasm,loaded);
  const ms = performance.now()-start;
  const original = generateDesign(wasm,d);
  const path = new URL('models/'+name+'/',root);
  await mkdir(path,{recursive:true});
  await writeFile(new URL('project.json',path),text);
  const files = [];
  for (const id of [...model.parts.map(p=>p.part),'clamp',...(rail?['assembly']:[])]) {
    const file = exportFile(loaded,model,id);
    const bytes = Buffer.from(file.data);
    assert.deepEqual(bytes,Buffer.from(exportFile(d,original,id).data));
    await writeFile(new URL(file.name,path),bytes);
    files.push({file:file.name,sha256:createHash('sha256').update(bytes).digest('hex')});
  }
  records.push({name,x:mount?.x||0,ms,files});
}
await check('clamp',{});
await check('assembly',{},{});
for (const split of ['-6.7772','-6.7771','0','6.7771','6.7772']) {
  await check('split-'+split,{split});
  await check('mounted-'+split,{split},{value:'5'});
}
await check('minimum',{clampLength:'10',clampWidth:'34.6',clampHeight:'11'},{value:'1'});
await check('maximum',{clampLength:'250',clampWidth:'80',clampHeight:'80'},{value:'64',right:'stop'});
for (const left of ['none','free','stop']) for (const right of ['none','free','stop'])
  await check(left+'-'+right,{split:'2.25'},{left,right,leftLength:'4.75',rightLength:'7.25',rightRise:'6'});
await check('offset',{}, {value:'2',right:'free',rightLength:'10'});
const ties = addBlock({...blank(),base:'expanded',width:'50'},'ties');
await check('ties',{},ties);
await check('custom',{split:'-1.3125'},changeItem(ties,'ties','p1',{x:'-15',angle:90}));

// Separate solid probes for the swept shaft and hypothetical slot floors.
// They are test fixtures and are never exported as product parts.
function probe(width,depth,shape) {
  const {Manifold} = wasm;
  const owned = [],own = s=>{owned.push(s);return s;};
  function cylinder(radius,z) {
    const path = Array.from({length:512},(_,i)=>[radius*Math.cos(i*Math.PI/256),z+radius*Math.sin(i*Math.PI/256)]);
    return own(own(Manifold.extrude([path],6)).translate([0,0,-3]));
  }
  try {
    const blank = own(own(Manifold.cube([12,6,4])).translate([-6,-6,-2]));
    const opening = shape==='flat' ? own(own(Manifold.cube([width,depth+1,6])).translate([-width/2,-depth,-3]))
      : cylinder(width/2,0);
    const coupon = own(blank.subtract(opening));
    const overlap = own(Manifold.intersection(coupon,cylinder(2.25,.75)));
    assert.equal(overlap.status(),'NoError');
    const volume = overlap.volume(), result = slotCheck(width,depth,shape);
    assert.equal(volume<.0001,result.fits);
    return {shape,width,depth,volume,...result};
  } finally { for (const p of owned.reverse()) p.delete(); }
}
const probes = [[5.2324,2.9972,'flat'],[4.572,2,'flat'],[4.572,2.286,'round'],
  [3.5,2,'flat'],[4.572,1,'flat'],[3.5,1.75,'round']].map(args=>probe(...args));
assert.deepEqual(probes.map(p=>p.fits),[true,true,true,false,false,false]);
for (let i=0;i<80;i++) {
  const clamp = {clampLength:(11+(i*3.037)%78).toFixed(4),clampWidth:(34.6+(i*1.345)%45).toFixed(4),
    clampHeight:(11+(i*2.166)%67).toFixed(4),split:(-6.76+(i*.8841)%13.5).toFixed(4)};
  const model = generateDesign(wasm,{clamp,rail:{...blank(),value:String(12+i%49)}});
  assert.deepEqual(model.parts.map(p=>p.stats.euler),[2,0,0]);
}
const summary = {node:process.version,sweep:80,projects:records.length,
  stl:records.flatMap(r=>r.files).filter(f=>f.file.endsWith('.stl')).length,
  zip:records.flatMap(r=>r.files).filter(f=>f.file.endsWith('.zip')).length};
console.log(summary,probes.map(p=>p.volume));
await writeFile(new URL('report.json',root),JSON.stringify({...summary,probes,records},null,2)+'\n');
