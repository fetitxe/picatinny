import { legacySTL } from '../scripts/legacy-stl.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import init from 'manifold-3d';
import { sampleInventory } from './inventory-fixture.js';
import { standardParts, createInventory, checkModel, limits, stlSize, meshBudget } from '../src/inventory.js';
import { exportFile, exportInventory } from '../src/exports.js';
import { encodeSTL } from '../src/stl.js';
import { writeZIP,zipSize } from '../src/zip.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { resolveDesign,defaultClamp } from '../src/assembly.js';
import { parseDesign,serializeDesign,readDesign,canSaveDesign,byteLimit,newDesign } from '../src/project.js';
import { changeItem } from '../src/fixings.js';
import { kinds,createBlock,isBand } from '../src/fixing-catalog.js';
import { createRunner } from '../src/runner.js';
import { labels } from '../src/rail-strings.js';

const wasm = await init();
wasm.setup();
const text = name=>readFileSync('public/example-'+name+'.json','utf8');
const sha = data=>createHash('sha256').update(legacySTL(data)).digest('hex');
const baseline = [
  ['rail',1,'726241ea00ba33f123969bc34a1d7d0b4d681f1f815459c066a87c7111b36f1a'],
  ['fixings',2,'725a205d80c070fd9675de397be02a1718d106c67bcd0bf9ab3329125c4a5cb2'],
  ['assembly',3,'76ae3b06c1339550c0fcdb1e130abafeba1b63d61695b5a71b1a4891eb2106e4'],
  ['project',4,'c1fa9829a0fe87c09979670db7e00dd4bc687f001bf61fcb84ac9b1be4635665'],
];
for (const [name,version,hash] of baseline) test('P1-A P0 reference v'+version+' preserves JSON and exact export',()=>{
  const edited = parseDesign(text(name)), saved = serializeDesign(edited);
  assert.deepEqual(JSON.parse(saved),JSON.parse(text(name)));
  assert.equal(serializeDesign(parseDesign(saved)),saved);
  const plan = resolveDesign(edited).inventory;
  const model = generateDesign(wasm,edited);
  const file = exportInventory(plan,model);
  assert.equal(sha(file.data),hash);
  assert.deepEqual(exportFile(edited,model,plan.scope),file);
  for (const entry of plan.parts) {
    for (const dict of Object.values(labels)) assert(dict[entry.label]);
    assert.deepEqual(entry.origin,[entry.owner==='clamp'?-5.0038:0,0,0]);
  }
});

test('P1-A single clamp has two independent nominal bodies and one owner',()=>{
  const design = {clamp:defaultClamp()}, plan = resolveDesign(design).inventory;
  assert.equal(plan.scope,'clamp');
  assert.deepEqual(plan.parts.map(p=>[p.id,p.side,p.origin[0]]),[['clamp_a',-1,0],['clamp_b',1,0]]);
  assert.equal(exportInventory(plan,generateDesign(wasm,design)).name,'picatinny_clamp_mm.zip');
});

function checkZIP(plan,model,scope,expected) {
  const {name,data} = exportInventory(plan,model,scope);
  assert.equal(name,'picatinny_'+scope+'_mm.zip');
  const bytes = Buffer.from(data);
  assert.equal(bytes.readUInt16LE(-12+bytes.length),expected.length);
  let i = 0;
  for (const id of expected) {
    const single = exportInventory(plan,model,'part:'+id);
    assert.equal(bytes.readUInt32LE(i),0x04034b50);
    const length = bytes.readUInt16LE(i+26), size = bytes.readUInt32LE(i+18);
    assert.equal(bytes.toString('ascii',i+30,i+30+length),single.name);
    const stl = bytes.subarray(i+30+length,i+30+length+size);
    assert.equal(crc32(stl),bytes.readUInt32LE(i+14));
    assert.deepEqual(stl,Buffer.from(single.data));
    assert(!stl.includes('test plate'));
    assert.equal(stl.readFloatLE(96),plan.parts.find(p=>p.id===id).origin[0]);
    i+=30+length+size;
  }
  assert.equal(i,bytes.readUInt32LE(bytes.length-6));
}

for (const n of [3,4,5]) test('P1-A scope depends on owner, '+n+' synthetic bodies',()=>{
  const {plan,model} = sampleInventory(n);
  const clamp = ['clamp_a','sample_center','clamp_b'];
  assert.equal(plan.scope,n===3?'clamp':'assembly');
  checkZIP(plan,model,'clamp',clamp);
  if (n===3) assert.throws(()=>exportInventory(plan,model,'assembly'),/archive/);
  else checkZIP(plan,model,'assembly',['rail',...clamp,...(n===5?['sample_extra']:[])]);
  if (n===5) assert.equal(exportInventory(plan,model,'aux').name,'picatinny_sample_extra_mm.stl');
});

test('P1-A no output for partial, out-of-order, duplicate, foreign or extra meshes',()=>{
  const {plan,model:{parts}} = sampleInventory(5);
  for (const list of [parts.slice(0,4),[...parts,parts[0]],parts.toReversed(),parts.with(3,parts[1]),
    parts.with(4,{...parts[4],part:'bolt'}),parts.with(1,null)]) {
    assert.throws(()=>exportInventory(plan,{parts:list},'rail'),/archive/);
  }
  for (const id of ['','../x','x/y','clamp','assembly','plate','x\n','a.b','a'.repeat(41)]) {
    assert.throws(()=>createInventory([{...standardParts[0],id}]),/archive/);
  }
  assert.throws(()=>createInventory([standardParts[1],standardParts[1]]),/archive/);
  for (const part of [undefined,'unknown','../bad','constructor','sample_extra'])
    assert.throws(()=>encodeSTL({...parts[0],part}),/archive/);
});

test('P1-A even a multi-part Rail group leaves individual STL selection unambiguous',()=>{
  const {model:{parts:[body,other]}} = sampleInventory(4);
  const plan = createInventory([standardParts[0],{...standardParts[0],id:'sample_mount',origin:[3,0,0]}]);
  const model = {parts:[body,{...other,part:'sample_mount'}]};
  checkZIP(plan,model,'rail',['rail','sample_mount']);
  assert.equal(exportInventory(plan,model,'part:rail').name,'picatinny_rail_mm.stl');
});

test('P1-A cardinality, indexed buffers, STL and complete ZIP checked before writers run',()=>{
  const entries = Array.from({length:limits.parts+1},(_,i)=>({...standardParts[0],id:'sample_'+i}));
  assert.equal(createInventory(entries.slice(1)).parts.length,limits.parts);
  assert.throws(()=>createInventory(entries),/archive/);
  const charge = meshBudget();
  charge(Math.floor(limits.mesh/12)-1,1);
  assert.throws(()=>charge(1,1),/capacity/);
  const max = Math.floor((limits.stl-84)/50);
  assert(stlSize(max)<=limits.stl);
  assert.throws(()=>stlSize(max+1),/capacity/);
  const files = standardParts.slice(1).map(({filename:name})=>({name,size:limits.stl,write:()=>assert.fail()}));
  const overhead = files.reduce((total,f)=>total+76+2*f.name.length,22);
  files[1].size-=overhead;
  assert.equal(zipSize(files),limits.archive);
  files[1].size++;
  assert.throws(()=>writeZIP(files,standardParts),/capacity/);
  files[1].size=1;
  files[0].size++;
  assert.throws(()=>writeZIP(files,standardParts),/capacity/);
  for (const name of ['picatinny_bolt_mm.stl','../escape.stl','picatinny_clamp_a_mm.stl'])
    assert.throws(()=>writeZIP([{...files[0],size:1},{...files[1],name}],standardParts),/archive/);
});

test('P1-A refuse the aggregate even when each mesh would fit alone',()=>{
  const {plan,model} = sampleInventory(3);
  const max = Math.floor((limits.stl-84)/50);
  const indices = new Uint32Array(3*max);
  for (const part of model.parts.slice(0,2)) part.indices = indices;
  assert.throws(()=>checkModel(plan,model),/capacity/);
  assert.throws(()=>exportInventory(plan,model,'part:clamp_b'),/capacity/);
});

test('P1-A a late error yields no partial ZIP, a fresh attempt succeeds',()=>{
  const {plan,model} = sampleInventory(5);
  const last = model.parts.at(-1), x = last.positions[0];
  last.positions[0] = NaN;
  assert.throws(()=>exportInventory(plan,model),/mesh/);
  last.positions[0] = x;
  checkZIP(plan,model,'assembly',plan.parts.map(p=>p.id));
});

test('P1-A reject a stale revision and block malformed worker replies before display',()=>{
  const {model,plan} = sampleInventory(5);
  const workers = [], states = [];
  const runner = createRunner(()=>{
    const w={postMessage(){},terminate(){}};
    workers.push(w);
    return w;
  },result=>states.push(result));
  const run = ()=>runner.run({},m=>checkModel(plan,m));
  run(); run();
  workers[0].onmessage({data:{id:1,model}});
  assert.equal(runner.current(),null);
  workers[1].onmessage({data:{id:2,model:{parts:model.parts.slice(0,4)}}});
  assert.equal(states.at(-1).code,'archive');
  assert.equal(runner.current(),null);
  run();
  workers[1].onmessage({data:{id:2,model}});
  assert.equal(runner.current(),null);
  workers[1].onmessage({data:{id:3,model}});
  assert.equal(runner.current().id,3);
  runner.invalidate();
  assert.equal(runner.current(),null);
  runner.dispose();
});

test('P1-A two conflicts and simulated future revision never lose project decisions',async()=>{
  const design = parseDesign(text('project'));
  design.rail = changeItem(design.rail,'slots','p1',{y:'0'});
  design.clamp = changeItem(design.clamp,'nuts','p1',{x:'0'});
  const draft = serializeDesign(design);
  const active = parseDesign(draft);
  assert.deepEqual(resolveDesign(active).errors.map(e=>e.code),['profileConflict','closureReserve']);
  assert.throws(()=>generateDesign(wasm,active),/dimensions/);
  const future = {...JSON.parse(draft),schema:23,auxiliaries:[{kind:'sample'}]};
  assert.throws(()=>parseDesign(JSON.stringify(future)),/version/);
  assert.throws(()=>parseDesign(JSON.stringify({...future,schema:22})),/invalidFile/);
  for (const extra of [{auxiliaries:[]},{schema:5},{parts:[]},{inventory:{}}]) {
    const d = {...active,...extra};
    assert.throws(()=>resolveDesign(d),/archive/);
    assert.equal(canSaveDesign(d),false);
    assert.throws(()=>serializeDesign(d),/incomplete/);
  }
  assert.equal(serializeDesign(active),draft);
  const full = draft.padEnd(byteLimit,' ');
  assert.deepEqual(await readDesign(new Blob([full])),active);
  await assert.rejects(readDesign(new Blob([full+' '])),/tooLarge/);
  assert.equal(canSaveDesign(newDesign()),true);
});

test('P1-A maximum manual item count survives a save, reload and second save',()=>{
  const design = parseDesign(text('project'));
  for (const draft of [design.rail,design.clamp]) {
    draft.blocks = kinds.map(k=>({...createBlock(k),mode:'manual',
      items:Array.from({length:16},(_,i)=>({id:'u'+(i+1),x:'-999999.9999',y:'-999999.9999',
        angle:isBand(k)?90:0,removed:i>1}))}));
  }
  const saved = serializeDesign(design);
  assert(canSaveDesign(design));
  assert.equal(Buffer.byteLength(saved),52496);
  const loaded = parseDesign(saved);
  assert.deepEqual(loaded,design);
  assert.equal(serializeDesign(loaded),saved);
  const {errors,warnings} = resolveDesign(loaded);
  assert.deepEqual([errors.length,warnings.length],[304,6]);
});
