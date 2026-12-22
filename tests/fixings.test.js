import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import init from 'manifold-3d';
import { blank } from '../src/rail.js';
import { amps, screws, strap, maxItems } from '../src/fixing-catalog.js';
import { changeSupport, changeGeneral, changeItem, appendItem, addBlock, removeBlock,
  regeneration, resolveProject, separation } from '../src/fixings.js';
import { byteLimit, serialize, parseProject, canSerialize } from '../src/project.js';
import { generateRail } from '../src/rail-geometry.js';
import { encodeSTL } from '../src/stl.js';

const wasm = await init();
wasm.setup();
const wide = () => ({ ...blank(),base:'expanded',width:'50' });
const mixed = () => addBlock(addBlock(wide(),'amps'),'ties');
const group = (d,k)=>d.blocks.find(b=>b.kind===k);
const codes = d=>resolveProject(d).errors.map(e=>e.code);
const resize = (d,changes)=>changeSupport(d,{...d,...changes});
const restore = d=>parseProject(serialize(d));
const output = d=>Buffer.from(encodeSTL(generateRail(wasm,d)));

test('AC-05 documented four centers and medium clearance sizes are independent',()=>{
  assert.deepEqual(amps,[37.9984,29.9974]);
  assert.deepEqual(strap,{width:4.6,thickness:1.2});
  const base = addBlock(wide(),'amps');
  assert.deepEqual(base.blocks[0].items.map(i=>[i.x,i.y]),
    [['-18.9992','14.9987'],['18.9992','14.9987'],['-18.9992','-14.9987'],['18.9992','-14.9987']]);
  for (const [metric,diameter,head] of [['M3',3.4,5.5],['M4',4.5,7],['M5',5.5,8.5]]) {
    assert.deepEqual(screws[metric],{diameter,head,headHeight:Number(metric.slice(1))});
    for (const angle of [0,90]) {
      const d = changeGeneral(base,'amps',{metric,angle});
      const [x,y] = angle===0 ? [18.9992,14.9987] : [14.9987,18.9992];
      let free = changeGeneral(addBlock(wide(),'holes'),'holes',{count:4,metric});
      for (const [index,[a,b]] of [[-x,y],[x,y],[-x,-y],[x,-y]].entries())
        free = changeItem(free,'holes','p'+(index+1),{x:String(a),y:String(b)});
      assert.deepEqual(codes(d),[]);
      assert.deepEqual(output(d),output(free));
    }
  }
});

test('AC-05 mixed example, mirrored centers and three groups in one mesh',()=>{
  const example = readFileSync(new URL('../public/example-fixings.json',import.meta.url),'utf8');
  assert.deepEqual(JSON.parse(serialize(mixed())),JSON.parse(example));
  const d = addBlock(mixed(),'holes');
  assert.deepEqual(codes(d),[]);
  assert.deepEqual(resolveProject(d).warnings,[]);
  assert.equal(generateRail(wasm,d).stats.euler,-14);
  const [a,b] = group(d,'ties').items;
  assert.equal(Number(a.y),-Number(b.y));
  assert.deepEqual(removeBlock(d,'holes'),mixed());
  assert.deepEqual(removeBlock(removeBlock(mixed(),'ties'),'amps'),wide());
  assert.throws(()=>addBlock(d,'ties'),/invalidFile/);
  assert.throws(()=>addBlock(d,'other'),/invalidFile/);
});

test('AC-05 profile, edge and head reserves including corners and coincident centers',()=>{
  const d = mixed();
  const conflict = changeItem(d,'ties','p1',{x:'18.9992',y:'19.2'});
  assert.deepEqual(codes(conflict),['collision']); // strap clears bore but not head
  assert.deepEqual(codes(changeItem(d,'amps','p1',{y:'13'})),['profileConflict']);
  assert.deepEqual(codes(changeItem(d,'amps','p1',{x:'-27'})),['edgeConflict']);
  assert.deepEqual(codes(changeItem(d,'ties','p1',{y:'-17.8023'})),['collision']);
  assert.deepEqual(codes(changeItem(d,'amps','p1',{x:'18.9992'})),['collision']);
  const disk = {x:0,y:0,head:5};
  assert.equal(separation(disk,{x:4,y:5,dx:1,dy:1}),0);
  assert.ok(separation({x:4.1,y:5,dx:1,dy:1},disk)>.01);
  assert.throws(()=>generateRail(wasm,conflict),/dimensions/);
});

test('AC-05 automatic groups use only available lateral bands and never shrink inventory',()=>{
  for (const [negative,positive] of [['0','16'],['16','0']]) {
    const d = addBlock({ ...wide(),independent:true,negative,positive },'holes');
    assert.equal(d.blocks[0].items.length,2);
    assert.ok(d.blocks[0].items.every(i=>Number(i.y)*(negative==='0'?1:-1)>0));
    assert.deepEqual(codes(d),[]);
    assert.deepEqual(codes(addBlock(d,'amps')),['noSpace']);
  }
  const d = addBlock(blank(),'ties');
  assert.equal(d.base,'minimal');
  assert.deepEqual(codes(d),['noSpace']);
  assert.equal(d.blocks[0].items.length,0);
  const full = resize(d,{base:'expanded',width:'50'});
  assert.deepEqual(codes(full),[]);
  const impossible = changeGeneral(full,'ties',{gap:'1.2',span:'4.6'});
  assert.deepEqual(codes(impossible),['bandSize','bandSize']);
  assert.deepEqual(restore(impossible),impossible);
  assert.deepEqual(codes(changeGeneral(full,'ties',{gap:'1.21',span:'4.61'})),[]);
  assert.deepEqual(codes(changeGeneral(full,'ties',{gap:'6'})),['bandOrder']);
  assert.equal(canSerialize(changeGeneral(full,'ties',{span:'4.'})),false);
});

function customize() {
  let d = mixed();
  for (const kind of ['amps','ties']) {
    d = changeItem(d,kind,'p1',kind==='amps'?{x:'-17'}:{x:'3',angle:90});
    d = changeItem(d,kind,'p2',{removed:true});
    d = appendItem(d,kind);
  }
  return d;
}
test('AC-06 stable identities, angles, additions and removals in two groups',()=>{
  const d = customize();
  assert.deepEqual(codes(d),[]);
  for (const b of d.blocks) {
    assert.equal(b.mode,'manual');
    assert.equal(b.items[1].removed,true);
    assert.equal(b.items.at(-1).id,'u1');
  }
  const changed = resize(d,{width:'54',value:'8',left:'free',right:'stop'});
  assert.deepEqual(changed.blocks,d.blocks);
  assert.deepEqual(codes(changed),[]);
  assert.deepEqual(restore(changed),changed);
  const mismatch = changeGeneral(d,'ties',{count:3,angle:90});
  assert.deepEqual(codes(mismatch),['inventory']);
  assert.deepEqual(group(mismatch,'ties').items,group(d,'ties').items);
  assert.deepEqual(codes(appendItem(mismatch,'ties')),[]);
  assert.ok(codes(changeItem(d,'amps','p2',{removed:false})).includes('inventory'));
});

test('AC-07/09 two errors persist through JSON, only the last correction unlocks the model',()=>{
  let d = changeItem(mixed(),'amps','p1',{x:'-26'});
  d = changeItem(d,'ties','p2',{y:'-23'});
  assert.deepEqual(codes(d),[]);
  const narrow = resize(d,{width:'42',driver:'length',value:'55'});
  assert.deepEqual(codes(narrow),['edgeConflict','edgeConflict']);
  assert.deepEqual(narrow.blocks,d.blocks);
  assert.deepEqual(restore(narrow),narrow);
  assert.throws(()=>output(narrow),/dimensions/);
  const first = changeItem(narrow,'amps','p1',{x:'-22'});
  assert.deepEqual(codes(first),['edgeConflict']);
  assert.throws(()=>output(first),/dimensions/);
  const second = changeItem(first,'ties','p2',{y:'-20'});
  assert.deepEqual(codes(second),[]);
  assert.ok(resolveProject(second).warnings.some(w=>w.code==='nearEdge'));
  assert.ok(output(second).length>84);
});

test('AC-08 proposal is pure, clean on confirmation, identical to a fresh group on the same reservations',()=>{
  for (const kind of ['amps','ties']) {
    const original = changeGeneral(customize(),kind,kind==='amps'?{metric:'M3'}:{count:3,angle:90});
    const snapshot = structuredClone(original);
    const {candidate} = regeneration(original,kind);
    assert.deepEqual(original,snapshot);
    assert.ok(candidate);
    const other = kind==='amps'?'ties':'amps';
    assert.deepEqual(group(candidate,other),group(snapshot,other));
    const clean = changeGeneral(addBlock(removeBlock(original,kind),kind),kind,
      kind==='amps'?{metric:'M3'}:{count:3,angle:90});
    assert.deepEqual(group(candidate,kind),group(clean,kind));
    assert.equal(group(candidate,kind).mode,'auto');
    assert.deepEqual(codes(candidate),[]);
    assert.deepEqual(restore(candidate),candidate);
  }
});
test('AC-08 no solution or incomplete reservation never moves a sibling or replaces a manual block',()=>{
  const original = changeItem(mixed(),'ties','p1',{x:'18.9992',y:'14.9987'});
  const snapshot = structuredClone(original);
  assert.deepEqual(regeneration(original,'amps'),{error:'noSpace'});
  assert.deepEqual(original,snapshot);
  const empty = changeItem(original,'ties','p1',{y:''});
  assert.deepEqual(regeneration(empty,'amps'),{error:'checkInputs'});
  const small = resize(customize(),{base:'minimal'});
  const saved = serialize(small);
  for (const b of small.blocks) assert.deepEqual(regeneration(small,b.kind),{error:'noSpace'});
  assert.equal(serialize(small),saved);
});

test('AC-08 regeneration also preserves an automatic sibling and honors changed general orientation',()=>{
  const start = changeGeneral(changeItem(mixed(),'amps','p3',{x:'-20'}),'amps',{angle:90});
  assert.equal(group(start,'amps').items[2].x,'-20');
  const {candidate} = regeneration(start,'amps');
  assert.deepEqual(group(candidate,'ties'),group(start,'ties'));
  assert.equal(group(candidate,'amps').items[2].x,'-14.9987');
  assert.deepEqual(codes(candidate),[]);
});

test('AC-09 exact numerical thresholds for edge, profile and isolated advisory',()=>{
  const initial = addBlock(wide(),'holes');
  const adjust = y=>changeItem(initial,'holes','p1',{y});
  for (const value of ['21.49','14.1145']) {
    assert.deepEqual(codes(adjust(value)),[]);
    assert.deepEqual(resolveProject(adjust(value)).warnings.map(w=>w.code),['nearEdge']);
    assert.ok(output(adjust(value)).length>84);
  }
  assert.deepEqual(codes(adjust('21.4901')),['edgeConflict']);
  assert.deepEqual(codes(adjust('14.1144')),['profileConflict']);
});

test('AC-12 automatic, manual, conflict, language and independent copies round-trip without drift',()=>{
  for (const d of [mixed(),customize(),resize(customize(),{width:'23'})]) {
    let next = d;
    for (let i=0;i<20;i++) next = restore(next);
    assert.deepEqual(next,d);
    assert.deepEqual(codes(d),codes(next));
    if (!codes(d).length) assert.deepEqual(output(d),output(next));
    next.blocks[0].items[0].x = '200';
    assert.notEqual(d.blocks[0].items[0].x,'200');
  }
  assert.equal(restore(changeItem(mixed(),'ties','p1',{x:'3,25'})).blocks[1].items[0].x,'3.25');
  assert.equal(JSON.parse(serialize(blank())).schema,12);
  assert.equal(JSON.parse(serialize(mixed())).schema,12);
});

test('AC-12 reject foreign IDs, revisions, incomplete catalog and forged automatic patterns',()=>{
  for (const mutate of [
    f=>f.catalog='unknown', f=>f.rules='old',f=>f.schema=3,f=>f.rail.blocks[0].kind='unknown',
    f=>f.rail.blocks.push(f.rail.blocks[0]),f=>f.rail.blocks[0].items[1].id='p1',f=>f.rail.blocks[0].metric='M6',
    f=>f.rail.blocks[0].items[0].valid=true,f=>f.rail.blocks[0].items[0].x='0',f=>f.rail.blocks[0].items.pop(),
    f=>f.rail.blocks[0].items[0].angle=90,f=>f.rail.blocks[1].angle=45,f=>f.rail.blocks[1].items[0].removed=true,
    f=>f.rail.blocks[1].items[0].id='u17',f=>f.rail.blocks[1].count=9,f=>delete f.rail.blocks[0].metric,
  ]) {
    const f = JSON.parse(serialize(mixed()));
    mutate(f);
    assert.throws(()=>parseProject(JSON.stringify(f)),/invalidFile|version/);
  }
});
test('AC-12 largest editable inventory can be saved even in conflict',()=>{
  let d = addBlock(mixed(),'holes');
  for (const b of d.blocks) {
    while (group(d,b.kind).items.length<maxItems) d = appendItem(d,b.kind);
    for (const item of group(d,b.kind).items)
      d = changeItem(d,b.kind,item.id,{x:'-999999.9999',y:'-999999.9999'});
  }
  assert.ok(Buffer.byteLength(serialize(d))<=byteLimit);
  assert.deepEqual(restore(d),d);
});
