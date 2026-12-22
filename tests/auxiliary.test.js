import test from 'node:test';
import assert from 'node:assert/strict';
import init from 'manifold-3d';
import { examples } from '../src/generated/examples.js';
import { stop, m4, sides, withStop, blocksStop } from '../src/auxiliary.js';
import { newDesign, restoreDefaults, parseDesign, serializeDesign, canSaveDesign } from '../src/project.js';
import { defaultClamp, resolveDesign, regenerateDesignBlock } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { exportFile } from '../src/exports.js';
import { shiftX, shiftY } from '../src/inspection.js';
import { matchesEntry, parseLibrary, serializeLibrary } from '../src/library.js';
import { addBlock, changeItem } from '../src/fixings.js';

const wasm = await init();
wasm.setup();
const model = design=>generateDesign(wasm,design);
const both = design=>withStop(withStop(design,'right',true),'left',true);
const rail = changes=>({rail:{...newDesign().rail,...changes}});
const reload = design=>parseDesign(serializeDesign(design));
const errors = design=>resolveDesign(design).errors.map(e=>[e.field,e.code]);
const invalid = design=>assert.throws(()=>model(design),/dimensions/);

test('P1-E M4 envelopes, side identity, insertion sweep and independent control dimensions',()=>{
  assert(stop.width+m4.nutThickness<m4.length);
  assert(m4.length-m4.thread<=stop.width);
  assert.equal(m4.headHeight+m4.length,34);
  assert(m4.nutFlats/Math.sqrt(3)<stop.length/2);
  assert(m4.z+m4.head/2<stop.top && m4.z-m4.head/2>stop.bottom);
  for (const side of sides) {
    const d = withStop(newDesign(),side,true);
    const plan = resolveDesign(d).inventory;
    const sign = side==='left'?-1:1, id = 'stop_'+side;
    const p = plan.parts[1], view = {mode:'exploded',distance:12};
    assert.equal(p.id,id);
    assert.deepEqual(p.origin,[sign*25.019,0,0]);
    assert.deepEqual([shiftX(p,view),shiftY(p,view),shiftX(p,{mode:'mounted'})],[12*sign,0,0]);
    const mesh = model(d);
    assert.deepEqual(mesh.parts.map(p=>p.part),['rail',id]);
    const {min,max,euler,volume} = mesh.parts[1].stats;
    assert.equal(euler,-2);
    assert(Math.abs(volume-1352.884517)<.001);
    for (const [i,n] of [9.8,25.4,11].entries()) assert(Math.abs(max[i]-min[i]-n)<.0001);
    assert.equal(exportFile(d,mesh,'aux').name,'picatinny_'+id+'_mm.stl');
    assert.equal(exportFile(d,mesh).name,'picatinny_assembly_mm.zip');
  }
});

test('P1-E both sides, unchanged support STL, distinct groups and no hardware',()=>{
  const base = {...newDesign(),clamp:defaultClamp()}, original = model(base);
  const d = both(base), built = model(reload(d));
  assert.deepEqual(built.parts.map(p=>p.part),['rail','clamp_a','clamp_b','stop_left','stop_right']);
  for (const {part} of original.parts)
    assert.deepEqual(exportFile(base,original,part),exportFile(d,built,part));
  assert.equal(exportFile(d,built,'aux').name,'picatinny_aux_mm.zip');
  assert.deepEqual(exportFile(base,original,'clamp'),exportFile(d,built,'clamp'));
  assert.deepEqual(exportFile(d,built),exportFile(d,model(d)));
});

test('P1-E one slot, two requests survive reload and require explicit correction',()=>{
  const d = both(rail({value:'1'}));
  assert.deepEqual(errors(reload(d)),[['stop_left','stopShared'],['stop_right','stopShared']]);
  invalid(d);
  for (const side of sides) {
    const one = withStop(reload(d),side,false);
    assert.equal(model(one).parts.length,2);
    assert.equal(resolveDesign(one).auxiliaries[0].x,0);
  }
  assert.equal(model(both(rail({value:'2'}))).parts.length,3);
  assert.deepEqual(restoreDefaults(d).auxiliaries,d.auxiliaries);
});

test('P1-E free and integrated ends, missing Rail and invalid length retain requests',()=>{
  const d = both({...newDesign(),clamp:defaultClamp()}), stale = model(d);
  for (const side of sides) for (const kind of ['free','stop']) {
    const changed = reload({...d,rail:{...d.rail,[side]:kind}});
    assert.deepEqual(errors(changed),[['stop_'+side,'stopEnd']]);
    assert.deepEqual(changed.auxiliaries,d.auxiliaries);
    invalid(changed);
    assert.throws(()=>exportFile(changed,stale),/dimensions/);
    assert.equal(model(withStop(changed,side,false)).parts.length,4);
  }
  const {rail:removed,...rest} = d;
  assert.deepEqual(errors(reload(rest)),sides.map(s=>['stop_'+s,'stopNeedsRail']));
  invalid(rest);
  assert.equal(model({...reload(rest),rail:removed}).parts.length,5);
  const blank = both(rail({value:''}));
  assert(!canSaveDesign(blank));
  assert.equal(resolveDesign(blank).inventory.parts.length,3);
  invalid(blank);
});

test('P1-E clamp keeps its nominal slot even if an alternate position would avoid conflict',()=>{
  const base = {...rail({value:'4'}),clamp:defaultClamp()};
  const d = both(base);
  assert.deepEqual(resolveDesign(d).mount,resolveDesign(base).mount);
  assert.deepEqual(errors(reload(d)),[['stop_left','stopClamp']]);
  invalid(d);
  assert.equal(model(withStop(d,'left',false)).parts.length,4);
  assert.equal(model({...d,clamp:{...d.clamp,clampLength:'10'}}).parts.length,5);
  const short = {...rail({value:'3'}),clamp:defaultClamp()};
  assert.deepEqual(errors(both(short)),sides.map(s=>['stop_'+s,'stopClamp']));
});

test('P1-E path and side access, custom anchors unchanged',()=>{
  const base = addBlock(rail({base:'expanded',width:'50'}).rail,'ties');
  const moved = changeItem(base,'ties','p1',{x:'-25',y:'20'});
  const d = both({rail:moved});
  assert.deepEqual(errors(reload(d)),[['stop_left','stopAccess']]);
  assert.deepEqual(reload(d).rail.blocks,moved.blocks);
  invalid(d);
  assert.equal(model(both({rail:base})).parts.length,3);
  const left = {x:-5,side:'left'};
  const cut = {x:-12,y:12,dx:1,dy:1};
  assert(blocksStop(cut,left));
  assert(!blocksStop({...cut,x:2},left));
  assert(!blocksStop({...cut,headHeight:3},left));
  assert(blocksStop({...cut,headHeight:4},left));
  assert(!blocksStop({...cut,y:22},left));
  assert(blocksStop({...cut,x:-5,y:22},left));
});

test('P1-E regeneration reserves both approaches and never replaces an independent block',()=>{
  const start = rail({base:'expanded',width:'64'}).rail;
  const clean = addBlock(addBlock(start,'ties'),'straps');
  const left = changeItem(clean,'ties','p1',{x:'-25',y:'20'});
  const right = changeItem(left,'straps','p1',{x:'21',y:'20'});
  const d = reload(both({rail:right}));
  assert.deepEqual(errors(d),sides.map(s=>['stop_'+s,'stopAccess']));
  const saved = serializeDesign(d);
  const first = regenerateDesignBlock(d,'rail','ties').candidate;
  assert.equal(serializeDesign(d),saved);
  assert.deepEqual(first.blocks[1],right.blocks[1]);
  const partial = {...d,rail:first};
  assert.deepEqual(errors(partial),[['stop_right','stopAccess']]);
  invalid(partial);
  const fixed = regenerateDesignBlock(partial,'rail','straps').candidate;
  assert.deepEqual(fixed,clean);
  assert.equal(model({...d,rail:fixed}).parts.length,3);
  const single = addBlock({...start,value:'1'},'ties');
  const blocked = withStop({rail:changeItem(single,'ties','p1',{x:'1'})},'left',true);
  const before = serializeDesign(blocked);
  assert.deepEqual(regenerateDesignBlock(blocked,'rail','ties'),{error:'noSpace'});
  assert.equal(serializeDesign(blocked),before);
});

test('P1-E numerical guard at the clamp and tool access boundaries',()=>{
  for (const [length,ok] of [['10.1951',true],['10.1952',true],['10.1953',false]]) {
    const d = both({...rail({value:'3'}),clamp:{...defaultClamp(),clampLength:length}});
    assert.equal(!errors(d).length,ok);
    if (ok) assert.equal(model(d).parts.length,5);
    else invalid(d);
  }
  for (const [x,ok] of [[4.5099,false],[4.51,true],[4.5101,true]])
    assert.equal(!blocksStop({x,y:-20,dx:1,dy:1},{x:0,side:'left'}),ok);
});

test('P1-E limiting lengths and exact slot count transitions',()=>{
  for (const [value,count] of [['20.0151',1],['20.0152',2],['22.0077',2],['650.4939',64]]) {
    const d = rail({driver:'length',value});
    const v = count===1 ? withStop(d,'right',true) : both(d);
    const res = resolveDesign(v);
    assert.equal(res.spec.centers.length,count);
    assert.equal(res.auxiliaries.at(-1).x,res.spec.centers.at(-1));
    assert.equal(model(v).parts.length,count===1?2:3);
  }
});

test('P1-E stops preserve both components, library and last removal restore their content',()=>{
  for (const text of Object.values(examples)) {
    const before = parseDesign(text), active = both(before), project = JSON.parse(serializeDesign(active));
    assert.equal(project.schema,15);
    assert.deepEqual(project,{...JSON.parse(text),auxiliaries:active.auxiliaries});
    const [entry] = parseLibrary(serializeLibrary([{id:'test',title:'Tripod',tags:[],project}]));
    assert(matchesEntry(entry,'','aux'));
    assert(matchesEntry(entry,'trip',before.clamp?'assembly':'rail'));
    assert.deepEqual(entry.project,project);
    const restored = withStop(withStop(reload(active),'left',false),'right',false);
    assert.equal(serializeDesign(restored),serializeDesign(before));
  }
});

test('P1-E reject malformed lists, nested envelopes, unknown versions and hidden fields',()=>{
  const d = both(newDesign()), valid = JSON.parse(serializeDesign(d)), [a,b] = d.auxiliaries;
  for (const auxiliaries of [null,[],[a,a],[b,a,b],[null],[{...a,side:'top'}],[{...b,kind:'extra'}],[{...a,x:2}]]) {
    assert(!canSaveDesign({...d,auxiliaries}));
    assert.throws(()=>resolveDesign({...d,auxiliaries}),/archive/);
    assert.throws(()=>parseDesign(JSON.stringify({...valid,auxiliaries})),/invalidFile/);
  }
  for (const patch of [{support:valid},{unit:'in'},{unexpected:true},{support:{...valid.support,typo:1}},
    {catalog:'future'},{schema:6},{rules:'other'}])
    assert.throws(()=>parseDesign(JSON.stringify({...valid,...patch})),/invalidFile|version/);
});
