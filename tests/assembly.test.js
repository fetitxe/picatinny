import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import init from 'manifold-3d';
import { blank } from '../src/rail.js';
import { defaultClamp,resolveDesign,slotCheck,splitLimit,checkClosure,closure } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { addBlock, changeGeneral, changeItem } from '../src/fixings.js';
import { parseDesign,serializeDesign } from '../src/project.js';
import { exportFile } from '../src/exports.js';
import { labels } from '../src/rail-strings.js';

const wasm = await init();
wasm.setup();
const design = (rail={},clamp={})=>({rail:{...blank(),...rail},clamp:{...defaultClamp(),...clamp}});
const model = d=>generateDesign(wasm,d);
const invalid = d=>assert.throws(()=>model(d),/dimensions/);

test('AC-01 three inventories, no dummy hardware and fixed assembly example',()=>{
  const {rail,clamp} = design();
  const cases = [[{rail},['rail']],[{clamp},['clamp_a','clamp_b']],[{rail,clamp},['rail','clamp_a','clamp_b']]];
  for (const [d,parts] of cases) assert.deepEqual(model(d).parts.map(p=>p.part),parts);
  assert.throws(()=>model({}),/invalidFile/);
  const sample = readFileSync(new URL('../public/example-assembly.json',import.meta.url),'utf8');
  assert.deepEqual(parseDesign(sample),design());
  assert.deepEqual(JSON.parse(serializeDesign(design())),JSON.parse(sample));
});

test('AC-04 one split, both exact limits, inside, outside and degenerate input',()=>{
  assert.equal(splitLimit,6.7772);
  for (const split of ['0','6.7771','6.7772','-6.7771','-6.7772']) {
    const d = design({},{split});
    const {parts:[,a,b]} = model(d);
    assert.ok(Math.abs(a.stats.max[1]-Number(split)+.3)<1e-5);
    assert.ok(Math.abs(b.stats.min[1]-Number(split)-.3)<1e-5);
    assert.ok(a.stats.euler===0 && b.stats.euler===0);
    assert.ok(a.stats.volume>0 && b.stats.volume>0);
  }
  for (const split of ['6.7773','-6.7773','18','-18','0.00001','', 'NaN']) {
    const d = design({},{split});
    assert.equal(resolveDesign(d).errors[0].field,'split');
    invalid(d);
  }
});
test('AC-04 size bounds, combined extremes and socket envelope',()=>{
  for (const [clampLength,clampWidth,clampHeight] of [['10','34.6','11'],['250','80','80']]) {
    const d = design({value:'64'},{clampLength,clampWidth,clampHeight,split:'6.7772'});
    assert.deepEqual(resolveDesign(d).errors,[]);
    const parts = model(d).parts;
    assert.equal(parts.length,3);
  }
  for (const [field,values] of Object.entries({clampLength:['9.9999','250.0001'],clampWidth:['34.5999','80.0001'],
    clampHeight:['10.9999','80.0001']})) for (const value of values) {
    const d = design({},{[field]:value});
    assert.equal(resolveDesign(d).errors[0].field,field);
    invalid(d);
  }
  const {clamp} = resolveDesign(design());
  assert.equal(checkClosure({...clamp,width:30}),false);
  assert.equal(checkClosure({...clamp,top:4}),false);
  assert.equal(checkClosure({...clamp,length:8}),false);
  assert.equal(checkClosure({...clamp,bottom:-10}),false);
});
test('AC-04 nearest admissible center, free ends, stop exclusion and no overhang',()=>{
  for (const value of ['3','5','11','63']) assert.equal(resolveDesign(design({value})).mount.x,0);
  for (const value of ['4','6','64']) assert.equal(resolveDesign(design({value})).mount.x,-5.0038);
  const short = design({value:'2',right:'free',rightLength:'10'});
  assert.equal(resolveDesign(short).mount.x,5.0038);
  const stop = design({value:'2',right:'stop',rightLength:'10'});
  assert.equal(resolveDesign(stop).errors[0].code,'noMount');
  invalid(stop);
  assert.equal(resolveDesign(design({value:'1'},{clampLength:'10.0076'})).mount.x,0);
  invalid(design({value:'1',left:'stop'},{clampLength:'10.0076'}));
  invalid(design({value:'1'}));
  for (const left of ['free','stop','none']) for (const right of ['free','stop','none']) {
    const d = design({left,right,leftLength:'4.5',rightLength:'9'});
    assert.deepEqual(resolveDesign(d).mount,{x:-5.0038,index:2});
    assert.equal(model(d).parts.length,3);
  }
});

test('AC-04/09 lateral head and strap reservations can change or prevent mounting without moving points',()=>{
  const base = {...blank(),base:'expanded',width:'50'};
  const clamp = defaultClamp();
  const rail = addBlock(base,'ties');
  const snapshot = structuredClone(rail);
  assert.equal(resolveDesign({rail,clamp}).mount.x,-15.0114);
  assert.equal(model({rail,clamp}).parts.length,3);
  const tie = changeItem(rail,'ties','p1',{x:'-15'});
  assert.equal(resolveDesign({rail:tie,clamp}).mount.x,15.0114);
  const collision = {rail:addBlock(rail,'amps'),clamp};
  assert.ok(resolveDesign(collision).errors.some(e=>e.code==='mountBlocked'));
  invalid(collision);
  const m3 = changeGeneral(addBlock(base,'holes'),'holes',{metric:'M3'});
  assert.equal(resolveDesign({rail:m3,clamp}).mount.x,-5.0038);
  const m5 = changeGeneral(m3,'holes',{metric:'M5'});
  assert.equal(resolveDesign({rail:m5,clamp}).errors[0].code,'mountBlocked');
  assert.deepEqual(rail,snapshot);
});

test('AC-11 assembled coordinates repeat after round-trip, rail bytes unchanged',()=>{
  const d = design({left:'free',base:'expanded',width:'52'},{split:'-4.1'});
  const both = model(d);
  const rail = {rail:d.rail};
  assert.deepEqual(exportFile(d,both,'rail'),exportFile(rail,model(rail),'rail'));
  const restored = parseDesign(serializeDesign(d));
  assert.deepEqual(exportFile(d,both,'assembly'),exportFile(restored,model(restored),'assembly'));
  const isolated = model({clamp:d.clamp});
  for (const [i,p] of isolated.parts.entries()) {
    const mounted = both.parts[i+1];
    assert.ok(Math.abs(p.stats.volume-mounted.stats.volume)<.001);
    assert.ok(Math.abs(p.stats.min[0]-mounted.stats.min[0]-5.0038)<.00001);
  }
});

test('M-04 Weaver reference probes, insufficient depth/width and nonstandard sections',()=>{
  assert.equal(closure.bore,4.5);
  for (const [w,h,shape,ok] of [[5.2324,2.9972,'flat',true],[4.572,2,'flat',true],[4.572,2.286,'round',true],
    [3.5,2,'flat',false],[4.572,1,'flat',false],[3.5,1.75,'round',false]]) {
    const result = slotCheck(w,h,shape);
    assert.equal(result.fits,ok);
    assert.equal(result.engagement,1);
    // Independent sampling of the entire swept arc below the datum.
    const probes = Array.from({length:36001},(_,i)=>i*Math.PI/18000).map(a=>
      [2.25*Math.cos(a),.75+2.25*Math.sin(a)]).filter(([,z])=>z<=0);
    assert.equal(probes.every(([x,z])=>shape==='round'?Math.hypot(x,z)<h:Math.abs(x)<w/2 && -z<h),ok);
  }
  assert.throws(()=>slotCheck(4.572,1,'round'));
  assert.throws(()=>slotCheck(4.572,2,'other'));
  assert.throws(()=>slotCheck(NaN,2));
});

test('AC-10 bilingual labels for dynamic fields, actions and diagnostics',()=>{
  for (const locale of Object.values(labels)) for (const key of [
    ...Object.keys(defaultClamp()),'clamp_a','clamp_b','showPiece','hidePiece','isolate',
    'noMount','mountBlocked','closureConflict','interference','archive','position','virtual',
  ]) assert.ok(locale[key],key);
});
