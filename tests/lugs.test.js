import { legacySTL } from '../scripts/legacy-stl.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import init from 'manifold-3d';
import { generateDesign } from '../src/assembly-geometry.js';
import { resolveDesign,defaultClamp,regenerateDesignBlock } from '../src/assembly.js';
import { withStop } from '../src/auxiliary.js';
import { kinds } from '../src/fixing-catalog.js';
import { addBlock,changeItem,changeSupport,changeGeneral } from '../src/fixings.js';
import { defaultLugs,automaticCenters,changeLug,lugSides,regenerateLugs } from '../src/lugs.js';
import { ticks } from '../src/reference.js';
import { newDesign,serializeDesign,parseDesign,canSaveDesign,restoreDefaults } from '../src/project.js';
import { exportFile } from '../src/exports.js';
import { examples } from '../src/generated/examples.js';
import { serializeLibrary,parseLibrary,matchesEntry } from '../src/library.js';

const wasm = await init();
wasm.setup();
const lugged = (changes={})=>({...newDesign().rail,base:'lugs',lugs:defaultLugs(),...changes});
const one = (options={},changes={})=>changeLug(changeLug(lugged(changes),'negative',{enabled:false}),'positive',options);
const model = rail=>generateDesign(wasm,{rail});
const res = rail=>resolveDesign({rail});
const roundtrip = design=>parseDesign(serializeDesign(design));
const codes = rail=>res(rail).errors.map(e=>e.code);
const hash = d=>createHash('sha256').update(legacySTL(exportFile(d,generateDesign(wasm,d)).data)).digest('hex');
const close = (x,y)=>assert(Math.abs(x-y)<.0001,x+' vs '+y);
function reject(rail,code) {
  assert(codes(rail).includes(code),JSON.stringify(res(rail).errors));
  assert.throws(()=>model(rail),/dimensions/);
}

test('P1-F material only, integrated solid, 1–4 lugs per side and asymmetric ends',()=>{
  const base = model(newDesign().rail);
  const a = model(lugged());
  assert.equal(a.parts.length,1);
  assert.equal(a.stats.euler,2);
  assert(Math.abs(a.stats.volume-base.stats.volume-4*18*16*3)<.001);
  assert.deepEqual(res(lugged()).spec.corners,[]);
  for (const side of lugSides) for (let count=1;count<=4;count++) {
    const other = side==='negative'?'positive':'negative';
    const rail = changeLug(changeLug(lugged({value:'8',left:'free',right:'stop'}),side,{count}),other,{enabled:false});
    const {spec} = res(rail);
    assert.equal(spec.base.pads.length,count);
    assert.equal(model(rail).stats.euler,2);
    close(model(rail).stats[side==='negative'?'min':'max'][1],side==='negative'?-23.8359:23.8359);
  }
  const unequal = changeLug(lugged(),'negative',{count:3,reach:'8,0001',span:'10'});
  assert.equal(res(unequal).spec.base.pads.length,5);
  close(model(unequal).stats.min[1],-15.836);
});

test('P1-F packing, flush ends, touching edges, sign, decimal and range boundaries',()=>{
  for (const [value,ok] of [['72.0499',false],['72.05',true],['72.0501',true]]) {
    const d = one({count:4},{driver:'length',value});
    if (ok) assert.equal(model(d).stats.euler,2);
    else reject(d,'lugSpace');
  }
  assert.deepEqual(automaticCenters(720500,{span:'18',count:4}),['-27.015','-9.005','9.005','27.015']);
  for (const key of ['span','reach']) {
    for (const v of ['-2','0','0.0099']) reject(one({[key]:v}),'range');
    for (const v of ['0.01','0.0101']) model(one({[key]:v}));
    for (const v of ['','-','0.00001','2e1']) {
      const rail = one({[key]:v});
      assert(!canSaveDesign({rail}));
      reject(rail,'decimal');
    }
  }
  for (const reach of ['99.9999','100']) model(one({reach}));
  reject(one({reach:'100.0001'}),'range');
  for (const span of ['60.0255','60.0256']) model(one({count:1,span}));
  reject(one({count:1,span:'60.0257'}),'range');
  for (const x of ['-21.0128','21.0128','21.0127']) model(one({count:1,centers:[x]}));
  for (const x of ['21.0129','-21.0129','21.0228']) reject(one({count:1,centers:[x]}),'range');
  for (const x of ['9','9.0099']) reject(one({centers:['-9',x]}),'lugOverlap');
  model(one({centers:['-9','9.01']}));
  reject(one({enabled:false}),'lugEmpty');
});

test('P1-F fixed point spacing near the packing limit never crosses the guard',()=>{
  for (let count=1;count<=4;count++) for (let span=200100;span<=200200;span++) for (let j=0;j<20;j++) {
    const length = count*span+(count+1)*100+j;
    const xs = automaticCenters(length,{span:String(span/10000),count}).map(ticks);
    const fits = 2*(Math.floor((length-span)/2)-100)>=(count-1)*(span+100);
    assert.equal(xs.length,fits?count:0);
    for (const [i,x] of xs.entries()) {
      assert(2*Math.abs(x)+span+200<=length);
      if (i) assert(x-xs[i-1]>=span+100);
    }
  }
});

test('P1-F all nine P0 families, complete footprints, open gap and profile reservation',()=>{
  for (const kind of kinds) {
    const rail = addBlock(lugged({thickness:'7'}),kind);
    const built = model(rail);
    const p = res(rail).spec.cuts[0];
    const bad = changeItem(rail,kind,'p1',{x:'0'});
    reject(bad,'lugFootprint');
    assert.throws(()=>exportFile({rail:bad},built),/dimensions/);
    const edge = -6.0114;
    const partial = changeItem(rail,kind,'p1',{x:String(Math.round((edge-p.dx/2)*10000)/10000)});
    reject(partial,'lugFootprint');
    reject(changeItem(rail,kind,'p1',{y:'10'}),'profileConflict');
  }
  for (const x of ['-9.5215','-9.5214']) model(changeItem(addBlock(lugged(),'holes'),'holes','p1',{x}));
  reject(changeItem(addBlock(lugged(),'holes'),'holes','p1',{x:'-9.5213'}),'lugFootprint');
  const near = changeItem(addBlock(lugged(),'holes'),'holes','p1',{x:'-9.5214'});
  assert(res(near).warnings.some(w=>w.code==='nearEdge'));
});

test('P1-F auto placement balances unequal sides and can fit a pair on a single lug',()=>{
  const rail = addBlock(one({count:1}),'holes');
  assert.deepEqual(res(rail).spec.cuts.map(p=>p.x),[-4.5,4.5]);
  model(rail);
  for (const side of lugSides) {
    const start = changeLug(lugged({value:'8'}),side,{count:1});
    const other = side==='positive'?'negative':'positive';
    const unequal = addBlock(changeLug(start,other,{count:4}),'holes');
    assert.deepEqual(res(unequal).spec.cuts.map(p=>Math.sign(p.y)),[1,-1]);
    model(unequal);
  }
});

test('P1-F manual centres survive contour edits, same outer width and temporary base changes',()=>{
  const original = addBlock(lugged(),'holes');
  const manual = changeItem(original,'holes','p1',{x:'-14.9'});
  const changed = changeSupport(manual,changeLug(manual,'positive',{count:1,centers:['8']}));
  assert.deepEqual(changed.blocks,manual.blocks);
  assert.equal(res(original).spec.base.width,res(changed).spec.base.width);
  reject(changed,'lugFootprint');
  const auto = changeSupport(original,changeLug(original,'positive',{count:1,centers:['8']}));
  assert.notDeepEqual(auto.blocks,original.blocks);
  model(auto);
  const off = changeSupport(changed,{...changed,base:'expanded',width:'50'});
  model(off);
  const reloaded = roundtrip({rail:off}).rail;
  assert.deepEqual(reloaded.lugs,changed.lugs);
  assert.deepEqual(reloaded.blocks,manual.blocks);
  reject(changeSupport(reloaded,{...reloaded,base:'lugs'}),'lugFootprint');
  const shortened = changeSupport(changed,{...changed,value:'1'});
  assert.deepEqual(shortened.lugs,changed.lugs);
  reject(shortened,'range');
  const other = changeLug(changed,'positive',{enabled:false});
  assert.deepEqual(roundtrip({rail:other}).rail.lugs,other.lugs);
  reject(other,'lugFootprint');
});

test('P1-F regenerate one side, preserve manual opposite row and fixed groups, reject impossible reset',()=>{
  const d = changeLug(changeLug(lugged(),'positive',{centers:['-18','14']}),'negative',{centers:['-15','15']});
  const manual = changeItem(addBlock(d,'holes'),'holes','p1',{x:'-17'});
  const conflict = changeLug(manual,'positive',{count:3});
  const snapshot = serializeDesign({rail:conflict});
  reject(conflict,'lugCount');
  const {candidate} = regenerateLugs(conflict,'positive',600456);
  assert.equal(serializeDesign({rail:conflict}),snapshot);
  assert.deepEqual(candidate.lugs.negative,d.lugs.negative);
  assert.equal(candidate.lugs.positive.centers,null);
  assert.equal(candidate.lugs.positive.count,3);
  assert.deepEqual(candidate.blocks,manual.blocks);
  assert.deepEqual(res(candidate).spec.base.pads,res(changeLug(candidate,'positive',{...defaultLugs().positive,count:3})).spec.base.pads);
  model(candidate);
  const blocked = changeLug(manual,'positive',{count:4});
  const copy = structuredClone(blocked);
  assert.deepEqual(regenerateLugs(blocked,'positive',600456),{error:'lugSpace'});
  assert.deepEqual(blocked,copy);
});

test('P1-F two custom groups, interrupted lateral nut access, independent regeneration',()=>{
  const clean = addBlock(addBlock(lugged({thickness:'7'}),'nuts'),'straps');
  const moved = changeItem(clean,'straps','p1',{x:'-15',y:'22'});
  reject(moved,'collision');
  const d = changeItem(changeItem(clean,'straps','p1',{x:'0'}),'nuts','p1',{x:'0'});
  const loaded = roundtrip({rail:d});
  assert.equal(codes(loaded.rail).filter(code=>code==='lugFootprint').length,2);
  const first = regenerateDesignBlock(loaded,'rail','nuts').candidate;
  assert.deepEqual(first.blocks[1],d.blocks[1]);
  reject(first,'lugFootprint');
  const last = regenerateDesignBlock({rail:first},'rail','straps').candidate;
  assert.deepEqual(last,clean);
  model(last);
  const narrow = changeLug(changeLug(d,'negative',{span:'4'}),'positive',{span:'4'});
  assert.equal(regenerateDesignBlock({rail:narrow},'rail','nuts').error,'noSpace');
  assert.deepEqual(narrow.blocks,d.blocks);
});

test('P1-F AMPS, combined stops and clamp, thin material and rotated slots',()=>{
  const rail = addBlock(lugged(),'amps');
  assert.equal(res(rail).spec.cuts.length,4);
  const d = withStop(withStop({rail,clamp:defaultClamp()},'left',true),'right',true);
  assert.deepEqual(resolveDesign(d).errors.map(e=>e.code),['mountBlocked','stopAccess','stopAccess']);
  const clear = {...d,rail:changeGeneral(rail,'amps',{metric:'M3'})};
  assert.deepEqual(generateDesign(wasm,roundtrip(clear)).parts.map(p=>p.part),
    ['rail','clamp_a','clamp_b','stop_left','stop_right']);
  reject(addBlock(lugged(),'nuts'),'seatDepth');
  model(changeGeneral(addBlock(lugged(),'slots'),'slots',{angle:90}));
  reject(changeGeneral(addBlock(lugged(),'slots'),'slots',{travel:'20'}),'noSpace');
  const band = changeItem(addBlock(lugged(),'ties'),'ties','p1',{x:'-21',y:'20'});
  assert(resolveDesign(withStop({rail:band},'left',true)).errors.some(e=>e.code==='stopAccess'));
});

test('P1-F v21 round trip, earlier projects, optional stops and strict schema',()=>{
  for (const text of Object.values(examples)) {
    const prior = parseDesign(text);
    const d = {...prior,rail:{...prior.rail,base:'lugs',lugs:defaultLugs()}};
    const stored = JSON.parse(serializeDesign(d));
    assert.equal(stored.schema,21);
    assert.equal(stored.rail.base,'lugs');
    assert.deepEqual(roundtrip(d),d);
  }
  const design = withStop({rail:one({centers:['-14,3','15']})},'right',true);
  const stored = JSON.parse(serializeDesign(design));
  const [record] = parseLibrary(serializeLibrary([{id:'lugs',title:'Camera',tags:[],project:stored}]));
  assert(matchesEntry(record,'','aux') && matchesEntry(record,'','rail'));
  assert.equal(record.project.rail.lugs.positive.centers[0],'-14.3');
  assert.equal(JSON.parse(serializeDesign(restoreDefaults(design))).schema,21);
  for (const change of [f=>f.schema=7,f=>f.rules='unknown',f=>f.unit='in',f=>f.active=0,
    f=>f.hidden=0,f=>f.support=stored,f=>delete f.rail.lugs,f=>f.auxiliaries=[],
    f=>f.rail.lugs.negative.enabled=1,f=>f.rail.lugs.other=true,f=>f.rail.lugs.negative.span=12,
    f=>f.rail.lugs.negative.centers=[],f=>f.rail.lugs.negative.centers=['1,2'],f=>f.rail.lugs.negative.reach='',
    f=>f.rail.lugs.positive.count=5,f=>f.rail.lugs.positive.count=0,f=>f.rail.lugs.positive.extra=1]) {
    const file = structuredClone(stored);
    change(file);
    assert.throws(()=>parseDesign(JSON.stringify(file)),/version|invalidFile/);
  }
});

test('P1-G preserve the v6 lugged Rail and five-piece example from 255ff87',()=>{
  const rail = lugged();
  const assembly = {rail:changeGeneral(addBlock(rail,'amps'),'amps',{metric:'M3'}),
    clamp:{...defaultClamp(),adjustment:null}};
  const design = withStop(withStop(assembly,'right',true),'left',true);
  assert.equal(hash(roundtrip({rail})),'374e4d92b8a90476094eec6283bf88d3288dc066c4b2c32ea88bf2c5a2393a9c');
  assert.equal(hash(roundtrip(design)),'bd74a5904331aa5c936301393367bd5ba87e38745dc8728ff7d0bc695a732ad4');
});

test('P1-F exact historical binary exports for v1–v5 from d77c4e6',()=>{
  const support = {...newDesign(),clamp:{...defaultClamp(),adjustment:null}};
  const stops = withStop(withStop(support,'left',true),'right',true);
  const hashes = [...Object.values(examples).map(text=>hash(parseDesign(text))),hash(stops)];
  assert.deepEqual(hashes,[
    '726241ea00ba33f123969bc34a1d7d0b4d681f1f815459c066a87c7111b36f1a',
    '725a205d80c070fd9675de397be02a1718d106c67bcd0bf9ab3329125c4a5cb2',
    '76ae3b06c1339550c0fcdb1e130abafeba1b63d61695b5a71b1a4891eb2106e4',
    'c1fa9829a0fe87c09979670db7e00dd4bc687f001bf61fcb84ac9b1be4635665',
    '54e38f6367f4741cba1358690254734a766736ff49e93200a8db56ffd46d6f2d',
  ]);
});
