import { legacySTL } from '../scripts/legacy-stl.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import init from 'manifold-3d';
import { generateDesign } from '../src/assembly-geometry.js';
import { exportFile } from '../src/exports.js';
import { parseDesign,serializeDesign,newDesign } from '../src/project.js';
import { defaultClamp,resolveDesign,regenerateDesignBlock } from '../src/assembly.js';
import { offer } from '../src/availability.js';
import { clearPending } from '../src/tripart.js';
import { addBlock,moveBlock,removeBlock,changeItem,changeGeneral,changeSupport,switchLayout,appendItem } from '../src/fixings.js';
import { createBlock,faceKinds,kinds,circular,maxBlocks,pattern } from '../src/fixing-catalog.js';
import { defaultZones } from '../src/zones.js';
import { withStop } from '../src/auxiliary.js';
import { defaultLugs } from '../src/lugs.js';
import { tubeDefaults } from '../src/tube.js';

const {rail:base} = newDesign();
const wide = {...base,base:'expanded',width:'104',thickness:'17',value:'24'};
const lugs = {...base,base:'lugs',lugs:defaultLugs()};
const tube = tubeDefaults();
const upper = {...defaultClamp(),clampWidth:'76',clampHeight:'27',clampLength:'100',adjustment:null};
const check = (rail,kind)=>offer({rail},'rail',createBlock(kind));
const group = (d,id)=>d.blocks.find(b=>b.id===id);
const file = d=>JSON.parse(serializeDesign(d));
const reload = d=>parseDesign(serializeDesign(d));
const errors = d=>resolveDesign(d).errors;

test('P2.1b · P2-A five bases × twelve variants, automatic proposals are executable and isolated',()=>{
  for (const [rail,count] of [[base,1],[lugs,7],[{...base,tube},0],[wide,12],[{...wide,tube:{...tube,band:true}},11]]) {
    let ready = 0;
    const before = structuredClone(rail);
    for (const k of [...kinds,...faceKinds]) {
      const result = check(rail,k);
      if (result.state==='ready') {
        ready++;
        const {blocks,...support} = result.candidate;
        assert.deepEqual(support,rail);
        assert.equal(blocks.length,1);
        assert.deepEqual(errors(reload({rail:result.candidate})),[],k);
      } else assert(!result.candidate);
    }
    assert.equal(ready,count);
    assert.deepEqual(rail,before);
  }
});

test('P2.1b · necessary dimensions, wings, lugs, tube projection, roof, angles and reserved positions',()=>{
  assert.equal(check(base,'holes').code,'needWings');
  assert.equal(check({...base,tube},'tape').code,'needFlat');
  assert.deepEqual(check(base,'magnet'),{state:'dimension',field:'thickness',min:4.2});
  const thin = {...wide,thickness:'4.2099'};
  assert.equal(check(thin,'counterbore').min,4.21);
  assert.equal(check({...thin,thickness:'4.21'},'counterbore').state,'ready');
  const narrow = {...wide,width:'26'};
  const min = check(narrow,'holes').min;
  assert.equal(check({...wide,width:String(min)},'holes').state,'ready');
  assert.equal(check({...wide,width:(min-.0001).toFixed(4)},'holes').field,'width');
  const one = {...wide,independent:true,negative:'24',positive:'0'};
  assert.equal(check(one,'holes').state,'ready');
  assert.equal(check(one,'amps').field,'positive');
  const single = structuredClone(lugs);
  single.lugs.negative.enabled=false;
  assert.equal(check(single,'amps').code,'patternSides');
  single.lugs.positive.reach='5';
  assert.equal(check(single,'holes').field,'lug-positive-reach');
  assert.equal(check({...wide,tube},'amps').code,'patternStrip');
  assert.equal(check(addBlock(wide,'amps'),'amps').code,'patternReserved');
  const roof = offer({clamp:{...upper,clampHeight:'18'}},'clamp',createBlock('pinlock'));
  assert.deepEqual(roof,{state:'dimension',field:'clampHeight',min:22.4});
  const clamp = defaultClamp();
  const segmented = {...clamp,zones:defaultZones()};
  assert.equal(offer({clamp:segmented},'clamp',createBlock('slots')).field,'zoneSpan');
  assert.equal(offer({clamp:segmented},'clamp',{...createBlock('slots'),travel:'2'}).state,'ready');
  assert.equal(offer({rail:base},'rail',{...createBlock('tape'),span:''}).code,'decimal');
  assert.equal(offer({clamp},'clamp',createBlock('nuts')).field,'clampWidth');
});

test('P2.1b · search failure allows a manual correction, no invalid export or silent reallocation',()=>{
  const short = {...wide,value:'1',width:'36'};
  const first = addBlock(short,'holes');
  const {candidate,state} = check(first,'holes');
  assert.equal(state,'manual');
  assert.deepEqual(group(candidate,'holes'),first.blocks[0]);
  assert.equal(errors({rail:candidate})[0].block,'holes-2');
  const edited = appendItem(candidate,'holes-2');
  assert.equal(group(edited,'holes-2').mode,'manual');
  assert.deepEqual(group(edited,'holes'),first.blocks[0]);
  assert.equal(regenerateDesignBlock({rail:edited},'rail','holes-2').error,'noSpace');
  assert.deepEqual(reload({rail:edited}).rail.blocks,edited.blocks);
});

test('P2.1b · same point ID, two groups, collision, restore only one, reorder and remove',()=>{
  const both = addBlock(addBlock(wide,'holes'),'holes');
  const [a,b] = both.blocks;
  const p = a.items[0];
  const manual = changeItem(both,b.id,p.id,{x:p.x,y:p.y});
  const collision = errors({rail:manual}).find(e=>e.code==='collision');
  assert.equal(collision.block,b.id);
  assert.equal(collision.otherBlock,a.id);
  assert.equal(collision.id,collision.otherId);
  assert.equal(collision.field,'holes-2-p1-x');
  const reversed = moveBlock(manual,b.id,-1);
  assert.deepEqual(reload({rail:reversed}).rail.blocks,reversed.blocks);
  const conflict = changeSupport(reversed,{...reversed,base:'minimal'});
  assert.deepEqual(conflict.blocks[0],reversed.blocks[0]);
  assert(errors({rail:conflict}).some(e=>e.block===b.id));
  const {candidate} = regenerateDesignBlock({rail:reversed},'rail',b.id);
  assert.deepEqual(candidate.blocks,[b,a]);
  assert.deepEqual(removeBlock(candidate,b.id).blocks,[a]);
  assert.deepEqual(errors({rail:candidate}),[]);
});

test('P2.1b · AMPS belongs to circular variants, changing a manual pattern preserves points',()=>{
  for (const kind of circular) {
    const b = {...createBlock('amps'),kind,angle:90};
    const {candidate} = offer({rail:wide},'rail',b);
    const rail = reload({rail:candidate}).rail;
    assert.deepEqual(rail.blocks[0].items.map(i=>[Number(i.x),Number(i.y)]),pattern(90));
    const hand = changeItem(rail,'amps','p1',{removed:true});
    const free = changeGeneral(hand,'amps',{kind:'counterbore',pattern:null});
    assert.deepEqual(free.blocks[0].items,hand.blocks[0].items);
    assert(!('pattern' in free.blocks[0] || 'angle' in free.blocks[0]));
    assert.equal(file({rail:free}).rail.blocks[0].id,'amps');
    const changed = changeGeneral(free,'amps',{pattern:'amps'});
    assert.deepEqual(changed.blocks[0].items,hand.blocks[0].items);
    assert(errors({rail:changed}).some(e=>e.code==='inventory'));
  }
  assert.throws(()=>changeGeneral(addBlock(wide,'slots'),'slots',{pattern:'amps'}));
});

test('P2.1b · band dimensions and preset limits remain independent after conversion',()=>{
  const legacy = JSON.parse(readFileSync('tests/fixtures/p2-1a.json'))[1].project;
  const {rail} = parseDesign(JSON.stringify(legacy));
  assert.deepEqual(rail.blocks.slice(0,2).map(b=>[b.id,b.kind,b.preset,b.span,b.gap]),
    [['ties','band','t50r','5.2','1.8'],['straps','band','custom','13','2']]);
  const small = changeGeneral(rail,'straps',{span:'4'});
  assert.deepEqual(errors({rail:small}),[]);
  const linked = changeGeneral(small,'straps',{preset:'t50r'});
  assert.equal(errors({rail:linked})[0].field,'straps-span');
  assert.deepEqual(linked.blocks[0],rail.blocks[0]);
  assert.deepEqual(file({rail:linked}).rail.blocks,linked.blocks);
});

test('P2.1b · two pending face changes with identical p1 remain independently addressable',()=>{
  let clamp = addBlock(addBlock(upper,'magnet'),'magnet');
  for (const {id} of clamp.blocks) clamp = changeItem(clamp,id,'p1',{y:'3'});
  clamp = switchLayout(clamp,true);
  const pending = clamp.tripart.pending;
  assert.deepEqual(pending.map(p=>p.block),['magnet','magnet-2']);
  const reversed = reload({clamp:moveBlock(clamp,'magnet',1)}).clamp;
  for (const next of [clearPending(reversed,'magnet','p1'),removeBlock(reversed,'magnet'),
    regenerateDesignBlock({clamp:reversed},'clamp','magnet').candidate]) {
    assert.deepEqual(next.tripart.pending,[pending[1]]);
    assert.deepEqual(group(next,'magnet-2'),group(clamp,'magnet-2'));
  }
  const broken = file({clamp});
  broken.clamp.tripart.pending[0].block='missing';
  assert.throws(()=>parseDesign(JSON.stringify(broken)));
});

test('P2.1b · duplicate, malformed and stale identifiers and pattern invariants fail closed',()=>{
  let rail = addBlock(addBlock(wide,'holes'),'holes');
  for (const mutate of [b=>b.id='holes',b=>b.id='__proto__',b=>b.id='holes-p1-x',
    b=>delete b.id,b=>b.items[1].id='p1',b=>b.pattern='amps',b=>b.preset='custom']) {
    const raw = file({rail});
    mutate(raw.rail.blocks[1]);
    assert.throws(()=>parseDesign(JSON.stringify(raw)));
  }
  const old = JSON.parse(readFileSync('tests/fixtures/p2-1a.json'))[1].project;
  old.rail.blocks.push(old.rail.blocks[0]);
  assert.throws(()=>parseDesign(JSON.stringify(old)));
  while (rail.blocks.length<maxBlocks) rail = addBlock(rail,'holes');
  assert.equal(check(rail,'ties').code,'groupLimit');
  assert.throws(()=>addBlock(rail,'holes'),/groupLimit/);
  assert.deepEqual(reload({rail}).rail.blocks,rail.blocks);
});

// The geometry part of the P2-A report from P1 (e9c34af). Re-run its
// probes without depending on the lab-only intermediate format.
test('P2-B · replay P1 gallery, all 60 diagnostics, generated volumes and seven central probes',async()=>{
  const {gallery,probes,center} = JSON.parse(readFileSync('tests/fixtures/p2-a-geometry.json'));
  const wasm = await init();
  wasm.setup();
  for (const [name,{ids,hash}] of Object.entries(gallery)) {
    const d = parseDesign(readFileSync('public/example-'+name+'.json','utf8'));
    assert.deepEqual(resolveDesign(d).inventory.parts.map(p=>p.id),ids);
    const bytes = exportFile(d,generateDesign(wasm,d)).data;
    assert.equal(createHash('sha256').update(legacySTL(bytes)).digest('hex'),hash);
  }
  const bases = {minimal:base,lugs,expanded:wide,tube:{...base,tube},wings:{...wide,tube}};
  for (const [name,rail] of Object.entries(bases)) for (const k of [...kinds,...faceKinds]) {
    const d = {rail:addBlock(rail,k)};
    assert.deepEqual(errors(d).map(e=>e.code),probes[name][k],name+' '+k);
    const proposed = check(rail,k);
    assert.equal(proposed.state==='ready',!probes[name][k].length);
    if (proposed.candidate && proposed.state==='ready') {
      assert.deepEqual(proposed.candidate,d.rail);
      assert(generateDesign(wasm,d).stats.volume>0);
    }
  }
  const clamp = switchLayout({...defaultClamp(),adjustment:null,clampLength:'60',clampHeight:'27'},true);
  const original = generateDesign(wasm,{clamp});
  for (const [kind,codes] of Object.entries(center)) {
    const p = {id:'p1',x:'10',y:'0',removed:false,angle:0};
    const block = {...createBlock(kind),count:1,items:[p],mode:'manual'};
    const d = reload({clamp:{...clamp,blocks:[block]}});
    assert.deepEqual(errors(d).map(e=>e.code),codes,kind);
    if (codes.length) continue;
    for (const [i,part] of generateDesign(wasm,d).parts.entries())
      assert.equal(part.stats.volume<original.parts[i].stats.volume-.001,i===1);
  }
});

test('P2.1b · same width, different material, both sides, stops and mounted clamp affect the actual proposal',()=>{
  for (const side of ['negative','positive']) {
    const shifted = structuredClone(lugs);
    shifted.lugs[side].centers=['-10','10'];
    assert.equal(resolveDesign({rail:lugs}).spec.base.width,resolveDesign({rail:shifted}).spec.base.width);
    assert.equal(check(lugs,'amps').state,'ready');
    assert.equal(check(shifted,'amps').code,'patternReserved');
    const offset = {...wide,independent:true,negative:'24',positive:'24',[side]:'0'};
    assert.equal(check(offset,'amps').field,side);
    const narrow = {...offset,[side]:'100'};
    assert.equal(check(narrow,'holes').state,'ready');
    assert.equal(check({...narrow,[side]:'100.0001'},'holes').code,'checkInputs');
  }
  const short = {...wide,width:'46',value:'2',thickness:'9'};
  const withClamp = {...short,value:'3'};
  for (const design of [withStop({rail:short},'left',true),withStop({rail:short},'right',true),
      {rail:withClamp,clamp:defaultClamp()}]) {
    const {candidate} = offer(design,'rail',createBlock('ties'));
    assert.notDeepEqual(candidate.blocks,addBlock(design.rail,'ties').blocks);
    assert.deepEqual(errors({...design,rail:candidate}),[]);
  }
});

test('P2.1b · maximum repeated groups and pending references remain portable without truncation',()=>{
  const mm = '-999999.9999';
  const blocks = Array.from({length:maxBlocks},(_,i)=>({
    ...createBlock('tape'),id:'counterbore-'+(i+1),span:mm,mode:'manual',
    items:Array.from({length:16},(_,j)=>({id:'u'+(j+1),x:mm,y:mm,angle:90,removed:j>0})),
  }));
  const pending = blocks.flatMap(b=>b.items.map(i=>({block:b.id,id:i.id,side:-1})));
  assert.equal(pending.length,192);
  const d = {rail:{...wide,blocks},clamp:{...upper,blocks,tripart:{active:true,pending}}};
  const saved = serializeDesign(d);
  assert(Buffer.byteLength(saved)<=65536);
  assert.deepEqual(parseDesign(saved).clamp.tripart.pending,pending);
  assert.equal(serializeDesign(parseDesign(saved)),saved);
});
