import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { newDesign,serializeDesign } from '../src/project.js';
import { resolveDesign } from '../src/assembly.js';
import { addBlock } from '../src/fixings.js';
import { exportSTEP } from '../src/step-export.js';
import { stepPlan,checkStepFile } from '../src/step-file.js';
import { stepTarget } from '../src/step-shapes.js';
import { zipSize } from '../src/zip.js';
import { assembly } from '../scripts/step-cases.mjs';
import { stepLabels } from '../src/step-strings.js';

const require = createRequire(import.meta.url);
const init = require('replicad-opencascadejs');
const oc = await init({print(){},printErr(){}});
const inventory = resolveDesign(assembly).inventory;
const job = {design:assembly,scope:'assembly',format:'step'};
const plan = stepPlan(inventory,'assembly','step');

test('P1-L control of group names, member order, capacity, language and standalone scope',()=>{
  assert.equal(plan.parts.length,7);
  assert.equal(stepPlan(inventory,'rail','step').parts.length,2);
  assert.equal(stepPlan(inventory,'part:rail','step').name,'picatinny_rail_mm.step');
  assert.equal(stepPlan(inventory,'clamp','step').name,'picatinny_clamp_step_mm.zip');
  assert.equal(stepPlan(inventory,'aux','step').parts.length,2);
  assert.deepEqual(Object.keys(stepLabels.es).sort(),Object.keys(stepLabels.en).sort());
  assert.throws(()=>stepPlan(inventory,'../aux','step'),/archive/);
  const files = plan.parts.map(p=>({name:p.filename,size:10}));
  assert.throws(()=>zipSize([...files,files[0]],plan.parts),/archive/);
  assert.throws(()=>zipSize(files.map(f=>({...f,size:5*1024**2})),plan.parts),/capacity/);
  assert.throws(()=>zipSize(files),/archive/);
  const data = readFileSync(require.resolve('replicad-opencascadejs/wasm'));
  assert(gzipSync(data,{level:9}).length<8*1024**2);
});

test('P1-L reject invalid revision, format, unsupported part and over-budget engine',()=>{
  assert.throws(()=>exportSTEP(oc,{...job,format:'iges'}),/unsupported/);
  const design = {rail:{...newDesign().rail,value:'0'}};
  assert.throws(()=>exportSTEP(oc,{...job,design}),/dimensions/);
  assert.throws(()=>stepTarget({},{id:'adapter',origin:[0,0,0]}),/unsupported/);
  const over = {wasmMemory:{buffer:{byteLength:128*1024**2+1}}};
  assert.throws(()=>exportSTEP(over,job),/capacity/);
});

test('P1-L reject an interrupted group after the first solid, release the VFS',()=>{
  let completed = 0;
  assert.throws(()=>exportSTEP(oc,job,i=>{
    completed = i;
    if (i===1) throw new RangeError('capacity');
  }),/capacity/);
  assert.equal(completed,1);
  assert(!oc.FS.readdir('/').includes('part.step'));
});

test('P1-L separate analytic solids, ordered progress, result validation, unchanged JSON',()=>{
  const before = serializeDesign(assembly);
  const calls = [];
  const file = exportSTEP(oc,job,(done,total)=>calls.push([done,total]));
  assert.deepEqual(calls,plan.parts.map((_,i)=>[i,7]));
  checkStepFile(plan,file);
  assert.throws(()=>checkStepFile(plan,{...file,ids:file.ids.toReversed()}),/archive/);
  assert.throws(()=>checkStepFile(plan,{...file,data:new ArrayBuffer(0)}),/capacity/);
  const text = Buffer.from(file.data).toString('ascii');
  for (const p of plan.parts) assert.equal(text.split(p.filename).length,3);
  assert.equal(text.split('MANIFOLD_SOLID_BREP(').length,8);
  assert.equal(text.split('CLOSED_SHELL(').length,8);
  assert.equal(serializeDesign(assembly),before);
  assert(!oc.FS.readdir('/').includes('part.step'));
});

test('P1-L cylinder, cone, radial slots and repeated export without mesh entities',()=>{
  const base = {...newDesign().rail,base:'expanded',width:'84',thickness:'20'};
  for (const kind of ['countersink','pinlock','slots','nuts','inserts']) {
    const design = {rail:addBlock(base,kind)};
    const file = exportSTEP(oc,{...job,design,scope:'rail'});
    const text = Buffer.from(file.data).toString('ascii');
    assert.match(text,/SI_UNIT\(\.MILLI\.,\.METRE\.\)/);
    assert.match(text,/CYLINDRICAL_SURFACE/);
    if (kind==='countersink') assert.match(text,/CONICAL_SURFACE/);
    assert.doesNotMatch(text,/TRIANGULATED_FACE_SET|FACETED_BREP/);
    assert.equal(file.type,'model/step');
    assert.equal(file.name,'picatinny_rail_mm.step');
  }
});
