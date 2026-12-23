import { legacySTL } from '../scripts/legacy-stl.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import Ajv2020 from 'ajv/dist/2020.js';
import init from 'manifold-3d';
import { newDesign, duplicateDesign, restoreDefaults, parseDesign, readDesign, serializeDesign,
  canSaveDesign, parseProject, serialize, byteLimit } from '../src/project.js';
import { libraryLimits, parseLibrary, serializeLibrary, putEntry } from '../src/library.js';
import { resolveDesign } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { exportFile } from '../src/exports.js';
import { addBlock, changeItem } from '../src/fixings.js';
import { createBlock,kinds } from '../src/fixing-catalog.js';

const wasm = await init();
wasm.setup();
const fixture = ['p2-a','p2-1a'].flatMap(name=>JSON.parse(readFileSync('tests/fixtures/'+name+'.json')));
const validate = new Ajv2020({strict:true}).compile(JSON.parse(readFileSync('public/project-v20.schema.json')));
const sample = id=>structuredClone(fixture.find(f=>f.id===id).project);
const load = record=>parseDesign(JSON.stringify(record));
const save = design=>JSON.parse(serializeDesign(design));
const exported = design=>createHash('sha256')
  .update(legacySTL(exportFile(design,generateDesign(wasm,design)).data)).digest('hex');
const library = entries=>JSON.stringify({product:'alpha-tactical.picatinny.library',schema:1,entries});
const entries = fixture.map(({id,project})=>({id,title:'Cámara '+id,tags:['laboratorio'],project}));

// The stored digests and diagnostics were captured on P1 (e9c34af) and P2.1a (7cb0565), before
// changing the reader. Include the inherited automatic positions in the check.
for (const {id,project,hash,errors} of fixture) test('P2-B · migrate '+id+' and verify P1 output',()=>{
  const original = load(project);
  const bytes = serializeDesign(original);
  const file = JSON.parse(bytes);
  assert(validate(file),JSON.stringify(validate.errors));
  assert.equal(file.schema,20);
  assert.equal(bytes.match(/"schema":/g).length,1);
  assert(!('definition' in file || 'support' in file || 'faces' in file));
  const result = parseDesign(bytes);
  assert.deepEqual(result,original);
  assert.equal(serializeDesign(result),bytes);
  assert.equal(serializeDesign(duplicateDesign(result)),bytes);
  assert.equal(save(restoreDefaults(result)).schema,20);
  assert.deepEqual(resolveDesign(result).errors.map(e=>e.code),errors);
  if (hash) assert.equal(exported(result),hash);
  else {
    assert.throws(()=>generateDesign(wasm,result),/dimensions/);
    assert.throws(()=>exportFile(result,{parts:[]}),/dimensions/);
  }
  if (id==='stop-conflict') {
    result.rail.left='none';
    assert.equal(exported(result),fixture.find(f=>f.id==='v11').hash);
  }
});

test('P2-B · finish, correction and the two rail-only entry points are independent',async()=>{
  for (const id of ['v1','v2']) {
    const rail = parseProject(JSON.stringify(sample(id)));
    const file = JSON.parse(serialize(rail));
    assert.deepEqual(file,save({rail}));
    assert.equal(file.rail.finish,'plain');
    assert.equal(file.rail.adjustment,null);
    const plain = load(file);
    const expected = exported(plain);
    file.rail.adjustment='0';
    assert.equal(exported(load(file)),expected);
    assert.deepEqual(save(load(file)),file);
    const changed = addBlock(plain.rail,'counterbore');
    assert.equal(save({rail:changed}).rail.finish,'plain');
    assert.deepEqual(resolveDesign(plain).spec.corners,[]);
  }
  const both = save(load(sample('v3')));
  assert.throws(()=>parseProject(JSON.stringify(both)),/invalidFile/);
  assert.throws(()=>parseProject(serializeDesign(load(sample('v5')))),/invalidFile/);
  const automatic = load(sample('v4'));
  const plain = load(sample('v3'));
  const mixed = {rail:plain.rail,clamp:automatic.clamp};
  const file = save(mixed);
  assert.equal(file.rail.finish,'plain');
  assert.equal(file.clamp.finish,'auto');
  assert.deepEqual(load(file),mixed);
  const bytes = serializeDesign(mixed);
  for (const size of [byteLimit-1,byteLimit])
    assert.deepEqual(await readDesign(new Blob([bytes.padEnd(size)])),mixed);
  await assert.rejects(readDesign(new Blob([bytes.padEnd(byteLimit+1)])),/tooLarge/);
  await assert.rejects(readDesign(new Blob([new Uint8Array([0xff])])),/invalidFile/);
  assert.equal(save(newDesign()).schema,20);
});

test('P2-B · order, automatic anchors, manual identities, removals and dormant data',()=>{
  const {rail} = load(sample('removed'));
  assert(rail.blocks[0].items[0].removed);
  const edited = changeItem(rail,'ties','p2',{x:'27.125'});
  edited.blocks.reverse();
  const auto = edited.blocks.find(b=>b.kind==='holes');
  auto.items[0].x='11.4321';
  const restored = load(save({rail:edited}));
  assert.deepEqual(restored.rail.blocks,edited.blocks);
  assert.deepEqual(save(load(sample('pending'))).clamp.tripart,{active:false,pending:[{block:'magnet',id:'p1',side:0}]});
  const dormant = save(load(sample('dormant')));
  assert.equal(dormant.rail.tube.enabled,false);
  assert.equal(dormant.clamp.zones.enabled,false);
  assert.deepEqual(dormant.clamp.zones.centers,['-6','6']);
  assert(dormant.rail.lugs);
  const historical = sample('v7');
  historical.support.rail.blocks=[sample('v2').blocks[0]];
  historical.faces.rail[1].index=2;
  const ordered = save(load(historical));
  assert.deepEqual(ordered.rail.blocks.map(b=>b.kind),['tape','holes','magnet']);
  assert.deepEqual(save(load(ordered)),ordered);
});

test('P2-B · check headers, nested shapes, hidden fields and references before conversion',()=>{
  for (const {project} of fixture.slice(0,11)) {
    for (const patch of [{reference:'unknown'},{unit:'in'},{catalog:'invalid'},{rules:'other'},
      {product:'other'},{unknown:true},{schema:21}]) assert.throws(()=>load({...project,...patch}));
  }
  for (const mutate of [f=>f.definition.definition.schema=12,f=>f.definition.reference='unknown',
    f=>f.definition.definition.definition.definition.support.unit='in',f=>delete f.definition.zones,
    f=>f.control='other']) {
    const file = sample('v11');
    mutate(file);
    assert.throws(()=>load(file));
  }
  const legacy = sample('v7');
  legacy.faces.rail[1].index=0;
  assert.throws(()=>load(legacy),/invalidFile/);
  const v4 = sample('mixed');
  delete v4.rail.adjustment;
  assert.throws(()=>load(v4),/invalidFile/);
  const v20 = save(load(sample('v11')));
  for (const change of [f=>delete f.rail.finish,f=>delete f.clamp.adjustment,
    f=>f.rail.finish='unknown',f=>f.clamp.finish=false,f=>f.definition=sample('v1'),
    f=>f.rail.base='lugs',f=>f.clamp.tube=f.rail.tube,f=>f.auxiliaries[1]=f.auxiliaries[0],
    f=>f.schema=21,f=>f.rules='controls-1',f=>f.catalog='unknown']) {
    const corrupt = structuredClone(v20);
    change(corrupt);
    assert.throws(()=>load(corrupt));
  }
  assert(!canSaveDesign({...newDesign(),support:sample('v1')}));
});

test('P2-B · whole library conversion, duplicate and late failure leave source untouched',()=>{
  const raw = library(entries);
  const current = parseLibrary(raw);
  assert.equal(library(entries),raw);
  assert.equal(serializeLibrary(entries),serializeLibrary(current));
  assert.deepEqual(parseLibrary(serializeLibrary(current)),current);
  for (const [i,{project,...info}] of current.entries()) {
    assert.deepEqual({...info,project}, {...entries[i],project:save(load(entries[i].project))});
    assert.equal(project.schema,20);
  }
  const more = putEntry(entries,{title:'Copia',tags:'Cámara',project:entries[0].project});
  assert.equal(more.at(-1).project.schema,20);
  more.at(-1).project.rail.value='987';
  assert.deepEqual(more[0],current[0]);
  const bad = structuredClone(entries);
  bad.at(-1).project.schema=21;
  assert.throws(()=>parseLibrary(library(bad)),e=>e.entry===entries.length && e.message==='version');
  assert.equal(library(entries),raw);
});

test('P2-B · reject post-migration overflow in a valid P1 collection, including its index',()=>{
  const project = sample('mixed');
  const blocks = kinds.map(k=>{
    const {id,pattern,preset,...data}=createBlock(k);
    if (k==='amps') delete data.count;
    return {...data,kind:k,mode:'manual',
    items:Array.from({length:16},(_,i)=>({id:'u'+(i+1),x:'-999999.9999',y:'-999999.9999',angle:0,removed:i>1}))};
  });
  project.rail.blocks=blocks;
  project.clamp={...sample('v4').clamp,blocks};
  const target = libraryLimits.bytes;
  const full=[];
  const push=p=>full.push({id:'id'+full.length,title:'A',tags:[],project:p});
  while (Buffer.byteLength(library(full))+Buffer.byteLength(JSON.stringify(project))+100<target) push(project);
  while (Buffer.byteLength(library(full))+Buffer.byteLength(JSON.stringify(entries[0].project))+100<target)
    push(entries[0].project);
  assert(full.length<=100);
  const input = library(full);
  assert(Buffer.byteLength(input)<=target);
  const converted = full.map(e=>({...e,project:save(load(e.project))}));
  const first = converted.findIndex((_,i)=>Buffer.byteLength(library(converted.slice(0,i+1)))>target);
  assert(first>0);
  assert.throws(()=>parseLibrary(input),e=>e.message==='librarySize' && e.entry===first+1);
  assert.throws(()=>serializeLibrary(full),/librarySize/);
  const reduced = full.slice(0,first);
  const boundary = parseLibrary(library(reduced));
  assert.equal(boundary.length,reduced.length);
  // Fill the last bytes with legal titles, leaving no room for a trailing LF.
  while (boundary.length<libraryLimits.entries) {
    const small = {...boundary[0],id:'pad'+boundary.length,project:save(load(sample('v1')))};
    if (Buffer.byteLength(library([...boundary,small]))>target) break;
    boundary.push(small);
  }
  let room = target-Buffer.byteLength(library(boundary));
  for (const entry of boundary) {
    const n = Math.min(room,libraryLimits.title-entry.title.length);
    entry.title += 'x'.repeat(n);
    room -= n;
    if (!room) break;
  }
  assert.equal(room,0);
  const exact = serializeLibrary(boundary);
  assert.equal(Buffer.byteLength(exact),target);
  assert.equal(serializeLibrary(parseLibrary(exact)),exact);
  boundary[0].title = 'Á'+boundary[0].title.slice(1);
  assert.equal(Buffer.byteLength(library(boundary)),target+1);
  assert.throws(()=>serializeLibrary(boundary),e=>e.message==='librarySize' && e.entry===boundary.length);
});
