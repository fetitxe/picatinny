import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import init from 'manifold-3d';
import { blank } from '../src/rail.js';
import { defaultClamp, resolveDesign, regenerateDesignBlock } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { addBlock, changeItem, changeGeneral, changeSupport, regeneration } from '../src/fixings.js';
import { kinds, isBand, seats } from '../src/fixing-catalog.js';
import { serializeDesign, parseDesign, canSaveDesign, duplicateDesign, newDesign, restoreDefaults, byteLimit } from '../src/project.js';
import { exportFile } from '../src/exports.js';
import { footprint, currentSupport } from '../src/operations.js';

const wasm = await init();
wasm.setup();
const wide = () => currentSupport({...blank(),base:'expanded',width:'84',value:'10',thickness:'8'});
const body = () => currentSupport({...defaultClamp(),clampLength:'50',clampWidth:'48'});
const sample = ()=>parseDesign(readFileSync('public/example-project.json','utf8'));
const model = design=>generateDesign(wasm,design);
const bytes = (design,id='assembly')=>Buffer.from(exportFile(design,model(design),id).data);
const codes = d=>resolveDesign(d).errors.map(e=>e.code);
const copy = d=>parseDesign(serializeDesign(d));
const block = (d,k)=>d.blocks.find(b=>b.kind===k);
const bad = (d,code)=>{
  assert.ok(codes(d).includes(code),JSON.stringify(resolveDesign(d).errors));
  assert.throws(()=>model(d),/dimensions/);
  assert.deepEqual(codes(copy(d)),codes(d));
};

for (const kind of kinds) test('AC-05/09/11 '+kind+' on both supports and protected bands',()=>{
  for (const [part,base] of [['rail',wide()],['clamp',body()]]) {
    const draft = addBlock(base,kind);
    const d = {[part]:draft};
    assert.deepEqual(codes(d),[]);
    const stats = model(d).stats;
    const count = kind==='amps'?4:2;
    const through = kind==='inserts'?0:kind==='nuts'?2:1;
    assert.equal(stats.euler,(part==='rail'?2:0)-count*through*2);
    assert.deepEqual(copy(d),d);
    bad({[part]:changeItem(draft,kind,'p1',{y:'1'})},'profileConflict');
    bad({[part]:changeItem(draft,kind,'p1',{x:'100'})},'edgeConflict');
    if (part==='clamp') bad({clamp:changeItem(draft,kind,'p1',{x:'0'})},'closureReserve');
  }
});

test('AC-05 seats, insert floor, nut anti-rotation and depth boundary',()=>{
  for (const [kind,min] of [['countersink',2.34],['counterbore',4.21],['nuts',5.4],['inserts',5.01]]) {
    const rail = addBlock({...wide(),thickness:String(min)},kind);
    assert.deepEqual(codes({rail}),[]);
    model({rail});
    bad({rail:{...rail,thickness:(min-.0001).toFixed(4)}},'seatDepth');
  }
  for (const [metric,s] of Object.entries(seats)) {
    const p = footprint({kind:'nuts',metric});
    assert.ok(p.flats>s.flats && p.flats<s.corners && p.depth>s.nutHeight);
  }
  const short = {...body(),clampHeight:'11'};
  const inserts = changeGeneral(addBlock(short,'inserts'),'inserts',{metric:'M5'});
  assert.deepEqual(codes({clamp:inserts}),[]);
  model({clamp:inserts});
});

test('AC-05/07 lateral service path is reserved even far beyond the nut',()=>{
  for (const [part,base] of [['rail',wide()],['clamp',{...body(),clampWidth:'80'}]]) {
    const draft = addBlock(addBlock(base,'nuts'),'holes');
    const nut = block(draft,'nuts').items[0];
    const moved = changeItem(draft,'holes','p1',{x:nut.x,y:'35'});
    assert.ok(35-Number(nut.y)>8);
    bad({[part]:moved},'collision');
    assert.deepEqual(codes({[part]:draft}),[]);
    assert.deepEqual(block(regeneration(moved,'holes').candidate,'nuts'),block(moved,'nuts'));
  }
});

test('AC-06/07/08/09 whole groups isolated across components and closure',()=>{
  const d = sample();
  const original = copy(d);
  const x = resolveDesign(d).mount.x;
  d.rail = changeItem(d.rail,'slots','p1',{x:'-22',angle:90});
  d.clamp = changeItem(d.clamp,'nuts','p1',{x:'-16'});
  d.clamp = changeSupport(d.clamp,{...d.clamp,clampLength:'52',split:'2'});
  assert.equal(block(d.clamp,'nuts').items[0].x,'-16');
  assert.equal(resolveDesign(d).mount.x,x);
  model(d);
  d.rail = changeItem(d.rail,'slots','p1',{y:'0'});
  d.clamp = changeItem(d.clamp,'nuts','p1',{x:'0'});
  const conflict = copy(d);
  bad(d,'closureReserve');
  bad(d,'profileConflict');
  const reset = regeneration(d.clamp,'nuts');
  assert.deepEqual(d,conflict);
  d.clamp = reset.candidate;
  assert.deepEqual(block(d.clamp,'inserts'),block(conflict.clamp,'inserts'));
  assert.deepEqual(d.rail,conflict.rail);
  assert.equal(d.clamp.split,'2');
  assert.equal(block(d.clamp,'nuts').mode,'auto');
  bad(d,'profileConflict');
  d.rail = regeneration(d.rail,'slots').candidate;
  assert.deepEqual(d.rail,original.rail);
  assert.deepEqual(codes(d),[]);
  assert.equal(resolveDesign(d).mount.x,x);
  model(d);
  const small = {...conflict.clamp,clampWidth:'34.6'};
  assert.equal(regeneration(small,'nuts').error,'noSpace');
  assert.equal(block(small,'nuts').items[0].x,'0');
});

test('AC-14 bore, oblong, seat invariants and recovery, per component',()=>{
  const d = sample(), initial = bytes(d);
  for (const delta of ['-0.2','0','0.4']) {
    const changed = copy({rail:{...d.rail,adjustment:delta},clamp:{...d.clamp,adjustment:delta}});
    const {spec,clamp} = resolveDesign(changed);
    for (const c of [...spec.cuts,...clamp.cuts]) {
      assert.equal(c.radius*2,c.blind?5.7:4.5+Number(delta));
      if (c.rim) assert.equal(c.rim,4.58);
      if (c.flats) assert.equal(c.flats,7.2);
    }
    assert.equal(changed.rail.adjustment,delta);
    if (delta==='0') assert.deepEqual(bytes(changed),initial);
    else assert.notDeepEqual(bytes(changed),initial);
    changed.rail.adjustment = changed.clamp.adjustment = null;
    assert.deepEqual(bytes(copy(changed)),initial);
  }
  for (const part of ['rail','clamp']) {
    for (const adjustment of ['-0.2001','0.4001']) bad({...d,[part]:{...d[part],adjustment}},'range');
    assert.equal(canSaveDesign({...d,[part]:{...d[part],adjustment:'-'}}),false);
  }
  const bare = restoreDefaults(d);
  assert.deepEqual(bytes(bare),bytes({rail:{...bare.rail,adjustment:'0.3'},clamp:{...bare.clamp,adjustment:'-0.2'}}));
});

test('AC-08 regeneration considers the mounted clamp and its lateral service path',()=>{
  const rail = addBlock({...wide(),value:'5'},'ties');
  const clamp = addBlock({...body(),clampLength:'48'},'nuts');
  const x = block(clamp,'nuts').items[0].x;
  const d = {rail:changeItem(rail,'ties','p1',{x,y:'35'}),clamp};
  const before = copy(d);
  bad(d,'mountBlocked');
  const replacement = regenerateDesignBlock(d,'rail','ties').candidate;
  assert.deepEqual(codes({rail:replacement,clamp}),[]);
  assert.deepEqual(d,before);
  const newClamp = regenerateDesignBlock(d,'clamp','nuts').candidate;
  assert.deepEqual(codes({rail:d.rail,clamp:newClamp}),[]);
  assert.deepEqual(d,before);
  const fixed = changeItem(addBlock({...wide(),value:'5'},'amps'),'amps','p1',{y:'35'});
  const noRoom = {rail:fixed,clamp};
  const saved = copy(noRoom);
  assert.deepEqual(regenerateDesignBlock(noRoom,'rail','amps'),{error:'noSpace'});
  assert.deepEqual(noRoom,saved);
});

test('AC-14 only free corners, preserved legacy and protected seat',()=>{
  const d = {rail:wide(),clamp:body()};
  const old = duplicateDesign(d);
  delete old.rail.adjustment;
  delete old.clamp.adjustment;
  const before = model(copy(old)), after = model(d);
  assert.ok(Math.abs(before.stats.volume-after.stats.volume-4*.045*(8+18))<.001);
  assert.deepEqual(resolveDesign(newDesign()).spec.corners,[]);
  const near = changeItem(addBlock(wide(),'straps'),'straps','p1',{x:'43.5',y:'40.95'});
  const {spec,warnings} = resolveDesign({rail:near});
  assert.equal(spec.corners.length,3);
  assert.ok(warnings.some(w=>w.code==='cornerSkipped'));
  model({rail:near});
});

test('AC-05 travel and strap size reject non-positive, inverted or excessive dimensions',()=>{
  for (const [k,p] of [['slots',{travel:'0'}],['slots',{travel:'100.0001'}],['straps',{span:'1'}],['straps',{gap:'0'}]]) {
    const rail = changeGeneral(addBlock(wide(),k),k,p);
    bad({rail},k==='slots'?'range':p.span?'bandOrder':'bandSize');
  }
});

test('AC-12 v12 duplication, reset, invalid files, and maximum edited inventory',()=>{
  const d = sample(), dup = duplicateDesign(d);
  dup.clamp.blocks[0].items[0].x='0';
  dup.rail.adjustment = '0.2';
  assert.deepEqual(d,sample());
  assert.deepEqual(restoreDefaults(dup),{...newDesign(),clamp:currentSupport(defaultClamp())});
  assert.deepEqual(restoreDefaults({clamp:d.clamp}),{clamp:currentSupport(defaultClamp())});
  for (const mutate of [f=>delete f.clamp.adjustment,f=>f.rules='other',f=>f.schema=5,
    f=>f.clamp.blocks.push(f.clamp.blocks[0]),f=>f.rail.blocks[1].travel=4,
    f=>f.clamp.blocks[0].items[0].angle=90,f=>f.rail.blocks[1].items[0].angle=90,
    f=>f.clamp.blocks[1].metric='M8',f=>f.rail.adjustment=false,f=>f.rail.adjustment='',
    f=>f.clamp.mount=1,f=>{delete f.clamp;delete f.rail;}]) {
    const f = JSON.parse(serializeDesign(d));
    mutate(f);
    assert.throws(()=>parseDesign(JSON.stringify(f)),/invalidFile|version/);
  }
  for (const part of ['rail','clamp']) {
    d[part].blocks = kinds.map(k=>({...addBlock(part==='rail'?wide():body(),k).blocks[0],mode:'manual',
      items:Array.from({length:16},(_,i)=>({id:'u'+(i+1),x:'-999999.9999',y:'-999999.9999',angle:isBand(k)?90:0,removed:i>0}))}));
  }
  assert.ok(Buffer.byteLength(serializeDesign(d))<=byteLimit);
  assert.deepEqual(copy(d),d);
});
