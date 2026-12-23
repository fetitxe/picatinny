import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dual,dualCases } from '../scripts/dual-cases.mjs';
import { fixAt } from '../scripts/strip-cases.mjs';
import { selectControl } from '../src/controls.js';
import { resolveDesign,regenerateDesignBlock } from '../src/assembly.js';
import { newDesign,serializeDesign,parseDesign } from '../src/project.js';
import { exportFile } from '../src/exports.js';
import { serializeLibrary,parseLibrary } from '../src/library.js';
import { changeItem,changeSupport } from '../src/fixings.js';

const copy=d=>parseDesign(serializeDesign(d));
const codes=d=>resolveDesign(d).errors.map(e=>e.code);
const samples=new Map(dualCases());
const lower=clamp=>({...clamp,secondBolt:false});
for (const i of [0,1,2,3]) test('P2-F · two axes, one slot, height and service paths '+i,()=>{
  const clamp=dual(i);
  for (let n=2;n<=6;n++) {
    const d=samples.get('dual-center'+i+'n'+n),r=resolveDesign(copy(d));
    assert.deepEqual(r.errors,[]);
    assert.deepEqual(r.mount,resolveDesign({...d,clamp:lower(d.clamp)}).mount);
    assert.equal(r.clamp.zones.locator.x,n%2?0:-6);
    assert.equal(r.clamp.raised.x,(n%2?-1:1)*(n-1)*6);
    assert.equal(r.clamp.raised.z,6.5);
    assert.equal(r.inventory.parts.length,3+i%2);
  }
  const manual=resolveDesign(samples.get('dual-manual'+i));
  assert.equal(manual.clamp.raised.id,1);
  assert.equal(manual.clamp.raised.x,-14);
  assert.equal(resolveDesign(samples.get('dual-end'+i)).mount.index,0);
  const height=i<2?15.85:16.6;
  const h=mm=>({clamp:{...clamp,clampHeight:String(mm)}});
  assert.deepEqual(codes(h(height)),[]);
  assert.deepEqual(codes(h((height-.0001).toFixed(4))),['secondHeight']);
  assert.throws(()=>exportFile(h(11),{}),/dimensions/);
  const rail={...newDesign().rail,base:'expanded',width:'64',value:'4'};
  const x=resolveDesign({rail,clamp}).mount.x+6;
  for (const y of [-24,24]) {
    const barred=fixAt(rail,'ties',x,y);
    assert.deepEqual(codes({rail:barred,clamp:lower(clamp)}),[]);
    assert.deepEqual(codes({rail:barred,clamp}),['mountBlocked']);
    assert.deepEqual(codes({rail:fixAt(rail,'ties',x+8,y),clamp}),[]);
  }
});

test('P2-F · upper fastening reserve, precise floor, independent regeneration',()=>{
  for (const i of [0,1,2,3]) {
    const d=samples.get('dual-high'+i);
    const h=i<2?19.05:19.8;
    const at=v=>({clamp:{...d.clamp,clampHeight:String(v)}});
    assert.deepEqual(codes(at(h)),[]);
    assert.deepEqual(codes(at((h-.0001).toFixed(4))),['closureReserve']);
    const q=samples.get('dual-hole'+i);
    const moved=changeItem(q.clamp,'holes','p1',{x:'-12'});
    assert.deepEqual(codes({clamp:lower(moved)}),[]);
    assert.deepEqual(codes(copy({clamp:moved})),['closureReserve']);
    const repaired=regenerateDesignBlock({clamp:moved},'clamp','holes').candidate;
    assert.deepEqual(codes({clamp:repaired}),[]);
    assert.deepEqual(repaired.zones,moved.zones);
    assert.equal(repaired.secondBolt,true);
    assert.deepEqual(changeSupport(moved,{...moved,clampWidth:'40'}).blocks,moved.blocks);
  }
});

test('P2-F · incompatible options remain editable in v22. No inferred extra bolt on import',()=>{
  const clamp=dual(3);
  for(const key of ['knob','cam']) {
    const d=copy({clamp:selectControl(clamp,key)});
    assert.deepEqual(codes(d),['secondControl']);
    assert.equal(d.clamp.secondBolt,true);
    assert.deepEqual(codes({clamp:selectControl(d.clamp,'standard')}),[]);
  }
  const inactive=copy({clamp:{...clamp,zones:{...clamp.zones,enabled:false}}});
  assert.deepEqual(codes(inactive),['secondZones']);
  const old=JSON.parse(readFileSync('docs/ejemplo-p2-5a.json','utf8'));
  const load=f=>parseDesign(JSON.stringify(f));
  assert.equal(load(old).clamp.secondBolt,undefined);
  assert.throws(()=>load({...old,clamp:{...old.clamp,secondBolt:true}}));
  const file=JSON.parse(serializeDesign(inactive));
  assert.equal(file.schema,22);
  for (const secondBolt of [2,'yes',null,{x:6}])
    assert.throws(()=>load({...file,clamp:{...file.clamp,secondBolt}}));
  const entries=[old,file].map((project,i)=>({id:'s'+i,title:'Test '+i,tags:[],project}));
  const read=parseLibrary(serializeLibrary(entries));
  assert.deepEqual(read.map(e=>e.project.schema),[22,22]);
  assert.deepEqual(read.map(e=>e.project.clamp.secondBolt),[undefined,true]);
});
