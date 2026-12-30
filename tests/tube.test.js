import { legacySTL } from '../scripts/legacy-stl.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import Ajv2020 from 'ajv/dist/2020.js';
import init from 'manifold-3d';
import { tubeDefaults,tubeSection,bridgeSpec,tubeConflict } from '../src/tube.js';
import { defaultClamp,resolveDesign,regenerateDesignBlock } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { addBlock,changeItem,changeSupport } from '../src/fixings.js';
import { defaultLugs } from '../src/lugs.js';
import { withStop } from '../src/auxiliary.js';
import { newDesign,serializeDesign,parseDesign,canSaveDesign,restoreDefaults } from '../src/project.js';
import { parseLibrary,serializeLibrary,matchesEntry } from '../src/library.js';
import { exportFile } from '../src/exports.js';
import { shiftZ } from '../src/inspection.js';
import { examples } from '../src/generated/examples.js';

const wasm = await init();
wasm.setup();
const make = (tube={},body={})=>({...newDesign().rail,...body,tube:{...tubeDefaults(),...tube}});
const pair = (tube={},body={})=>make({band:true,...tube},{base:'expanded',width:'64',...body});
const clamp = {...defaultClamp(),adjustment:null};
const all = withStop(withStop({rail:pair({x:'-22'},{value:'12'}),clamp},'left',true),'right',true);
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
function ok(rail) {
  const d = {rail};
  assert.deepEqual(codes(d),[]);
  return model(d);
}

test('P1-H diameter, chord, equality, invalid input and narrow civil rod',()=>{
  for (const diameter of ['0','14.9999','1000.0001','-15']) reject({rail:make({diameter})},'range');
  for (const chord of ['7.9999','15.6719','0']) reject({rail:make({chord})},'range');
  for (const diameter of ['15','15.6717','15.6718']) reject({rail:make({diameter})},'tubeTangent');
  for (const diameter of ['15','15.0001','39.9999','40','40.0001','60','120','250','1000']) ok(make({diameter,chord:'12'}));
  for (const chord of ['8','8.0001','15.6717','15.6718']) ok(make({chord}));
  ok(make({diameter:'15.6719'}));
  for (const value of ['','2e1','+25','20.00000']) {
    const d = {rail:make({diameter:value})};
    reject(d,'decimal');
    assert(!canSaveDesign(d));
  }
  assert.equal(roundtrip({rail:make({diameter:'29,5'})}).rail.tube.diameter,'29.5');
  const rod = make({diameter:'15',chord:'12'});
  near(resolveDesign({rail:rod}).spec.tube.sag,3);
  near(ok(rod).stats.min[2],-15.3218);
});

test('P1-H nominal crown, radius along both arcs, exact flat extensions and fixed profile',()=>{
  for (const diameter of ['15.6719','20','25','29.5','35.4','40']) {
    const rail = pair({diameter},{thickness:'7',independent:true,negative:'27',positive:'35'});
    const {spec} = resolveDesign({rail});
    const {tube:t,base} = spec;
    near(t.z+t.r,-16.3218);
    near(t.sag,t.r-Math.sqrt(t.r**2-(15.6718/2)**2));
    near(base.thickness,7+t.sag);
    const b = bridgeSpec(t);
    near(b.bottom,t.z-t.r-4);
    near(b.top,t.z-t.r+t.sag);
    for (const lower of [false,true]) {
      const curve = tubeSection(t,-t.half,t.half,lower);
      if (lower) curve.reverse();
      for (let i=0;i<curve.length-3;i++) {
        const [u,v] = curve[i], [y,z] = curve[i+1];
        const dy = y-u, dz = z-v;
        near(Math.abs(dy*(v-t.z)-dz*u)/Math.hypot(dy,dz),t.r,1e-8);
        assert(Math.hypot(y,z-t.z)-t.r<.00005);
      }
    }
    const [main,other] = ok(rail).parts;
    near(main.stats.min[1],-34.8359);
    near(main.stats.max[1],42.8359);
    near(main.stats.max[2],0);
    near(other.stats.min[2],-20.3218-Number(diameter));
  }
});

test('P1-H thickness extremes, end features, no curve on extensions or profile change',()=>{
  for (const thickness of ['0','0.0099','50.0001']) reject({rail:pair({},{thickness})},'range');
  for (const thickness of ['0.01','0.0101','49.9999','50']) {
    const rail = pair({},{thickness,left:'free',right:'stop',rightRise:'2'});
    const plain = {...rail};
    delete plain.tube;
    const a = resolveDesign({rail}).spec, b = resolveDesign({rail:plain}).spec;
    assert.deepEqual(a.centers,b.centers);
    assert.deepEqual(a.left,b.left);
    assert.deepEqual(a.right,b.right);
    const [body] = ok(rail).parts;
    near(body.stats.min[0],-35.0228);
    near(body.stats.max[0],35.0228);
    near(body.stats.max[2],2);
    near(body.stats.min[2],-9.3218-Number(thickness)-2.7609717533);
  }
  ok(pair({diameter:'40'},{value:'64',thickness:'50'}));
});

test('P1-H two bolt axes, exact outer margins, length and editable local X',()=>{
  ok(make({band:true}));
  ok(pair({},{width:'55.9999'}));
  for (const width of ['56','56.0001']) ok(pair({},{width}));
  ok(pair({diameter:'40'},{width:'63.9999'}));
  const {spec} = resolveDesign({rail:pair({diameter:'40'},{adjustment:'0.4'})});
  assert.deepEqual(spec.cuts.map(p=>[p.x,p.y,p.radius]),[[0,-26,2.25],[0,26,2.25]]);
  ok(pair({},{independent:true,negative:'20.164',positive:'50'}));
  ok(pair({},{independent:true,negative:'20.1641',positive:'50'}));
  reject({rail:pair({},{driver:'length',value:'19.9999'})},'tubeLength');
  for (const value of ['20','20.0001']) ok(pair({},{driver:'length',value}));
  for (const sign of [-1,1]) {
    reject({rail:pair({x:String(sign*20.0229)})},'tubeLength');
    for (const pos of [20.0227,20.0228]) {
      const x = sign*pos;
      const bridge = ok(pair({x:String(x)})).parts[1];
      near(bridge.stats.min[0],x-10);
      near(bridge.stats.max[0],x+10);
    }
  }
});

test('P1-H tube footprint, bridge, underface and bolt access with conservative margins',()=>{
  const t = resolveDesign({rail:pair()}).spec.tube;
  const probe = (x,y,props={})=>tubeConflict(t,{x,y,dx:1,dy:1,...props});
  assert.equal(probe(20,8.8458),'tubeCurve');
  assert.equal(probe(20,8.8459),'tubeAccess');
  assert.equal(probe(20,13.5099),'tubeAccess');
  assert.equal(probe(20,13.51),undefined);
  assert.equal(probe(20,12,{blind:true}),undefined);
  assert.equal(probe(20,12,{blind:true,face:true}),'tubeAccess');
  assert.equal(probe(11.0099,22),'tubeBolt');
  assert.equal(probe(11.01,22),undefined);
  assert.equal(probe(7.0099,22,{blind:true}),'tubeBolt');
  assert.equal(probe(7.01,22,{blind:true}),undefined);
  const design = {rail:pair(),clamp:{...clamp,clampWidth:'48'}};
  reject(design,'mountBlocked');
  assert.equal(model({...design,rail:pair({x:'20'})}).parts.length,4);
  reject({rail:addBlock(pair(),'amps')},'noSpace');
  ok(addBlock(pair({diameter:'20'}),'amps'));
});

test('P1-H thickness suggestions use the wing for pockets and retain the centre as user input',()=>{
  const magnet = thickness=>({rail:addBlock(pair({},{thickness}),'magnet')});
  const issue = resolveDesign(magnet('1')).errors[0];
  assert.equal(issue.code,'faceBase');
  assert.equal(issue.min,1.4391);
  reject(magnet('1.439'),'faceBase');
  ok(magnet('1.4391').rail);
  const insert = thickness=>({rail:addBlock(pair({},{thickness}),'inserts')});
  assert.equal(resolveDesign(insert('1')).errors[0].min,2.2491);
  reject(insert('2.249'),'seatDepth');
  ok(insert('2.2491').rail);
});

test('P1-H support changes retain manual anchors, failed proposal and independent repair',()=>{
  const start = pair({x:'-22'},{width:'104',value:'12',thickness:'7'});
  const valid = addBlock(addBlock(start,'magnet'),'holes');
  const manual = changeItem(changeItem(valid,'magnet','p1',{y:'0'}),'holes','p1',{x:'-22',y:'22'});
  const loaded = roundtrip({rail:manual});
  assert.deepEqual(codes(loaded),['tubeCurve','tubeBolt']);
  const small = changeSupport(manual,{...manual,width:'56',value:'2',tube:{...manual.tube,x:'0'}});
  assert.deepEqual(small.blocks,manual.blocks);
  const before = structuredClone(small);
  assert.equal(regenerateDesignBlock({rail:small},'rail','magnet').error,'noSpace');
  assert.deepEqual(small,before);
  const next = regenerateDesignBlock(loaded,'rail','magnet').candidate;
  assert.deepEqual(next.blocks[1],manual.blocks[1]);
  assert.deepEqual(codes({rail:next}),['tubeBolt']);
  const fixed = regenerateDesignBlock({rail:next},'rail','holes').candidate;
  assert.equal(hash({rail:fixed}),hash({rail:valid}));
  assert.deepEqual(fixed.tube,start.tube);
});

test('P1-H disabled curve and custom lugs survive reload without resizing or losing data',()=>{
  const rail = pair({x:'-7'},{base:'lugs',lugs:defaultLugs()});
  const loaded = roundtrip({rail});
  assert.deepEqual(loaded.rail,rail);
  assert.deepEqual(codes(loaded),[]);
  assert.equal(model(loaded).parts.length,2);
  const off = {...rail,tube:{...rail.tube,enabled:false}};
  reject(roundtrip({rail:off}),'tubeNeedsSeat');
  const disabled = {...off,tube:{...off.tube,band:false}};
  const {tube,...plain} = disabled;
  assert.equal(hash({rail:disabled}),hash({rail:plain}));
  assert.deepEqual(roundtrip({rail:disabled}).rail.tube,tube);
  assert.deepEqual(restoreDefaults({rail}),newDesign());
});

test('P1-H physical inventory and exploded view keep the bridge in the Rail group',()=>{
  const result = model(all), entries = resolveDesign(all).inventory.parts;
  assert.deepEqual(entries.map(p=>p.id),['rail','tube_bridge','clamp_a','clamp_b','stop_left','stop_right']);
  assert.deepEqual(entries[1].origin,[-22,0,0]);
  assert.equal(entries[1].owner,'rail');
  assert.deepEqual(entries.map(p=>shiftZ(p,{mode:'exploded',distance:12})),[0,-12,0,0,0,0]);
  assert.equal(shiftZ(entries[1],{mode:'sectionView'}),0);
  assert.equal(exportFile(all,result,'rail').name,'picatinny_rail_mm.zip');
  assert.equal(exportFile(all,result,'part:rail').name,'picatinny_rail_mm.stl');
  assert.equal(exportFile(all,result,'part:tube_bridge').name,'picatinny_tube_bridge_mm.stl');
  assert.equal(exportFile(all,result,'clamp').name,'picatinny_clamp_mm.zip');
  assert.equal(exportFile(all,result,'aux').name,'picatinny_aux_mm.zip');
  assert.equal(hash(all),hash(roundtrip(all)));
  assert.equal(hash(all),'77ec43cbd88928d352c05dc17519734b59ca757aa2235dd020b9fe40d4c779e8');
});

test('P1-H v23, public validation, previous versions, library and unknown fields',()=>{
  const ajv = new Ajv2020({strict:true});
  const schema = name=>JSON.parse(readFileSync('public/'+name+'.schema.json','utf8'));
  for (const name of ['rail-v1','rail-v2','assembly-v3','project-v4','project-v5','project-v6','project-v7','project-v8','project-v9','project-v10','project-v11','project-v12','project-v13','project-v14','project-v15','project-v16','project-v17','project-v18','project-v19','project-v20','project-v21','project-v22','project-v23'])
    ajv.addSchema(schema(name),name+'.schema.json');
  const validate = ajv.compile(schema('library-v1'));
  const prev = [...Object.values(examples).map(text=>parseDesign(text)),withStop(newDesign(),'left',true),
    {rail:{...newDesign().rail,base:'lugs',lugs:defaultLugs()}},{rail:addBlock(newDesign().rail,'tape')}];
  for (const d of prev) {
    const extended = {...d,rail:{...d.rail,tube:tubeDefaults()}};
    const stored = JSON.parse(serializeDesign(extended));
    assert.deepEqual(stored,{...JSON.parse(serializeDesign(d)),rail:{...JSON.parse(serializeDesign(d)).rail,tube:tubeDefaults()}});
    assert.deepEqual(roundtrip(extended),extended);
    assert(validate({product:'alpha-tactical.picatinny.library',schema:1,entries:[
      {id:'test',title:'Tube',tags:[],project:stored}]}),JSON.stringify(validate.errors));
  }
  const file = JSON.parse(serializeDesign(all));
  const [record] = parseLibrary(serializeLibrary([{id:'tube',title:'Tripod',tags:[],project:file}]));
  assert(matchesEntry(record,'','aux') && matchesEntry(record,'','assembly'));
  for (const change of [f=>f.schema++, f=>f.catalog='unknown', f=>f.unit='cm', f=>f.extra=0,
    f=>f.rail.tube.band=1, f=>f.rail.tube.diameter='bad', f=>f.rail.tube.x='3,1', f=>f.rail.tube.side=1,
    f=>delete f.rail.tube.chord, f=>f.definition=file, f=>f.definition=JSON.parse(serializeDesign({clamp}))]) {
    const copy = structuredClone(file);
    change(copy);
    assert.throws(()=>parseDesign(JSON.stringify(copy)),/invalidFile|version/);
  }
});
