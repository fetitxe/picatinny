import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newDesign,parseDesign,serializeDesign } from '../src/project.js';
import { createBlock } from '../src/fixing-catalog.js';
import { addBlock,changeItem,changeGeneral,changeSupport,appendItem } from '../src/fixings.js';
import { resolveDesign,defaultClamp,regenerateDesignBlock,axialReport,closure } from '../src/assembly.js';
import { axialIssue,pinGap,blocksPin } from '../src/axial.js';
import { withStop } from '../src/auxiliary.js';
import { tubeDefaults } from '../src/tube.js';
import { defaultLugs } from '../src/lugs.js';
import { offer } from '../src/availability.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { defaultZones } from '../src/zones.js';

const base = newDesign().rail;
const clamp = defaultClamp();
const block = createBlock('axial');
const drill = (options={},body=base)=>addBlock(body,{...block,...options});
const move = (r,x,id='p1')=>changeItem(r,'axial',id,{x:String(x)});
const codes = d=>resolveDesign(d).errors.map(p=>p.code);
const roundTrip = d=>parseDesign(serializeDesign(d));
const both = design=>withStop(withStop(design,'left',true),'right',true);

test('P2.1c · two independent heights, floor coverage and full M4 travel',()=>{
  for (const metric of ['M3','M4']) for (const datum of ['floor','crest']) {
    const rail = drill({metric,datum,count:2});
    const {spec} = resolveDesign({rail});
    assert.deepEqual(spec.cuts.map(p=>p.x),[-25.019,25.019]);
    for (const p of spec.cuts) {
      assert.equal(p.y,0);
      assert(Math.abs(pinGap(p,p.x,closure)-(datum==='floor'?1.6972:-1.3))<1e-8);
      assert(Math.abs(pinGap(p,p.x,{...closure,bore:4})-(datum==='floor'?1.9472:-1.05))<1e-8);
      assert.equal(axialIssue(spec,p),undefined);
      for (const limit of [{seat:-2.9972},{seat:-12.3218},{radius:p.headRadius},{headTop:0}])
        assert.equal(axialIssue(spec,{...p,...limit}),'axialSeat');
    }
    const design = both({rail,clamp});
    assert.deepEqual(codes(design),datum==='floor'?[]:['axialStop','axialStop']);
    assert.deepEqual(axialReport(design).stops,datum==='floor'?[[1],[6]]:[[],[]]);
    assert.deepEqual(roundTrip(design),design);
  }
});

test('P2.1c · closest station, extreme pair, explicit regeneration and real closure offset',()=>{
  const from = both({rail:base,clamp});
  for (const count of [1,2]) {
    const input = {...block,datum:'crest',count};
    const {state,candidate} = offer(from,'rail',input);
    assert.equal(state,'ready');
    const design = {...from,rail:candidate};
    assert.deepEqual(codes(design),[]);
    assert.deepEqual(candidate.blocks[0].items.map(i=>i.x),count===1?['-5.0038']:['-15.0114','15.0114']);
    assert.deepEqual(axialReport(design).mounts,count===1?[4]:[3,4]);
    assert.deepEqual(regenerateDesignBlock(design,'rail','axial').candidate,candidate);
  }
  const rail = drill({datum:'crest'});
  const segmented = {rail,clamp:{...clamp,zones:defaultZones()}};
  const {mount}=resolveDesign(segmented);
  assert(mount.slot!==mount.x);
  assert.notEqual(mount.slot,-5.0038);
  assert(axialReport(segmented).mounts.includes(mount.index+1));
  assert.deepEqual(axialReport({rail}).openings,[{id:'p1',touched:[3],blocked:[3]}]);
});

test('P2.1c · between grooves, both high heads, no remaining station, one groove and no growth',()=>{
  for (const metric of ['M3','M4']) {
    const rail=move(drill({metric,datum:'crest'}),0);
    const {openings}=axialReport({rail});
    assert.deepEqual(openings[0].touched,[3,4]);
    assert.deepEqual(openings[0].blocked,metric==='M3'?[]:[3,4]);
  }
  const rail=drill({datum:'crest',count:2},{...base,value:'2'});
  const short = {...clamp,clampLength:'10'};
  const d={rail,clamp:short};
  assert.deepEqual(codes(d),['axialMount']);
  assert.deepEqual(axialReport(d).mounts,[]);
  assert.throws(()=>generateDesign(null,d),/dimensions/);
  assert.deepEqual(roundTrip(d),d);
  assert.deepEqual(codes({...d,rail:changeGeneral(rail,'axial',{datum:'floor'})}),[]);
  const one={...base,value:'1'};
  assert.equal(offer({rail:one},'rail',{...block,count:2}).state,'dimension');
  assert.deepEqual(codes({rail:drill({count:2},one)}),['noSpace']);
  assert.equal(offer({rail:{...one,driver:'length',value:'19'}},'rail',{...block,count:2}).state,'ready');
  assert.deepEqual(codes(both({rail:drill({},one)})),['stopShared','stopShared']);
});

test('P2.1c · base eligibility, no silent replacement or loss of manual X, tangency and edge',()=>{
  const rail = move(drill(),0);
  assert.equal(offer({rail},'rail',block).candidate.blocks[1].id,'axial-2');
  assert.equal(offer({clamp},'clamp',block).code,'axialBase');
  for (const change of [{base:'expanded'},{base:'lugs',lugs:defaultLugs()},{tube:tubeDefaults()}]) {
    const proposed=offer({rail:{...base,...change}},'rail',block);
    assert.equal(change.tube?proposed.code:proposed.state,change.tube?'axialBase':'ready');
    const next = changeSupport(rail,{...rail,...change});
    assert.deepEqual(codes({rail:next}),change.tube?['axialBase']:[]);
    assert.deepEqual(roundTrip({rail:next}).rail.blocks,rail.blocks);
    assert.deepEqual(changeSupport(next,rail),rail);
  }
  assert.deepEqual(codes({rail:move(rail,1.3124)}),['axialTangent']);
  assert.deepEqual(codes({rail:move(rail,1.3224)}),[]);
  assert(codes({rail:move(rail,28)}).includes('edgeConflict'));
  const two = changeGeneral(rail,'axial',{count:2,datum:'crest',metric:'M3'});
  assert.deepEqual(two.blocks[0].items,rail.blocks[0].items);
  assert.deepEqual(codes({rail:two}),['inventory']);
  const pair = appendItem(two,'axial');
  assert.equal(appendItem(pair,'axial').blocks[0].items.length,3);
  assert(codes({rail:move(pair,0,'u1')}).includes('collision'));
  const other = addBlock({...base,thickness:'7'},'magnet');
  const mixed = drill({},other);
  const updated = regenerateDesignBlock({rail:mixed},'rail','axial').candidate;
  assert.deepEqual(updated.blocks[0],other.blocks[0]);
  assert.deepEqual(codes({rail:updated}),[]);
});

test('P2.1c · v23 rejects invented seats, duplicate IDs, M6, changes of axis, Clamp and stale header',()=>{
  const d = {rail:drill(),clamp};
  const raw = JSON.parse(serializeDesign(d));
  assert.equal(raw.schema,23);
  assert.deepEqual(roundTrip(d),d);
  for (const mutate of [
    b=>b.metric='M6',b=>b.count=9,b=>b.kind='countersink',b=>b.datum='high',b=>b.items[0].y='1',
    b=>b.items[0].angle=90,(b,f)=>f.rail.blocks.push(b),(b,f)=>f.clamp.blocks=[b],
    (b,f)=>Object.assign(f,{schema:13,rules:'project-2'}),
  ]) {
    const f=structuredClone(raw);
    mutate(f.rail.blocks[0],f);
    assert.throws(()=>parseDesign(JSON.stringify(f)),/invalidFile/);
  }
  assert.throws(()=>changeItem(d.rail,'axial','p1',{y:'1'}),/invalidFile/);
  const old = parseDesign(readFileSync('tests/fixtures/p2-1b.json','utf8'));
  assert.deepEqual(roundTrip(old),old);
});

test('P2.1c · exact numerical guards, adjacent ticks, mirror and surplus',()=>{
  const rail=drill();
  const {spec}=resolveDesign({rail});
  for (const sign of [-1,1]) {
    const at = (x,r=rail,id='p1')=>move(r,(sign*x).toFixed(4),id);
    const edge = spec.length/2-3.7-.01;
    for (const tick of [-.0001,0,.0001]) {
      assert.equal(codes({rail:at(edge+tick)}).includes('edgeConflict'),tick>0);
      assert.equal(codes({rail:at(1.3224+tick)}).includes('axialTangent'),tick<0);
      const two=move(drill({count:2}),0);
      assert.equal(codes({rail:at(7.41+tick,two,'p2')}).includes('collision'),tick<0);
      const p=resolveDesign({rail:drill({datum:'crest'})}).spec.cuts[0];
      const threshold=3.5+Math.sqrt(2.26**2-.95**2);
      assert.equal(blocksPin(p,p.x+sign*(threshold+tick),closure),tick<0);
    }
  }
  const short=drill({count:2},{...base,driver:'length',value:'19'});
  assert.deepEqual(codes({rail:short}),[]);
  assert.deepEqual(codes({rail:move(move(short,-4,'p1'),4,'p2')}),[]);
});
