import { legacySTL } from '../scripts/legacy-stl.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import Ajv2020 from 'ajv/dist/2020.js';
import init from 'manifold-3d';
import { tubeDefaults } from '../src/tube.js';
import { defaultClamp,resolveDesign,regenerateDesignBlock } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { addBlock,changeItem,changeGeneral,removeBlock,switchLayout } from '../src/fixings.js';
import { defaultLugs } from '../src/lugs.js';
import { withStop } from '../src/auxiliary.js';
import { newDesign,serializeDesign,parseDesign,canSaveDesign } from '../src/project.js';
import { parseLibrary,serializeLibrary,matchesEntry } from '../src/library.js';
import { exportFile } from '../src/exports.js';
import { clearPending,checkTripart } from '../src/tripart.js';
import { closure,clampSections } from '../src/assembly.js';
import { examples } from '../src/generated/examples.js';

const wasm = await init();
wasm.setup();
const make = (tube={},body={})=>({...newDesign().rail,...body,tube:{...tubeDefaults(),...tube}});
const pair = (tube={},body={})=>make({band:true,...tube},{base:'expanded',width:'64',...body});
const clamp = {...defaultClamp(),adjustment:null};
const tri = switchLayout(clamp,true);
const all = withStop(withStop({rail:pair({x:'-22'},{value:'12'}),clamp:tri},'left',true),'right',true);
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
const disk = (draft,x,y)=>changeItem(draft,'magnet','p1',{x:String(x),y:String(y)});
const wide = {...tri,clampLength:'46',clampWidth:'48',split:'6'};
const central = disk(one(wide,'magnet'),0,0);
const before = disk(one(switchLayout(wide,false),'magnet'),0,0);

test('P1-I stepped body, open channel, two bored sides and nominal mount',()=>{
  const {clamp:c,mount} = resolveDesign({...newDesign(),clamp:tri});
  near(mount.x,-5.0038);
  const [a,b,d] = clampSections(c);
  assert.deepEqual(b,[[-7.5,0],[7.5,0],[7.5,3.5],[6.3,3.5],[6.3,12.6],[-6.3,12.6],[-6.3,3.5],[-7.5,3.5]]);
  assert.deepEqual(a,d.toReversed().map(([y,z])=>[-y,z]));
  near(d.at(-1)[0]-b[1][0],.3);
  near(d.at(-2)[0]-b[3][0],.3);
  near(d.at(-2)[1]-b[3][1],.3);
  near(b[2][0]-d.at(-2)[0],.9);
  near(b[2][1]-closure.z-closure.bore/2,.5);
  for (const change of [{bore:5.5},{bore:4},{seat:7.8},{z:1.25}])
    assert(!checkTripart(c,{...closure,...change}));
  const single = model({clamp:tri});
  assert.deepEqual(single.parts.map(p=>p.stats.euler),[0,2,0]);
  const assembly = model({...newDesign(),clamp:tri});
  assert.deepEqual(assembly.parts.map(p=>p.part),['rail','clamp_left','clamp_center','clamp_right']);
  for (const [i,p] of single.parts.entries()) {
    near(p.stats.min[0],-12);
    near(assembly.parts[i+1].stats.min[0],-17.0038);
    near(assembly.parts[i+1].stats.volume,p.stats.volume,.001);
  }
  assert.equal(hash(all),'7ac2898f4a57136ec299fdd128eb164fccb11fa78d02632de42531aaf21a8a33');
});

test('P1-I outer limits, decimal input, split retained without changing the model',()=>{
  for (const [key,min,max] of [['clampLength',10,250],['clampWidth',25.42,80],['clampHeight',9.86,80]]) {
    for (const v of [min,min+.0001,max-.0001,max])
      assert.equal(model({clamp:{...tri,[key]:v.toFixed(4).replace('.',',')}}).parts.length,3);
    for (const v of [min-.0001,max+.0001,0,-1])
      reject({clamp:{...tri,[key]:v.toFixed(4)}},'range');
    for (const bad of ['','1e2','+12','24,00001']) reject({clamp:{...tri,[key]:bad}},'decimal');
  }
  for (const split of ['-6.7772','1.25','6.7772']) {
    const layout = switchLayout({...clamp,split},true);
    assert.equal(hash({clamp:layout}),hash({clamp:tri}));
    assert.deepEqual(switchLayout(roundtrip({clamp:layout}).clamp,false),{...clamp,split});
  }
});

test('P1-I entry from either side, nut withdrawal, nearest free slot and blocked access',()=>{
  const ties = one({...newDesign().rail,base:'expanded',width:'64',value:'3'},'ties');
  for (const [y,bad,good] of [['-25','6.1099','6.11'],['25','6.6514','6.6515']]) {
    const rail = x=>changeItem(ties,'ties','p1',{x,y});
    for (const x of ['0',bad]) {
      reject({rail:rail(x),clamp:tri},'mountBlocked');
      reject({rail:rail(x),clamp},'mountBlocked');
    }
    assert.equal(model({rail:rail(good),clamp:tri}).parts.length,4);
    assert.equal(model({rail:rail(good),clamp}).parts.length,3);
    const alternate = {rail:{...rail('-5.0038'),value:'6'},clamp:tri};
    near(resolveDesign(alternate).mount.x,5.0038);
    assert.equal(model(alternate).parts.length,4);
  }
  reject({rail:{...ties,value:'1'},clamp:tri},'noMount');
  reject(withStop({rail:{...newDesign().rail,value:'3'},clamp:tri},'left',true),'stopClamp');
});

test('P1-I footprints respect both upper seams, local floor, closure and outer bands',()=>{
  for (const sign of [-1,1]) {
    for (const y of [1.14,11.76]) model({clamp:disk(central,12,sign*y)});
    for (const y of [1.1401,6.45,11.7599]) reject({clamp:disk(central,12,sign*y)},'faceSeam');
    const lip = h=>({clamp:{...disk(central,12,sign*11.76),clampHeight:h}});
    reject(lip('13.3999'),'lipConflict');
    for (const h of ['13.4','13.4001']) model(lip(h));
  }
  reject({clamp:{...central,clampHeight:'14.0499'}},'closureReserve');
  model({clamp:{...central,clampHeight:'14.05'}});
  const holes = addBlock(wide,'holes');
  reject({clamp:changeItem(holes,'holes','p1',{y:'0'})},'profileConflict');
  const receiver = addBlock({...wide,clampHeight:'27'},'pinlock');
  reject({clamp:receiver},'faceSpace');
  const broad = addBlock({...wide,clampWidth:'80',clampHeight:'27'},'pinlock');
  assert.equal(model({clamp:broad}).parts.length,3);
});

test('P1-I return, correction and explicit assignment preserve untouched blocks and inactive points',()=>{
  const next = switchLayout(before,true);
  reject({clamp:next},'pendingFace');
  assert.deepEqual(next.blocks,before.blocks);
  assert.deepEqual(switchLayout(roundtrip({clamp:next}).clamp,false),before);
  assert.deepEqual(clearPending(next,'magnet','p1'),central);
  assert.deepEqual(removeBlock(next,'magnet'),wide);
  assert.deepEqual(codes({clamp:disk(next,2,-13)}),[]);
  reject({clamp:disk(next,2,-1)},'pendingFace');
  const back = switchLayout(central,false);
  reject({clamp:back},'pendingFace');
  assert.deepEqual(switchLayout(back,true),central);
  assert.deepEqual(clearPending(back,'magnet','p1'),before);
  const off = changeItem(next,'magnet','p1',{removed:true});
  assert.deepEqual(codes({clamp:off}),['inventory']);
  const on = changeItem(roundtrip({clamp:off}).clamp,'magnet','p1',{removed:false});
  assert.deepEqual(on,next);
});

test('P1-I two simultaneous conflicts, failed regeneration, atomic replacement and clean control',()=>{
  const holes = changeItem(addBlock(before,'holes'),'holes','p1',{x:'0'});
  const conflict = {clamp:switchLayout(holes,true)};
  const frozen = serializeDesign(conflict);
  assert.deepEqual(codes(roundtrip(conflict)),['pendingFace','closureReserve']);
  const d = {clamp:{...conflict.clamp,clampLength:'10'}};
  const snapshot = structuredClone(d);
  assert.equal(regenerateDesignBlock(d,'clamp','holes').error,'noSpace');
  assert.deepEqual(d,snapshot);
  const {candidate} = regenerateDesignBlock(conflict,'clamp','holes');
  assert.equal(serializeDesign(conflict),frozen);
  assert.equal(candidate.blocks[0],conflict.clamp.blocks[0]);
  assert.deepEqual(codes({clamp:candidate}),['pendingFace']);
  assert.deepEqual(candidate.blocks[1],addBlock(central,'holes').blocks[1]);
  const clean = regenerateDesignBlock({clamp:candidate},'clamp','magnet').candidate;
  assert.equal(clean.blocks[1],candidate.blocks[1]);
  assert.deepEqual(clean.tripart.pending,[]);
  assert.equal(hash({clamp:clean}),hash({clamp:addBlock(one(wide,'magnet'),'holes')}));
});

test('P1-I flat v23, public validation, libraries, rejected references',()=>{
  const ajv = new Ajv2020({strict:true});
  const schema = name=>JSON.parse(readFileSync('public/'+name+'.schema.json','utf8'));
  for (const name of ['rail-v1','rail-v2','assembly-v3','project-v4','project-v5','project-v6','project-v7','project-v8','project-v9','project-v10','project-v11','project-v12','project-v13','project-v14','project-v15','project-v16','project-v17','project-v18','project-v19','project-v20','project-v21','project-v22','project-v23'])
    ajv.addSchema(schema(name),name+'.schema.json');
  const validate = ajv.compile(schema('library-v1'));
  const legacy = parseDesign(examples.assembly);
  const design = {...newDesign(),clamp};
  const revs = [legacy,design,withStop(design,'left',true),
    {...design,rail:{...design.rail,lugs:defaultLugs()}},{clamp:before},
    {...all,clamp}];
  for (const d of revs) {
    const changed = {...d,clamp:switchLayout(d.clamp,true)};
    const project = JSON.parse(serializeDesign(changed));
    assert.equal(project.schema,23);
    const prior = JSON.parse(serializeDesign(d));
    assert.deepEqual(project,{...prior,clamp:{...prior.clamp,tripart:changed.clamp.tripart}});
    assert.deepEqual(roundtrip(changed),changed);
    const raw = serializeLibrary([{id:'tri',title:'Camera',tags:[],project}]);
    assert(validate(JSON.parse(raw)),JSON.stringify(validate.errors));
    const [record] = parseLibrary(raw);
    assert(matchesEntry(record,'',d.rail?'assembly':'clamp'));
    if (d.auxiliaries) assert(matchesEntry(record,'','aux'));
  }
  const file = JSON.parse(serializeDesign({clamp:switchLayout(before,true)}));
  for (const change of [f=>f.schema++, f=>f.catalog='unknown', f=>f.unit='cm', f=>f.extra=0,
    f=>f.clamp.tripart.active=1, f=>f.clamp.tripart.extra=0, f=>f.clamp.tripart.pending[0].id='p2',
    f=>f.clamp.tripart.pending[0].side=0,f=>f.clamp.tripart.pending[0].block='holes',
    f=>f.clamp.tripart.pending.push({...f.clamp.tripart.pending[0],side:1}),f=>delete f.clamp.tripart.pending,
    f=>f.definition=file,f=>f.definition=JSON.parse(serializeDesign(newDesign()))]) {
    const copy = structuredClone(file);
    change(copy);
    assert.throws(()=>parseDesign(JSON.stringify(copy)),/invalidFile|version/);
  }
  assert(!canSaveDesign({clamp:{...tri,tripart:{active:false,pending:[]}}}));
});
