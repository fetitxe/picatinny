import { legacySTL } from '../scripts/legacy-stl.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import Ajv2020 from 'ajv/dist/2020.js';
import init from 'manifold-3d';
import { tubeDefaults } from '../src/tube.js';
import { defaultClamp,locate,resolveDesign,regenerateDesignBlock } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { addBlock,changeItem,changeGeneral,changeSupport,switchLayout } from '../src/fixings.js';
import { defaultLugs } from '../src/lugs.js';
import { withStop } from '../src/auxiliary.js';
import { newDesign,serializeDesign,parseDesign,canSaveDesign } from '../src/project.js';
import { parseLibrary,serializeLibrary,matchesEntry } from '../src/library.js';
import { exportFile } from '../src/exports.js';
import { defaultZones,uniformCenters,regenerateZones,zoneBottom } from '../src/zones.js';
import { examples } from '../src/generated/examples.js';

const wasm = await init();
wasm.setup();
const make = (tube={},body={})=>({...newDesign().rail,...body,tube:{...tubeDefaults(),...tube}});
const pair = (tube={},body={})=>make({band:true,...tube},{base:'expanded',width:'64',...body});
const clamp = {...defaultClamp(),adjustment:null};
const base = {...clamp,zones:defaultZones()};
const tri = switchLayout(base,true);
const custom = (opts={},body={})=>({...base,...body,zones:{...base.zones,...opts}});
const sample = {...tri,clampLength:'60',zones:{...base.zones,count:3,span:'14'}};
const all = withStop(withStop({rail:pair({x:'-22'},{value:'12'}),clamp:sample},'left',true),'right',true);
const model = design=>generateDesign(wasm,design);
const roundtrip = design=>parseDesign(serializeDesign(design));
const codes = d=>resolveDesign(d).errors.map(e=>e.code);
const hash = d=>createHash('sha256').update(legacySTL(exportFile(d,model(d)).data)).digest('hex');
const near = (a,b,eps=.0001)=>assert(Math.abs(a-b)<eps,a+' vs '+b);
function reject(d,code) {
  assert(codes(d).includes(code),JSON.stringify(resolveDesign(d).errors));
  assert.throws(()=>model(d),/dimensions/);
  assert.throws(()=>exportFile(d,{parts:[]}),/dimensions/);
}
const one = (c,k)=>changeGeneral(addBlock(c,k),k,{count:1});

test('P1-J two pads, one reference and a displaced origin on both architectures',()=>{
  const {rail} = newDesign();
  for (const body of [base,tri]) {
    const d = {rail,clamp:body};
    const {clamp:c,mount,inventory} = resolveDesign(d);
    assert.deepEqual(c.zones.gaps,[[-12,-11],[-1,1],[11,12]]);
    assert.equal(c.zones.locator.x,-6);
    assert.deepEqual(mount,{x:.9962,index:2,slot:-5.0038});
    const solo = model({clamp:body});
    const {parts} = model(d);
    assert.equal(parts.length,body===base?3:4);
    assert.deepEqual(parts.map(p=>p.part),inventory.parts.map(p=>p.id));
    for (const [i,p] of solo.parts.entries()) {
      near(parts[i+1].stats.min[0],-12+mount.x);
      near(parts[i+1].stats.volume,p.stats.volume,.001);
    }
    const odd = resolveDesign({...d,rail:{...rail,value:'7'}});
    assert.deepEqual(odd.mount,{x:-4.0076,index:2,slot:-10.0076});
    reject({...d,rail:{...rail,value:'2'}},'noMount');
    const changed = custom({centers:['5','-6']},body);
    assert.deepEqual(resolveDesign({rail,clamp:changed}).mount,{x:.0038,index:3,slot:5.0038});
    assert.equal(model({rail,clamp:changed}).parts.length,parts.length);
    assert.equal(hash({rail,clamp:custom({centers:['6','-6']},body)}),hash(d));
  }
  assert.equal(hash(all),'2ea7b70597e38859be3c4e2ba3e5ad3890ed95382034e449850794da0637c1b6');
});

test('P1-J uniform limits on the integer grid, including a half-tick per end',()=>{
  for (const count of [2,3,4,5,6]) {
    const length = count*11+1;
    const c = custom({count},{clampLength:String(length)});
    const {pads,gaps,free} = resolveDesign({clamp:c}).clamp.zones;
    assert.equal(free,count+1);
    assert(gaps.every(([a,b])=>b-a===1));
    assert.deepEqual(pads.map(p=>p.x),pads.map(p=>p.x).reverse().map(x=>-x||0));
    reject({clamp:{...c,clampLength:String(length-.0001)}},'zoneSpace');
    for (const body of [c,switchLayout(c,true)]) {
      const expected = body===c?[0,0]:[0,2,0];
      assert.deepEqual(model({clamp:body}).parts.map(p=>p.stats.euler),expected);
    }
  }
  const odd = custom({span:'10.0001'},{clampLength:'23.0002'});
  assert.equal(resolveDesign({clamp:odd}).errors[0].min,23.0003);
  assert.deepEqual(uniformCenters('23.0003',odd.zones),['-5.5001','5.5001']);
  assert.equal(model({clamp:custom({span:'120'},{clampLength:'243'})}).parts.length,2);
  for (const span of ['9.9999','120.0001']) reject({clamp:custom({span})},'range');
  for (const count of [1,7,2.1]) reject({clamp:custom({count})},'range');
  for (const span of ['1e1','10.00001','']) reject({clamp:custom({span})},'decimal');
  for (const split of ['-6.7772','1.25','6.7772'])
    assert.equal(model({clamp:{...base,split}}).parts.length,2);
});

test('P1-J manual centers survive edits, count changes, reload, deactivation and failed replacements',()=>{
  const centers = ['5','-6'];
  const body = custom({centers});
  const short = changeSupport(body,{...body,clampLength:'23'});
  assert.deepEqual(short.zones,body.zones);
  reject({clamp:short},'range');
  reject({clamp:custom({centers:['-6','4.9999']})},'zoneOverlap');
  reject({clamp:custom({centers:['6','6']})},'zoneOverlap');
  reject({clamp:custom({centers:['-6.0001','6']})},'range');
  const bad = custom({count:3,centers});
  reject({clamp:bad},'zoneMismatch');
  assert.equal(regenerateZones(bad).error,'zoneImpossible');
  assert.deepEqual(roundtrip({clamp:bad}).clamp,bad);
  const inactive = custom({...bad.zones,enabled:false});
  assert.equal(hash({clamp:inactive}),hash({clamp}));
  assert.deepEqual(roundtrip({clamp:inactive}).clamp,inactive);
  const longer = {...bad,clampLength:'60'};
  assert.deepEqual(regenerateZones(longer).candidate.zones,{...base.zones,count:3});
  assert.equal(regenerateZones({...body,clampLength:'251'}).error,'checkInputs');
  assert.deepEqual(bad.zones.centers,centers);
});

test('P1-J independent manual fastening and zone regeneration, including simultaneous errors',()=>{
  const holes = addBlock(base,'holes');
  const move = x=>changeItem(holes,'holes','p1',{x});
  assert.equal(model({clamp:move('4.51')}).parts.length,2);
  reject({clamp:move('4.5099')},'zoneFootprint');
  reject({clamp:move('-6')},'closureReserve');
  const conflict = custom({centers:['-6','5']},move('2'));
  assert.deepEqual(codes({clamp:conflict}),['zoneFootprint','closureReserve','closureReserve']);
  const snapshot = serializeDesign({clamp:conflict});
  const reset = regenerateZones(conflict).candidate;
  assert.equal(reset.blocks,conflict.blocks);
  assert.deepEqual(codes({clamp:reset}),['zoneFootprint']);
  const fixed = regenerateDesignBlock({clamp:conflict},'clamp','holes').candidate;
  assert.equal(fixed.zones,conflict.zones);
  assert.deepEqual(fixed.blocks[0].items.map(i=>i.x),['-6','-6']);
  assert.equal(model({clamp:fixed}).parts.length,2);
  assert.equal(serializeDesign({clamp:conflict}),snapshot);
  const wide = {...base,clampWidth:'64',clampLength:'64'};
  for (const k of ['nuts','counterbore','inserts','ties']) {
    const manual = changeItem(one(wide,k),k,'p1',{x:'0'});
    if(k==='ties') assert.equal(model({clamp:manual}).parts.length,2);
    else reject({clamp:manual},'zoneFootprint');
  }
});

test('P1-J blind openings can cross a gap with at least one mm of floor',()=>{
  for (const body of [base,tri]) {
    const pin = one({...body,clampLength:'80',clampWidth:'80',clampHeight:'22.9'},'pinlock');
    assert.equal(pin.blocks[0].items[0].x,'0');
    const c = resolveDesign({clamp:pin}).clamp;
    near(zoneBottom(c,c.cuts[0]),1);
    near(zoneBottom(c,{...c.cuts[0],x:34}),1.5);
    assert.equal(model({clamp:pin}).parts.length,body===base?2:3);
    reject({clamp:{...pin,clampHeight:'22.8999'}},'zoneFloor');
    const shallow = one({...body,clampLength:'80',clampWidth:'56'},'magnet');
    assert.equal(model({clamp:shallow}).parts.length,body===base?2:3);
  }
});

test('P1-J low heads can pass under a gap, straps need the whole height and M4 access',()=>{
  const c = resolveDesign({clamp:{...base,clampLength:'48'}}).clamp;
  const rail = resolveDesign(newDesign()).spec;
  const probe = cut=>locate({...rail,centers:[-18],cuts:[{x:0,y:16,dx:3.5,dy:3.5,...cut}]},c);
  assert.equal(probe({headHeight:4,head:3.5}).x,0);
  assert.equal(probe({headHeight:4,head:3.5,x:18}),undefined);
  assert.equal(probe({}),undefined);
  assert.equal(probe({x:-18,y:23}),undefined);
  assert.equal(probe({x:0,y:23}).x,0);
});

test('P1-J displaced bolt access on both sides, alternate slot, stops and continuous body clearance',()=>{
  const rail = {...newDesign().rail,base:'expanded',width:'64',value:'4'};
  const band = one(rail,'ties');
  const hole = changeItem(one({...rail,value:'6'},'holes'),'holes','p1',{x:'0',y:'15'});
  for (const body of [base,tri]) {
    for (const [y,bad,good] of [['-25','1.1061','1.1062'],['25','1.6476','1.6477']]) {
      const withBand = x=>changeItem(band,'ties','p1',{x,y});
      reject({rail:withBand(bad),clamp:body},'mountBlocked');
      const first = {rail:withBand(good),clamp:body};
      const alternate = {rail:{...withBand(bad),value:'6'},clamp:body};
      near(resolveDesign(first).mount.x,.9962);
      near(resolveDesign(alternate).mount.x,-9.0114);
      assert.equal(model(first).parts.length,model(alternate).parts.length);
    }
    const stopped = withStop({rail,clamp:body},'right',true);
    reject(stopped,'stopClamp');
    near(resolveDesign(stopped).mount.x,.9962);
    const over = {rail:hole,clamp:{...body,clampLength:'48'}};
    near(resolveDesign(over).mount.x,2.9886);
    assert.equal(model(over).parts.length,body===base?3:4);
    reject({rail:hole,clamp:{...over.clamp,zones:{...base.zones,enabled:false}}},'mountBlocked');
  }
});

test('P1-J pending face and manual zone identities survive nesting and independent reset',()=>{
  const body = custom({centers:['17','-17']},{clampWidth:'48',clampLength:'46',split:'6'});
  const mag = changeItem(one(body,'magnet'),'magnet','p1',{x:'0',y:'0'});
  const changed = switchLayout(mag,true);
  const d = roundtrip({clamp:changed});
  reject(d,'pendingFace');
  assert.deepEqual(switchLayout(d.clamp,false),mag);
  const uniform = regenerateZones(d.clamp).candidate;
  assert.deepEqual(uniform.tripart,changed.tripart);
  reject({clamp:uniform},'pendingFace');
  assert.equal(model({clamp:mag}).parts.length,2);
});

test('P1-J flat v23, public validation, libraries, rejected references',()=>{
  const ajv = new Ajv2020({strict:true});
  const schema = name=>JSON.parse(readFileSync('public/'+name+'.schema.json','utf8'));
  for (const name of ['rail-v1','rail-v2','assembly-v3','project-v4','project-v5','project-v6','project-v7','project-v8','project-v9','project-v10','project-v11','project-v12','project-v13','project-v14','project-v15','project-v16','project-v17','project-v18','project-v19','project-v20','project-v21','project-v22','project-v23'])
    ajv.addSchema(schema(name),name+'.schema.json');
  const validate = ajv.compile(schema('library-v1'));
  const legacy = parseDesign(examples.assembly);
  const design = {...newDesign(),clamp};
  const revs = [legacy,design,withStop(design,'left',true),
    {...design,rail:{...design.rail,lugs:defaultLugs()}},{clamp:one({...clamp,clampWidth:'48'},'magnet')},
    {...all,clamp},{clamp:switchLayout(clamp,true)}];
  for (const d of revs) {
    const changed = {...d,clamp:{...d.clamp,zones:defaultZones()}};
    const project = JSON.parse(serializeDesign(changed));
    assert.equal(project.schema,23);
    const prior = JSON.parse(serializeDesign(d));
    assert.deepEqual(project,{...prior,clamp:{...prior.clamp,zones:defaultZones()}});
    assert.deepEqual(roundtrip(changed),changed);
    const raw = serializeLibrary([{id:'tri',title:'Camera',tags:[],project}]);
    assert(validate(JSON.parse(raw)),JSON.stringify(validate.errors));
    const [record] = parseLibrary(raw);
    assert(matchesEntry(record,'',d.rail?'assembly':'clamp'));
    if (d.auxiliaries) assert(matchesEntry(record,'','aux'));
  }
  const file = JSON.parse(serializeDesign(all));
  for (const change of [f=>f.schema++, f=>f.catalog='unknown', f=>f.unit='cm', f=>f.extra=0,
    f=>f.clamp.zones.enabled=1, f=>f.clamp.zones.extra=0, f=>f.clamp.zones.span=10, f=>f.clamp.zones.count=7,
    f=>f.clamp.zones.centers=['0'],f=>f.clamp.zones.centers=[0,1],f=>delete f.clamp.zones.centers,
    f=>f.definition=file,f=>f.definition=JSON.parse(serializeDesign(newDesign()))]) {
    const copy = structuredClone(file);
    change(copy);
    assert.throws(()=>parseDesign(JSON.stringify(copy)),/invalidFile|version/);
  }
  for (const row of [{extra:0},{span:10},{centers:[0,1]},{centers:['0']},{enabled:1}])
    assert(!canSaveDesign({clamp:custom(row)}));
});
