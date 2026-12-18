import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import init from 'manifold-3d';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { section, profile, toMM, fromThou } from '../src/reference.js';
import { blank, lengthPlan, editBody, resolveRail, ticks } from '../src/rail.js';
import { generateRail, control } from '../src/rail-geometry.js';
import { encodeSTL } from '../src/stl.js';
import { parseProject, serialize, byteLimit, readProject } from '../src/project.js';
import { labels } from '../src/rail-strings.js';
import { createRunner } from '../src/runner.js';

const wasm = await init();
wasm.setup();
const close = (x,y,tol=1e-4)=>assert.ok(Math.abs(x-y)<=tol,x+' != '+y);
const kinds = ['none','free','stop'];
const variants = [
  {},
  {base:'expanded',width:'33.0135',thickness:'7'},
  {base:'expanded',independent:true,negative:'0',positive:'11.2',thickness:'2.25'},
];
const custom = { ...blank(),driver:'length',value:'57.1357',left:'free',leftLength:'3.25',
  right:'stop',rightLength:'7',rightRise:'3.5',base:'expanded',independent:true,width:'32',
  negative:'0',positive:'12',thickness:'4.5' };

test('R-01 reference transcription in mm, basic planes and 45 degree flanks',()=>{
  assert.equal(fromThou(1000),254000);
  assert.throws(()=>fromThou(0.1));
  assert.deepEqual(Object.values(section).map(toMM),
    [21.209,18.9992,15.6718,4.1656,2.7432,9.3218,5.2324,2.9972,10.0076]);
  assert.deepEqual(profile.slice(0,5),[[7.8359,-9.3218],[7.8359,-5.8293],
    [10.6045,-3.0607],[10.6045,-2.5273],[8.0772,0]]);
  for (let i=0;i<5;i++) {
    assert.equal(profile[i][0],-profile[9-i][0]);
    assert.equal(profile[i][1],profile[9-i][1]);
  }
  for (const i of [1,3]) {
    const [a,b] = [profile[i],profile[i+1]];
    close(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),1e-12);
  }
  close(2*(8.0772+4.1656-2.7432),18.9992,1e-12);
  close(2*(7.8359+5.8293-4.1656),18.9992,1e-12);
});
test('AC-02 synthetic B=12 and P=10 remain independent',()=>{
  const synthetic = {first:120000,pitch:100000,max:100};
  assert.ok(lengthPlan('length','11,999',synthetic).error);
  for (const [input,count,extra] of [['12',1,0],['21,999',1,4.9995],['22',2,0],
    ['22.001',2,.0005],['27',2,2.5],['32',3,0]]) {
    const plan = lengthPlan('length',input,synthetic);
    assert.equal(plan.count,count);
    assert.equal(toMM(plan.extra),extra);
    assert.equal(lengthPlan('count',String(count),synthetic).length,plan.minimum);
  }
});
test('AC-02 all 64 threshold triplets and fractional half ticks',()=>{
  for (let n=1;n<=64;n++) {
    const min = n*100076;
    assert.equal(lengthPlan('count',String(n)).length,min);
    for (const delta of [-1,0,1]) {
      const amount = String((min+delta)/10000);
      const plan = lengthPlan('length',amount);
      if (n===1 && delta<0) { assert.ok(plan.error); continue; }
      assert.equal(plan.count,n-(delta<0?1:0));
      assert.equal(plan.extra,delta<0?50037.5:delta/2);
      const spec = resolveRail({...blank(),driver:'length',value:amount}).spec;
      assert.equal(spec.length,Number(amount));
      assert.equal(spec.centers.length,plan.count);
      close(spec.centers[0]+spec.length/2,5.0038+spec.extra,1e-10);
      close(spec.length/2-spec.centers.at(-1),5.0038+spec.extra,1e-10);
      for (let i=1;i<spec.centers.length;i++) close(spec.centers[i]-spec.centers[i-1],10.0076,1e-10);
    }
  }
  assert.equal(lengthPlan('length','650,4939').count,64);
  assert.ok(lengthPlan('length','650.4940').error);
});
test('AC-02 count repetition preserves excess and real change resets to minimum',()=>{
  const current = editBody(blank(),'length','57,1357');
  assert.equal(editBody(current,'count','05'),current);
  const updated = editBody(current,'count','4');
  assert.equal(resolveRail(updated).spec.length,40.0304);
  assert.equal(resolveRail(updated).spec.extra,0);
  assert.equal(current.value,'57,1357');
});
test('invalid, nonfinite, zero and excessive inputs never start geometry',()=>{
  for (const driver of ['count','length']) {
    for (const value of ['','.',',','1.','0','-1','1e2','Infinity','NaN','1.12345','1 2','1.1.1','999999']) {
      const invalid = {...blank(),driver,value};
      assert.ok(resolveRail(invalid).errors.length);
      assert.throws(()=>generateRail(wasm,invalid),/dimensions/);
    }
  }
  assert.ok(lengthPlan('count','2.1').error);
  assert.equal(ticks('0,0001'),1);
  assert.equal(ticks('0.00001'),null);
  for (const bad of [{left:'fake'},{base:'other'},{driver:'n'},{independent:'true'}])
    assert.throws(()=>resolveRail({...blank(),...bad}),/invalidFile/);
});
test('AC-02, AC-03 nine end pairs across three bases, independent body and fixed profile',()=>{
  for (const left of kinds) for (const right of kinds) for (const base of variants) {
    const input = {...blank(),driver:'length',value:'57.1357',left,right,leftLength:'3.25',
      rightLength:'7',leftRise:'1.2',rightRise:'3.5',...base};
    const {spec} = resolveRail(input);
    assert.deepEqual(spec.centers,[-20.0152,-10.0076,0,10.0076,20.0152]);
    assert.equal(spec.extra,3.54885);
    const target = control(spec);
    const mesh = generateRail(wasm,input);
    const {stats} = mesh;
    close(stats.max[0]-stats.min[0],57.1357+(left==='none'?0:3.25)+(right==='none'?0:7));
    close(stats.max[2],right==='stop'?3.5:left==='stop'?1.2:0);
    close(stats.volume,target.volume,target.volume*1e-5);
    assert.equal(stats.euler,2);
    const geom = new STLLoader().parse(encodeSTL(mesh));
    try {
      geom.computeBoundingBox();
      for (const bound of ['min','max']) geom.boundingBox[bound].toArray().forEach((v,i)=>close(v,target[bound][i]));
      assert.equal(geom.attributes.position.count,3*stats.triangles);
    } finally { geom.dispose(); }
  }
});
test('AC-03 asymmetric base has no longitudinal extension, default mode preserves choices',()=>{
  const reduced = {...custom,base:'minimal'};
  const a = resolveRail(custom).spec, b = resolveRail(reduced).spec;
  assert.equal(a.base.min,-7.8359);
  assert.equal(a.base.max,19.8359);
  assert.equal(b.base.width,15.6718);
  assert.equal(b.base.thickness,4.5);
  assert.deepEqual(resolveRail({...reduced,base:'expanded'}).spec,a);
  close(generateRail(wasm,custom).stats.volume-generateRail(wasm,reduced).stats.volume,12*4.5*57.1357,.005);
  for (const change of [{positive:'0'},{positive:'-1'},{negative:'100.0001'},{thickness:'0'},
    {width:'15.6718',independent:false},{rightRise:'0'},{leftLength:'-1'},{rightLength:'100.0001'}])
    assert.ok(resolveRail({...custom,...change}).errors.length);
});
test('AC-12 automatic, customised and conflicting local definitions round-trip without drift',()=>{
  assert.deepEqual(parseProject(readFileSync(new URL('../public/example-rail.json',import.meta.url),'utf8')),custom);
  for (const draft of [blank(),custom,{...custom,thickness:'0',value:'3'}]) {
    const original = serialize(draft);
    let restored = original;
    for (let i=0;i<50;i++) restored = serialize(parseProject(restored));
    assert.equal(restored,original);
    assert.deepEqual(resolveRail(parseProject(restored)),resolveRail(draft));
    if (resolveRail(draft).spec) assert.deepEqual(encodeSTL(generateRail(wasm,draft)),
      encodeSTL(generateRail(wasm,parseProject(restored))));
    else assert.deepEqual(resolveRail(draft).errors.map(e=>e.field),['length','thickness']);
  }
  assert.equal(parseProject(serialize({...custom,value:'57,1357'})).value,'57.1357');
  assert.throws(()=>serialize({...blank(),value:''}),/incomplete/);
});
test('AC-12 invalid schema, revisions, extras, types and oversized files fail before replacement',async()=>{
  const original = serialize(custom);
  const file = JSON.parse(original);
  for (const change of [{product:'other'},{schema:2},{catalog:'next'},{reference:'other'},{rules:3},
    {unit:'in'},{clamp:{}},{rail:[custom,custom]},{rail:{...custom,positions:[1]}},
    {rail:{...custom,value:57.1357}},{rail:{...custom,width:undefined}},{rail:{...custom,left:'other'}},
    {rail:{...custom,driver:'count'}},{rail:{...custom,independent:1}}])
    assert.throws(()=>parseProject(JSON.stringify({...file,...change})));
  assert.throws(()=>parseProject('{'),/syntax/);
  assert.throws(()=>parseProject('x'.repeat(byteLimit+1)),/tooLarge/);
  await assert.rejects(readProject({size:byteLimit+1,text:()=>assert.fail()}),/tooLarge/);
  assert.equal(serialize(custom),original);
});
test('invalidation during text editing prevents old workers and old download data',()=>{
  const workers = [], results = [];
  const runner = createRunner(()=>{
    const w = {postMessage(data){this.reply=()=>this.onmessage({data:{...data,model:{}}})},
      terminate(){this.stopped=true}};
    workers.push(w);
    return w;
  },res=>results.push(res));
  runner.run(blank());
  runner.invalidate();
  assert.ok(workers[0].stopped);
  workers[0].reply();
  assert.equal(results.length,1);
  runner.run(custom);
  workers[1].reply();
  assert.equal(runner.current().mode,custom);
  runner.invalidate();
  assert.equal(runner.current(),null);
  runner.dispose();
});
test('rail text parity, static labels and editable field messages',()=>{
  assert.deepEqual(Object.keys(labels.es).sort(),Object.keys(labels.en).sort());
  const html = readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for (const [,key] of html.matchAll(/data-text="(.*?)"/g)) assert.ok(labels.es[key],key);
  for (const key of Object.keys(blank()).filter(k=>!['driver','value'].includes(k))) assert.ok(labels.es[key],key);
});
