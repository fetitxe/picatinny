import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import init from 'manifold-3d';
import { defaultClamp,resolveDesign,regenerateDesignBlock } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { withStop } from '../src/auxiliary.js';
import { faceKinds,faceShape } from '../src/face-catalog.js';
import { createBlock,kinds } from '../src/fixing-catalog.js';
import { addBlock,removeBlock,changeItem,changeGeneral,changeSupport } from '../src/fixings.js';
import { defaultLugs } from '../src/lugs.js';
import { newDesign,serializeDesign,parseDesign,byteLimit,canSaveDesign } from '../src/project.js';
import { serializeLibrary,parseLibrary } from '../src/library.js';
import { examples } from '../src/generated/examples.js';

const wasm = await init();
wasm.setup();
const rail = {...newDesign().rail,thickness:'17',base:'expanded',width:'64',value:'12'};
const clamp = {...defaultClamp(),adjustment:null,clampHeight:'27',clampWidth:'64',clampLength:'78'};
const add = (support,keys)=>keys.reduce(addBlock,support);
const codes = d=>resolveDesign(d).errors.map(e=>e.code);
const run = d=>generateDesign(wasm,d);
const file = d=>JSON.parse(serializeDesign(d));
const read = f=>parseDesign(JSON.stringify(f));
const move = (body,k,x,y)=>changeItem(body,k,'p1',{x:String(x),y:String(y)});
function reject(d,code) {
  assert(codes(d).includes(code),JSON.stringify(resolveDesign(d).errors));
  assert.throws(()=>run(d),/dimensions/);
}
function ok(d) {
  assert.deepEqual(codes(d),[]);
  assert(run(d).stats.volume>0);
}

test('P1-G controlled tape dimensions, both orientations, decimal input and exact end margins',()=>{
  const base = addBlock(newDesign().rail,'tape');
  const draft = span=>({rail:changeGeneral(base,'tape',{span})});
  for (const span of ['','1e2','+1','0.00100']) reject(draft(span),'decimal');
  for (const span of ['-1','0','0.0099']) reject(draft(span),'tapeLength');
  for (const span of ['0.01','0.0101','60,0255','60.0256']) ok(draft(span));
  reject(draft('60.0257'),'faceSpace');
  assert.equal(file(draft('30,25')).rail.blocks[0].span,'30.25');
  const turned = changeGeneral(addBlock(rail,'tape'),'tape',{angle:90});
  const p = resolveDesign({rail:turned}).spec.cuts[0];
  assert.deepEqual([p.dx,p.dy,p.openings[0].depth],[6.2,15,.3]);
  ok({rail:turned});
  reject({rail:changeGeneral(base,'tape',{angle:90})},'faceSpace');
  const extended = {...base,right:'free',rightLength:'10'};
  reject({rail:move(extended,'tape',16,0)},'edgeConflict');
});

test('P1-G floor guard on the rail, ±0.0001 mm for each family and no implicit widening',()=>{
  for (const [kind,min] of [['tape',1.3],['magnet',4.2],['pinlock',17]]) {
    const draft = step=>({rail:addBlock({...rail,thickness:(min+step).toFixed(4)},kind)});
    reject(draft(-.0001),'faceBase');
    ok(draft(0));
    ok(draft(.0001));
    const narrow = addBlock({...rail,base:'minimal'},kind);
    assert.equal(narrow.base,'minimal');
    if (kind==='pinlock') reject({rail:narrow},'faceSpace');
    else ok({rail:narrow});
  }
  for (const width of ['22.0199','22.02','22.0201']) {
    const d = {rail:addBlock({...rail,width},'pinlock')};
    if (+width<22.02) reject(d,'faceSpace');
    else ok(d);
  }
});

test('P1-G all underside and upper cuts are invariant to the through-hole adjustment',()=>{
  for (const [part,body] of Object.entries({rail,clamp})) {
    const d = add(body,faceKinds);
    const geometry = adjustment=>run({[part]:{...d,adjustment}}).stats;
    assert.deepEqual(geometry('-0.2'),geometry('0.4'));
  }
});

test('P1-G receiver viewed from outside, opposite round and radial locators at every diameter',()=>{
  for (const upper of [false,true]) {
    const {head,openings} = faceShape(createBlock('pinlock'),0,upper);
    assert.equal(head,11);
    assert.equal(openings.length,9);
    assert.deepEqual(openings[0],{x:0,y:0,radius:3.96875,depth:16});
    for (const [i,t] of openings.slice(1).entries()) {
      const arg = (upper?1:-1)*i*45;
      assert(Math.abs(t.x-7.5*Math.cos(arg*Math.PI/180))<1e-10);
      assert(Math.abs(t.y-7.5*Math.sin(arg*Math.PI/180))<1e-10);
      assert.deepEqual([t.radius,t.depth,t.travel,t.angle],[1.5,5.2,i<4?undefined:.4,i<4?undefined:arg]);
    }
  }
});

test('P1-G clamp roof and M4 access, including exact vertical and lateral limits',()=>{
  const body = h=>addBlock({...clamp,clampHeight:String(h)},'pinlock');
  reject({clamp:body(22.3999)},'faceRoof');
  for (const h of [22.4,22.4001]) ok({clamp:body(h)});
  reject({clamp:move(body(26.8499),'pinlock',0,16)},'closureReserve');
  for (const h of [26.85,26.8501]) ok({clamp:move(body(h),'pinlock',0,16)});
  reject({clamp:move(body(22.4),'pinlock',15.1669,16)},'closureReserve');
  ok({clamp:move(body(22.4),'pinlock',15.167,16)});
  for (const [kind,h] of [['tape',11.15],['magnet',14.05]]) {
    const edited = height=>({clamp:move(addBlock({...clamp,clampHeight:height},kind),kind,0,16)});
    reject(edited((h-.0001).toFixed(4)),'closureReserve');
    ok(edited(String(h)));
    ok(edited((h+.0001).toFixed(4)));
  }
});

test('P1-G keep a complete footprint on one half as the split moves and preserve manual coordinates',()=>{
  for (const width of ['44.6399','44.64','44.6401']) {
    const d = {clamp:addBlock({...clamp,clampWidth:width},'pinlock')};
    if (+width<44.64) reject(d,'faceSpace');
    else ok(d);
  }
  const top = move(addBlock(clamp,'pinlock'),'pinlock',0,11.31);
  ok({clamp:top});
  const changed = changeSupport(top,{...top,split:'0.0001'});
  assert.deepEqual(changed.blocks,top.blocks);
  reject({clamp:changed},'faceSeam');
  const {candidate} = regenerateDesignBlock({clamp:changed},'clamp','pinlock');
  ok({clamp:candidate});
  for (const split of ['-6.7772','6.7772']) {
    const c = changeSupport(candidate,{...candidate,split});
    ok({clamp:c});
    reject({clamp:move(c,'pinlock',0,split)},'faceSeam');
  }
});

test('P1-G different reservations for the lateral nut opening, insert and full receiver land',()=>{
  for (const [kind,y] of [['nuts',44],['inserts',30.3023]]) {
    const body = add({...rail,width:'100'},[kind,'magnet']);
    ok({rail:body});
    const edited = move(body,'magnet',0,y);
    reject({rail:edited},'collision');
    const {candidate} = regenerateDesignBlock({rail:edited},'rail','magnet');
    assert.deepEqual(candidate.blocks[0],body.blocks[0]);
    ok({rail:candidate});
  }
  const both = add(rail,['pinlock','magnet']);
  reject({rail:move(both,'magnet',16.1599,0)},'collision');
  ok({rail:move(both,'magnet',16.16,0)});
});

test('P1-G two independent invalid blocks, full recovery in either order and failure without mutation',()=>{
  const body = add({...rail,base:'lugs',lugs:defaultLugs(),value:'6'},['holes','tape','magnet']);
  ok({rail:body});
  const manual = move(move(body,'holes',-15,17),'magnet',15,-16);
  const changed = changeSupport(manual,{...manual,base:'minimal'});
  const copy = read(file({rail:changed}));
  assert.deepEqual(copy.rail.blocks,manual.blocks);
  reject(copy,'edgeConflict');
  ok({rail:changeSupport(copy.rail,{...copy.rail,base:'lugs'})});
  const draft = move(move(body,'holes',0,17),'magnet',0,16);
  const loaded = read(file({rail:draft}));
  assert.deepEqual(loaded.rail,draft);
  reject(loaded,'faceGap');
  reject(loaded,'lugFootprint');
  const invalid = changeGeneral(draft,'tape',{span:'120'});
  const before = structuredClone(invalid);
  assert.equal(regenerateDesignBlock({rail:invalid},'rail','tape').error,'noSpace');
  assert.deepEqual(invalid,before);
  for (const [first,last] of [['holes','magnet'],['magnet','holes']]) {
    const {candidate} = regenerateDesignBlock(loaded,'rail',first);
    assert.deepEqual(candidate.blocks.filter(b=>b.kind!==first),draft.blocks.filter(b=>b.kind!==first));
    assert.deepEqual(resolveDesign({rail:candidate}).errors.map(e=>e.kind),[last]);
    const fixed = regenerateDesignBlock({rail:candidate},'rail',last).candidate;
    ok({rail:fixed});
    assert.deepEqual(fixed.blocks[1],body.blocks[1]);
  }
});

test('P1-G custom receiver loses nominal attribution until complete regeneration',()=>{
  const warnings = rail=>resolveDesign({rail}).warnings.map(w=>w.code);
  const start = addBlock(rail,'pinlock');
  assert.deepEqual(warnings(start),['machineReceiver']);
  const edited = move(start,'pinlock',3,-1);
  assert.deepEqual(warnings(read(file({rail:edited})).rail),['customReceiver']);
  const changed = changeGeneral(edited,'pinlock',{count:2});
  assert.deepEqual(changed.blocks[0].items,edited.blocks[0].items);
  reject({rail:changed},'inventory');
  const {candidate} = regenerateDesignBlock({rail:changed},'rail','pinlock');
  assert.deepEqual(warnings(candidate),['machineReceiver']);
  assert.equal(candidate.blocks[0].items.length,2);
  ok({rail:candidate});
});

test('P1-G v23 preserves previous settings exactly when the last pocket is removed',()=>{
  const stop = withStop(newDesign(),'left',true);
  const lugs = {...stop,rail:{...stop.rail,base:'lugs',lugs:defaultLugs()}};
  for (const d of [...Object.values(examples).map(text=>parseDesign(text)),stop,lugs]) {
    const stored = file({...d,rail:addBlock(d.rail,'tape')});
    assert.equal(stored.schema,23);
    const loaded = read(stored);
    assert.deepEqual({...loaded,rail:removeBlock(loaded.rail,'tape')},d);
  }
});

test('P1-G v23 strict public schemas, library, interleaved groups, invalid coordinates and versions',()=>{
  const ajv = new Ajv2020({strict:true});
  const schema = name=>JSON.parse(readFileSync('public/'+name+'.schema.json','utf8'));
  for (const name of ['rail-v1','rail-v2','assembly-v3','project-v4','project-v5','project-v6','project-v7','project-v8','project-v9','project-v10','project-v11','project-v12','project-v13','project-v14','project-v15','project-v16','project-v17','project-v18','project-v19','project-v20','project-v21','project-v22','project-v23'])
    ajv.addSchema(schema(name),name+'.schema.json');
  const validate = ajv.compile(schema('library-v1'));
  const d = withStop({rail:add({...rail,base:'lugs',lugs:defaultLugs()},['tape','holes','magnet']),
    clamp:add(clamp,['pinlock','inserts','tape'])},'right',true);
  const stored = file(d);
  assert.deepEqual(stored.rail.blocks.map(g=>g.kind),['tape','holes','magnet']);
  const text = serializeLibrary([{id:'faces',title:'Camera',tags:[],project:stored}]);
  assert(validate(JSON.parse(text)),JSON.stringify(validate.errors));
  assert.deepEqual(read(parseLibrary(text)[0].project),d);
  const single = file({rail:add(rail,faceKinds)});
  for (const change of [
    f=>f.schema++, f=>f.catalog='future', f=>f.support=stored, f=>f.extra=0, f=>f.unit='in',
    f=>f.faces={}, f=>f.rail.blocks=[], f=>f.rail.blocks[0].angle=12,
    f=>f.rail.blocks[0].index=1, f=>f.rail.blocks[1].index=0, f=>f.rail.blocks[2].id='magnet',
    f=>f.rail.blocks[1].items[0].angle=90, f=>f.rail.blocks[1].items[1].id='p1',
    f=>f.rail.blocks[2].thread=true, f=>f.rail.blocks[2].count=9, f=>f.rail.blocks[1].span='30',
    f=>f.rail.blocks[1].items[0].x='NaN', f=>f.rail.blocks[0].items[0].removed=true,
  ]) {
    const copy = structuredClone(single);
    change(copy);
    assert.throws(()=>read(copy),/invalidFile|version/);
  }
  assert(!canSaveDesign({rail:move(addBlock(rail,'tape'),'tape','',0)}));
});

test('P1-G compact UTF-8 v23 within 64 KiB with all 24 groups and 384 edited entries',()=>{
  const mm = '-999999.9999';
  const lugs = defaultLugs();
  for (const row of Object.values(lugs))
    Object.assign(row,{count:4,span:mm,reach:mm,centers:[mm,mm,mm,mm]});
  const groups = [...kinds,...faceKinds].map(kind=>({...createBlock(kind),mode:'manual',
    items:Array.from({length:16},(_,i)=>({id:'u'+(i+1),x:mm,y:mm,angle:0,removed:i>1}))}));
  const d = withStop(withStop({rail:{...rail,base:'lugs',lugs,blocks:groups},
    clamp:{...clamp,blocks:groups}},'left',true),'right',true);
  const text = serializeDesign(d);
  assert(Buffer.byteLength(JSON.stringify(JSON.parse(text),null,2))>byteLimit);
  assert(Buffer.byteLength(text)<=byteLimit);
  assert.deepEqual(parseDesign(text),d);
  const saved = serializeLibrary([{id:'full',title:'Full',tags:[],project:JSON.parse(text)}]);
  assert.deepEqual(read(parseLibrary(saved)[0].project),d);
  assert.throws(()=>parseDesign(text.padEnd(byteLimit+1)),/tooLarge/);
});
