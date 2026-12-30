import { legacySTL } from '../scripts/legacy-stl.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import Ajv2020 from 'ajv/dist/2020.js';
import init from 'manifold-3d';
import { tubeDefaults } from '../src/tube.js';
import { defaultClamp,slotCheck,resolveDesign,regenerateDesignBlock } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { addBlock,changeItem,changeGeneral,switchLayout } from '../src/fixings.js';
import { defaultLugs } from '../src/lugs.js';
import { withStop } from '../src/auxiliary.js';
import { newDesign,serializeDesign,parseDesign,canSaveDesign } from '../src/project.js';
import { parseLibrary,serializeLibrary,matchesEntry } from '../src/library.js';
import { exportFile } from '../src/exports.js';
import { defaultZones } from '../src/zones.js';
import { resolveControl, selectControl, controlObstacle, armDistance } from '../src/controls.js';
import { controlGuide } from '../src/control-view.js';
import { controlLabels } from '../src/control-strings.js';
import { examples } from '../src/generated/examples.js';

const wasm = await init();
wasm.setup();
const make = (tube={},body={})=>({...newDesign().rail,...body,tube:{...tubeDefaults(),...tube}});
const pair = (tube={},body={})=>make({band:true,...tube},{base:'expanded',width:'64',...body});
const clamp = {...defaultClamp(),adjustment:null};
const base = {...clamp,zones:defaultZones()};
const tri = switchLayout(base,true);
const sample = {...tri,control:'cam',clampLength:'60',zones:{...base.zones,count:3,span:'14'}};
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

const keys = ['knob','cam'];
const camClamp = {...clamp,control:'cam'};
const wing = {...newDesign().rail,base:'expanded',width:'150',value:'3'};
const band = (x,y)=>changeItem(one(wing,'ties'),'ties','p1',{x:String(x),y:String(y)});

test('P1-K automatic length, axial engagement and head depth across all 454001 widths',()=>{
  for (let n=346000;n<=800000;n++) {
    for (const key of keys) {
      const expected = key==='knob' ? (n<=400000?40:n<=500000?45:n<=600000?50:60) :
        (n<=372000?40:n<373000?null:n<=472000?45:n<=572000?50:n<=772000?60:null);
      const drive = resolveControl(key,n/10000);
      assert.equal(drive?.length??null,expected);
      if (!drive) continue;
      assert(drive.seat>=12.7-1e-9 && drive.depth>=3-1e-9);
      assert(drive.minOverlap>=(key==='knob'?6.6:2.5)-1e-9);
      assert(drive.engaged<=(key==='knob'?9.5:7)+1e-9);
      near(drive.seat+drive.tip+drive.half,expected,1e-9);
    }
  }
  for (const clampWidth of ['37.2001','37.2999','77.2001','80']) {
    const d = {clamp:{...camClamp,clampWidth}};
    assert.deepEqual(roundtrip(d),d);
    reject(d,'boltLength');
    assert.deepEqual(codes({clamp:selectControl(d.clamp,'knob')}),[]);
  }
  for (const clampWidth of ['0','31.3999','80.0001','-36','36.00001',''])
    reject({clamp:{...camClamp,clampWidth}},clampWidth===''||clampWidth==='36.00001'?'decimal':'range');
});

test('P1-K optional controls use one slot and preserve the original projects and parts',()=>{
  for (const body of [clamp,switchLayout(clamp,true),base,tri]) {
    const d = {...newDesign(),clamp:body};
    const original = hash(d);
    const assembly = resolveDesign(d);
    for (const control of keys) {
      const candidate = {...d,clamp:selectControl(body,control)};
      const current = resolveDesign(candidate);
      assert.deepEqual(current.mount,assembly.mount);
      assert.deepEqual(current.inventory,assembly.inventory);
      assert.deepEqual(roundtrip(candidate),candidate);
      const revised = model(candidate);
      assert.deepEqual(revised.parts.map(p=>p.part),assembly.inventory.parts.map(p=>p.id));
      assert.notEqual(hash(candidate),original);
      const back = {...candidate,clamp:selectControl(candidate.clamp,'standard')};
      assert.equal(serializeDesign(back),serializeDesign(d));
      assert.equal(hash(back),original);
    }
  }
  for (const [width,depth,shape,ok] of [[5.2324,2.9972,'flat',true],[4.572,2,'flat',true],
    [4.572,2.286,'round',true],[4.572,1.5099,'flat',false],[4.572,1.51,'flat',true],
    [4.2626,2,'flat',false],[4.2627,2,'flat',true],[4,2,'round',false]])
    assert.equal(slotCheck(width,depth,shape).fits,ok);
});

test('P1-K washer projection includes bevels, minimum height and segmented pad ends',()=>{
  const flight = changes=>resolveDesign({clamp:{...camClamp,...changes}}).warnings.find(e=>e.code==='washerOver')?.min;
  near(flight({}),1.85);
  near(flight({clampHeight:'11'}),3.15);
  near(flight({clampLength:'10'}),3.3);
  near(flight({zones:defaultZones()}),3);
  assert.equal(flight({control:'knob'}),undefined);
});

test('P1-K a strap clear at both ends hits the middle of the arc, with an alternate on a long Rail',()=>{
  const conflict = {rail:band(11,-55),clamp:camClamp};
  const {spec,clamp:{drive}} = resolveDesign(conflict);
  const check = (cut,pose)=>controlObstacle(drive,cut,0,.75,pose);
  const p = spec.cuts[0];
  for (const pose of ['closed','open']) assert.equal(check(p,pose),undefined);
  assert.equal(check(p),'armBlocked');
  assert.equal(check({...p,y:-30},'closed'),'armBlocked');
  assert.equal(check({...p,x:0},'open'),'handleAccess');
  reject(conflict,'armBlocked');
  for (const [x,y,code] of [[0,40,'boltAccess'],[0,-40,'handleAccess'],[11,-30,'armBlocked']])
    for (const control of keys) {
      const d = {rail:band(x,y),clamp:{...clamp,control}};
      if (code==='armBlocked' && control==='knob') assert.deepEqual(codes(d),[]);
      else reject(d,code);
    }
  const alternate = {...conflict,rail:{...conflict.rail,value:'9'}};
  near(resolveDesign(alternate).mount.x,30.0228);
  assert.equal(model(alternate).parts.length,3);
  assert.equal(model({...conflict,clamp:selectControl(camClamp,'knob')}).parts.length,3);
});

test('P1-K mount access uses the bolt axis on both segmented layouts and checks tube hardware',()=>{
  const railAt = (x,y)=>({...band(x,y),value:'4'});
  for (const body of [base,tri]) for (const control of keys) {
    const clamp = {...body,control};
    reject({rail:railAt(-5,40),clamp},'boltAccess');
    reject({rail:railAt(-5,-40),clamp},'handleAccess');
    const crossed = {rail:railAt(6,-55),clamp};
    if (control==='cam') reject(crossed,'armBlocked');
    else assert.deepEqual(codes(crossed),[]);
    const valid = {rail:railAt(-16,-55),clamp};
    assert.deepEqual(resolveDesign(valid).mount,{x:.9962,index:1,slot:-5.0038});
    assert.equal(model(valid).parts.length,body===base?3:4);
    reject(withStop(valid,'right',true),'stopClamp');
  }
  for (const body of [clamp,switchLayout(clamp,true)]) for (const control of keys) {
    const d = {rail:pair({x:'0'},{value:'3'}),clamp:{...body,control}};
    reject(d,'handleAccess');
    const long = {...d,rail:{...d.rail,value:'7'}};
    near(resolveDesign(long).mount.x,-20.0152);
    assert.equal(model(long).parts.length,body===clamp?4:5);
  }
});

test('P1-K sweep includes the displaced pivot, radial envelope and vertical head limits',()=>{
  for (const degrees of [0,.5,10,37,45,79,89.5,90]) {
    const t = degrees*Math.PI/180;
    for (const offset of [-.5,0,2]) {
      const r = 43;
      near(armDistance(r*Math.cos(t),14.7+offset+r*Math.sin(t),0,0),0);
    }
    const distance = r=>armDistance(r*Math.cos(t),16.7+r*Math.sin(t),0,0);
    near(distance(50.01),6.01);
    near(distance(50.0099),6.0099);
  }
  const hole = one({...wing,value:'9'},'holes');
  const use = metric=>({rail:changeItem(changeGeneral(hole,'holes',{metric}),'holes','p1',{x:'22',y:'-55'}),
    clamp:{...camClamp,clampLength:'88'}});
  assert.equal(model(use('M4')).parts.length,3);
  reject(use('M5'),'armBlocked');
  const control = resolveControl('cam',36);
  const clear = x=>controlObstacle(control,{x,y:-55,dx:1,dy:1},0,.75);
  assert.equal(clear(-9.01),undefined);
  assert.equal(clear(-9.0099),'handleAccess');
  const rim = x=>controlObstacle(control,{x,y:-34,dx:1,dy:1},0,.75);
  assert.equal(rim(51.01),undefined);
  assert.equal(rim(51.0099),'armBlocked');
});

test('P1-K loss of service access preserves manual nuts, zones and their coordinates',()=>{
  const body = {...clamp,clampLength:'60',clampWidth:'50',split:'-2'};
  const manual = changeItem(one(body,'nuts'),'nuts','p1',{x:'11',y:'-18'});
  assert.equal(model({clamp:manual}).parts.length,2);
  for (const control of keys) {
    const changed = roundtrip({clamp:selectControl(manual,control)}).clamp;
    reject({clamp:changed},'closureReserve');
    assert.deepEqual(selectControl(changed,'standard'),manual);
    const free = changeItem(changed,'nuts','p1',{x:'12'});
    assert.equal(model({clamp:free}).parts.length,2);
    const pads = {...tri,zones:{...tri.zones,centers:['6','-5']}};
    const revised = selectControl(pads,control);
    assert.deepEqual(selectControl(roundtrip({clamp:revised}).clamp,'standard'),pads);
    near(resolveDesign({clamp:revised}).clamp.zones.locator.x,-5);
  }
});

test('P1-K two manual conflicts survive reload and a failed proposal, then regenerate separately',()=>{
  const d = {rail:band(11,-55),clamp:changeItem(one(camClamp,'holes'),'holes','p1',{x:'0'})};
  const draft = roundtrip(d);
  assert.deepEqual(codes(draft),['closureReserve','armBlocked']);
  assert.deepEqual(regenerateDesignBlock(draft,'clamp','holes'),{error:'mountBlocked'});
  assert.deepEqual(draft,d);
  const rail = regenerateDesignBlock(draft,'rail','ties').candidate;
  const partial = {...draft,rail};
  reject(partial,'closureReserve');
  const fixed = regenerateDesignBlock(partial,'clamp','holes').candidate;
  assert.deepEqual(draft,d);
  assert.deepEqual(rail,partial.rail);
  const clean = {rail,clamp:one(camClamp,'holes')};
  assert.deepEqual(fixed,clean.clamp);
  assert.equal(hash({rail,clamp:fixed}),hash(clean));
});

test('P1-K mounted guide travels independently and never joins the seven physical parts',()=>{
  for (const key of keys) {
    const drive = resolveControl(key,36);
    const guide = controlGuide(drive,-5.0038);
    near(guide.box.min.y,-18-(key==='cam'?66.7:10.2));
    near(guide.origin.x,-5.0038);
    const pivot = guide.root.children.find(child=>child.isGroup);
    for (const fraction of [0,.5,1,0]) {
      guide.turn(fraction*(key==='cam'?90:360));
      if (key==='cam') near(pivot.rotation.z,-fraction*Math.PI/2);
      else near(pivot.position.y,-18-.7*fraction);
    }
    guide.dispose();
  }
  assert.equal(model(all).parts.length,7);
  assert.equal(hash(roundtrip(all)),'8d8dab70f4fa73b277356feb9041aa54471857701f9d4577193355e3e85a1e47');
});

test('P1-K flat v23, public validation, libraries, rejected references',()=>{
  const ajv = new Ajv2020({strict:true});
  const schema = name=>JSON.parse(readFileSync('public/'+name+'.schema.json','utf8'));
  for (const name of ['rail-v1','rail-v2','assembly-v3','project-v4','project-v5','project-v6','project-v7','project-v8','project-v9','project-v10','project-v11','project-v12','project-v13','project-v14','project-v15','project-v16','project-v17','project-v18','project-v19','project-v20','project-v21','project-v22','project-v23'])
    ajv.addSchema(schema(name),name+'.schema.json');
  const validate = ajv.compile(schema('library-v1'));
  const legacy = parseDesign(examples.assembly);
  const design = {...newDesign(),clamp};
  const revs = [legacy,design,withStop(design,'left',true),
    {...design,rail:{...design.rail,lugs:defaultLugs()}},{clamp:one({...clamp,clampWidth:'48'},'magnet')},
    {...all,clamp},{clamp:switchLayout(clamp,true)},{clamp:base}];
  for (const d of revs) {
    const changed = {...d,clamp:selectControl(d.clamp,'cam')};
    const project = JSON.parse(serializeDesign(changed));
    assert.equal(project.schema,23);
    const prior = JSON.parse(serializeDesign(d));
    assert.deepEqual(project,{...prior,clamp:{...prior.clamp,control:'cam'}});
    assert.deepEqual(roundtrip(changed),changed);
    const raw = serializeLibrary([{id:'tri',title:'Camera',tags:[],project}]);
    assert(validate(JSON.parse(raw)),JSON.stringify(validate.errors));
    const [record] = parseLibrary(raw);
    assert(matchesEntry(record,'',d.rail?'assembly':'clamp'));
    if (d.auxiliaries) assert(matchesEntry(record,'','aux'));
  }
  const file = JSON.parse(serializeDesign(all));
  for (const change of [f=>f.schema++, f=>f.catalog='unknown', f=>f.unit='cm', f=>f.extra=0,
    f=>f.clamp.control='other',f=>f.clamp.control=null,f=>f.control='knob',f=>f.definition=file,f=>f.definition=JSON.parse(serializeDesign(newDesign()))]) {
    const copy = structuredClone(file);
    change(copy);
    assert.throws(()=>parseDesign(JSON.stringify(copy)),/invalidFile|version/);
  }
  for (const control of ['standard','',[],false,undefined,{},'CAM']) {
    assert(!canSaveDesign({clamp:{...base,control}}));
  }
  assert.throws(()=>parseDesign(' '.repeat(65536)+serializeDesign(all)),/tooLarge/);
  assert.deepEqual(Object.keys(controlLabels.es),Object.keys(controlLabels.en));
});
