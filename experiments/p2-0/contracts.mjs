// P2-A: isolated observation of P1 contracts, not an application reader/writer.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import init from 'manifold-3d';
import { parseDesign, serializeDesign, newDesign, byteLimit } from '../../src/project.js';
import { parseLibrary, serializeLibrary } from '../../src/library.js';
import { defaultClamp, resolveDesign } from '../../src/assembly.js';
import { generateDesign } from '../../src/assembly-geometry.js';
import { exportFile } from '../../src/exports.js';
import { withStop } from '../../src/auxiliary.js';
import { defaultLugs } from '../../src/lugs.js';
import { defaultZones } from '../../src/zones.js';
import { tubeDefaults } from '../../src/tube.js';
import { addBlock, changeItem, changeGeneral, switchLayout } from '../../src/fixings.js';
import { kinds } from '../../src/fixing-catalog.js';
import { faceKinds } from '../../src/face-catalog.js';
import { examples, p1Examples } from '../../src/generated/examples.js';
const out = 'artifacts/p2-0';
mkdirSync(out,{recursive:true});
const wasm = await init();
wasm.setup();
const sha = bytes=>createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
const copy = v=>JSON.parse(JSON.stringify(v));
const errors = d=>resolveDesign(d).errors.map(e=>e.code);
const checksum = d=>sha(exportFile(d,generateDesign(wasm,d)).data);
const versions = new Map(), gallery = {};
for (const [key,text] of Object.entries({...examples,...p1Examples})) {
  const file=JSON.parse(readFileSync('public/example-'+key+'.json','utf8'));
  assert.deepEqual(JSON.parse(text),file);
  for(let p=file;p;p=p.definition) versions.set(p.schema,p);
  const design=parseDesign(text), result=resolveDesign(design);
  assert.deepEqual(result.errors,[]);
  const ids=result.inventory.parts.map(p=>p.id);
  const hash=checksum(design);
  assert.equal(checksum(parseDesign(serializeDesign(design))),hash);
  gallery[key]={ids,hash};
}
assert.equal(Object.keys(gallery).length,8);
assert.equal(gallery.complete.ids.length,7);
assert.equal(gallery.complete.hash,'8d8dab70f4fa73b277356feb9041aa54471857701f9d4577193355e3e85a1e47');
assert.equal(gallery.project.hash,'c1fa9829a0fe87c09979670db7e00dd4bc687f001bf61fcb84ac9b1be4635665');
const entries=Array.from({length:11},(_,i)=>({id:'s'+i,title:'v'+(i+1),tags:['P1'],project:versions.get(i+1)}));
assert.deepEqual(parseLibrary(serializeLibrary(entries)),entries);
const fresh=newDesign().rail, half={...defaultClamp(),adjustment:null};
const tri=switchLayout(half,true);
const rail={...fresh,value:'24',base:'expanded',width:'104',thickness:'17'};
const mixed=['ties','straps','holes','countersink','counterbore','slots'].reduce(addBlock,rail);
const custom=changeItem(mixed,'ties','p1',{removed:true});
const blocked=withStop({...parseDesign(JSON.stringify(versions.get(11))),rail:{...parseDesign(JSON.stringify(versions.get(11))).rail,left:'stop'}},'left',true);
assert(errors(blocked).includes('stopEnd'));
const recovered=parseDesign(serializeDesign(blocked));
assert.deepEqual(recovered,blocked);
assert.throws(()=>generateDesign(wasm,recovered),/dimensions/);
assert.throws(()=>exportFile(recovered,{parts:[]}),/dimensions/);
recovered.rail.left='none';
assert.equal(checksum(recovered),gallery.complete.hash);
const single=(support,kind,x,y)=>{
  const one=changeGeneral(addBlock(support,kind),kind,{count:1});
  // An empty automatic search is not a manual point at the specified centre.
  const item={id:'p1',x:String(x),y:String(y),angle:0,removed:false};
  return {...one,blocks:[{...one.blocks[0],items:[item],mode:'manual'}]};
};
const disk=single(tri,'magnet',0,0);
const pending=switchLayout(disk,false);
assert(errors({clamp:pending}).includes('pendingFace'));
const dormant={rail:{...fresh,lugs:defaultLugs(),tube:{...tubeDefaults(),enabled:false}},
  clamp:{...half,zones:{...defaultZones(),enabled:false,centers:['-6','6']}}};
const samples=entries.map(e=>[e.title,parseDesign(JSON.stringify(e.project))]);
samples.push(['mixed',{rail:mixed}],['removed',{rail:custom}],['pending',{clamp:pending}],
  ['dormant',dormant],['stop-conflict',blocked],['clamp',{clamp:half}]);
assert.deepEqual(errors({rail:mixed}),[]);
assert(errors({rail:custom}).includes('inventory'));
// Round trip through a single neutral lab record. No nested project schemas.
// Preserve kind-specific presets, user order and identities even for matching geometry.
const group=k=>['ties','straps'].includes(k)?'band':
  ['holes','countersink','counterbore','slots','nuts','inserts','amps'].includes(k)?'screw':k;
function snapshot(d) {
  const body=copy(d);
  for(const s of [body.rail,body.clamp]) if(s) {
    s.finishPolicy=Object.hasOwn(s,'adjustment')?'adjustable':'legacy';
    if(s.blocks) s.blocks=s.blocks.map(({kind,...b},i)=>({key:'b'+i,family:group(kind),variant:kind,...b}));
  }
  return {lab:'p2-a',body};
}
function unpack(record) {
  const d=copy(record.body);
  for(const s of [d.rail,d.clamp]) if(s) {
    assert.equal(s.finishPolicy,Object.hasOwn(s,'adjustment')?'adjustable':'legacy');
    delete s.finishPolicy;
    if(s.blocks) s.blocks=s.blocks.map(({key,family,variant,...b},i)=>{
      assert.equal(key,'b'+i);
      assert.equal(family,group(variant));
      return {kind:variant,...b};
    });
  }
  return d;
}
const migration=[];
for (const [id,d] of samples) {
  const record=JSON.stringify(snapshot(d)), restored=unpack(JSON.parse(record));
  assert(!record.includes('"schema"'));
  assert.equal(JSON.stringify(snapshot(restored)),record);
  assert.deepEqual(restored,d);
  assert.deepEqual(errors(restored),errors(d));
  assert(Buffer.byteLength(record)<=byteLimit);
  const hash=errors(d).length?null:checksum(d);
  if(hash) assert.equal(checksum(restored),hash);
  migration.push({id,bytes:Buffer.byteLength(record),errors:errors(d),hash});
}
const libraryProbe=entries.map(({project,...info})=>({...info,project:snapshot(parseDesign(JSON.stringify(project)))}));
const again=copy(libraryProbe);
for (const [i,e] of again.entries()) {
  assert.deepEqual(unpack(e.project),samples[i][1]);
  assert.equal(e.title,entries[i].title);
  assert.deepEqual(e.tags,entries[i].tags);
}
const invalid=copy(entries);
invalid[4].project.schema=99;
assert.throws(()=>serializeLibrary(invalid));
assert.throws(()=>parseDesign('{"schema":999}'));
assert.throws(()=>parseDesign(' '.repeat(byteLimit+1)));
const probes={};
const lugs=defaultLugs();
for(const [name,base] of Object.entries({
  minimal:fresh,expanded:rail,lugs:{...fresh,base:'lugs',lugs},
  tube:{...fresh,tube:tubeDefaults()},wings:{...rail,tube:tubeDefaults()},
})) {
  probes[name]={};
  for (const kind of [...kinds,...faceKinds]) {
    const d={rail:addBlock(base,kind)};
    const issues=errors(d);
    probes[name][kind]=issues;
    if(!issues.length) assert(generateDesign(wasm,d).stats.volume>0);
  }
}
assert(probes.minimal.holes.includes('noSpace'));
assert.deepEqual(probes.expanded.amps,[]);
const center={};
for(const kind of ['holes','inserts','counterbore','countersink','magnet','tape','pinlock']) {
  const d={clamp:single({...tri,clampLength:'60',clampHeight:'27'},kind,10,0)};
  const issues=errors(d);
  center[kind]=issues;
  if(!issues.length) {
    const base=generateDesign(wasm,{clamp:{...tri,clampLength:'60',clampHeight:'27'}});
    const result=generateDesign(wasm,d);
    for(const [i,p] of result.parts.entries()) assert.equal(p.stats.volume<base.parts[i].stats.volume-.001,i===1);
  }
}
assert.deepEqual(center.magnet,[]);
assert.deepEqual(center.tape,[]);
assert(center.pinlock.includes('faceSeam'));
assert(center.inserts.includes('profileConflict') && center.holes.includes('profileConflict'));
const report={gallery,migration,collectionBytes:Buffer.byteLength(JSON.stringify(again)),probes,center};
writeFileSync(out+'/contracts.json',JSON.stringify(report,null,2)+'\n');
console.log({examples:Object.keys(gallery).length,versions:entries.length,samples:migration.length,
  conflicts:migration.filter(r=>r.errors.length).length,parts:gallery.complete.ids.length,
  matrix:Object.keys(probes).length*(kinds.length+faceKinds.length),center});
