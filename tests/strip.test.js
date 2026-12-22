import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripRail,fixture,fixAt,stripCases } from '../scripts/strip-cases.mjs';
import { changeLug,defaultLugs,regenerateLugs,exitEdge } from '../src/lugs.js';
import { newDesign,serializeDesign,parseDesign } from '../src/project.js';
import { createBlock } from '../src/fixing-catalog.js';
import { resolveDesign,regenerateDesignBlock } from '../src/assembly.js';
import { addBlock,changeItem,changeSupport } from '../src/fixings.js';
import { tubeDefaults } from '../src/tube.js';
import { offer } from '../src/availability.js';
import { reserve } from '../src/operations.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { serializeLibrary,parseLibrary } from '../src/library.js';

const codes = rail=>resolveDesign({rail}).errors.map(e=>e.code);
const ok = rail=>assert.deepEqual(codes(rail),[]);
const load = file=>parseDesign(JSON.stringify(file));
const save = d=>JSON.parse(serializeDesign(d));
const ask = (rail,kind)=>offer({rail},'rail',createBlock(kind));
const bySign = sign=>sign<0?'negative':'positive';
const reject = (rail,code)=>{
  assert(codes(rail).includes(code),JSON.stringify(codes(rail)));
  assert.throws(()=>generateDesign(null,{rail}),/dimensions/);
  assert.deepEqual(load(save({rail})).rail,rail);
};

test('P2.1d · instrumental plate, full AMPS support and same envelope with different material',()=>{
  const rail=fixture();
  const {spec}=resolveDesign({rail});
  ok(rail);
  assert.deepEqual(spec.base.strip,{min:-13,max:13,width:26});
  assert.equal(spec.base.width,38);
  assert.deepEqual(spec.corners,[]);
  assert.equal(spec.cuts.length,4);
  for (const cut of spec.cuts) {
    assert.equal(Math.abs(cut.y),14.9987);
    assert(Math.abs(spec.base.max-Math.abs(cut.y)-cut.dy-.5013)<1e-8);
  }
  assert.equal(ask(stripRail(),'amps').state,'ready');
  assert.equal(ask({...rail,blocks:undefined,base:'expanded'},'amps').field,'width');
  const manual=fixAt(stripRail('36'),'holes',0,17.2202);
  reject(manual,'lugFootprint');
  const moved=changeSupport(manual,changeLug(changeLug({...manual,width:'50'},'negative',{reach:'9'}),'positive',{reach:'9'}));
  ok(moved);
  assert.equal(resolveDesign({rail:manual}).spec.base.width,resolveDesign({rail:moved}).spec.base.width);
  assert.deepEqual(moved.blocks,manual.blocks);
});

test('P2.1d · guard on both sides of the strip, exact disk corners and rectangular gaps',()=>{
  for (const sign of [-1,1]) {
    const y=sign*17.2202;
    for (const width of ['41.4603','41.4604','41.4605']) {
      const rail=fixAt(stripRail(width),'holes',0,y);
      if (width==='41.4603') reject(rail,'lugFootprint');
      else ok(rail);
    }
    for (const end of [-1,1]) {
      ok(fixAt(stripRail('40'),'holes',end*8.6114,sign*17.4));
      reject(fixAt(stripRail('40'),'holes',end*8.3114,sign*17.7),'lugFootprint');
      ok(fixAt(stripRail(),'straps',end*15.0114,sign*13));
      reject(fixAt(stripRail(),'straps',end*6.0114,sign*13),'lugFootprint');
      ok(fixAt(stripRail(),'magnet',end*15.0114,sign*13));
      reject(fixAt(stripRail(),'magnet',end*6.0114,sign*13),'faceGap');
    }
    const one=changeLug(stripRail('50'),bySign(sign),{enabled:false});
    assert.equal(ask(one,'amps').state,'ready');
    ok(addBlock(one,'amps'));
    const thin=changeLug(changeLug(stripRail('50'),'positive',{span:'1'}),'negative',{span:'1'});
    assert.equal(ask(thin,'holes').state,'ready');
    ok(addBlock(thin,'holes'));
  }
});

test('P2.1d · two uniform exits, exact contact and adjacent ticks at each shoulder',()=>{
  for (const sign of [-1,1]) for (const end of [-1,1]) {
    const at = x=>fixAt(stripRail('50'),'nuts',end*x,sign*17.2202);
    for (const x of [0,2.4013,2.4014,9.6214,9.6215,15.0114]) {
      const rail=at(x);
      ok(rail);
      const {spec}=resolveDesign({rail});
      const p=spec.cuts[0], path=reserve(spec,p);
      const edge=x<6 ? 25 : 41;
      assert.equal(exitEdge(spec.base,p),sign*edge);
      assert(Math.abs(Math.abs(path.y)+path.dy-edge)<1e-8);
    }
    for (const x of [2.4015,2.4114,6.0114,9.6114,9.6213]) reject(at(x),'lugMouth');
    // M5 head Ø8.5 stays inside the strip, but the mouth is only 8.2 wide.
    const m5=x=>fixAt(stripRail('50'),'nuts',end*x,sign*17.2202,{metric:'M5'});
    ok(m5(1.9014));
    reject(m5(1.9015),'lugMouth');
    ok(m5(10.1214));
    reject(m5(10.1213),'lugMouth');
    const original=at(6.0114);
    const candidate=regenerateDesignBlock({rail:original},'rail','nuts').candidate;
    ok(candidate);
    assert.equal(original.blocks[0].items[0].x,String(end*6.0114));
  }
});

test('P2.1d · growth plus reach limits, one-sided strip, thin shoulders and short body',()=>{
  for (const sign of [-1,1]) {
    const side=bySign(sign), opposite=bySign(-sign);
    const start=changeLug(stripRail('26',{independent:true,[side]:'84',[opposite]:'0'}),opposite,{enabled:false});
    for (const reach of ['0.01','0.0101','15.9999','16']) ok(changeLug(start,side,{reach}));
    reject(changeLug(start,side,{reach:'0.0099'}),'range');
    const large=changeLug(start,side,{reach:'16.0001'});
    reject(large,'lugBudget');
    assert.equal(regenerateLugs(large,side,600456).error,'lugSpace');
    reject({...start,[side]:'84.0001'},'lugBudget');
    ok({...start,[side]:'83.9999'});
    reject({...start,[side]:'0'},'noGrowth');
    const four=changeLug(start,side,{count:4});
    for (const length of ['72.0499','72.05','72.0501']) {
      const rail={...four,driver:'length',value:length};
      if (length==='72.0499') reject(rail,'lugSpace');
      else ok(rail);
    }
  }
  ok(stripRail('183.6718'));
  reject(stripRail('183.6719'),'lugBudget');
  reject({...stripRail(),tube:tubeDefaults()},'tubeLugs');
  assert.equal(ask(stripRail(),'axial').code,'axialBase');
  reject({...stripRail(),blocks:addBlock(newDesign().rail,'axial').blocks},'axialBase');
});

test('P2.1d · preserve both row definitions and manual cuts through changes and v15 library',()=>{
  let original=changeLug(changeLug(stripRail('50'),'negative',{centers:['-16','14']}),
    'positive',{centers:['-14','16']});
  original=changeItem(addBlock(original,'holes'),'holes','p1',{x:'0',y:'17.2202'});
  ok(original);
  const inactive=changeSupport(original,{...original,base:'expanded'});
  const restored=load(save({rail:inactive})).rail;
  const active=changeSupport(restored,{...restored,base:'lugs'});
  assert.deepEqual(active,original);
  const conflict=changeLug(active,'positive',{count:3});
  reject(conflict,'lugCount');
  const {candidate}=regenerateLugs(conflict,'positive',600456);
  const updated=changeSupport(conflict,candidate);
  assert.deepEqual(updated.blocks,original.blocks);
  assert.deepEqual(updated.lugs.negative,original.lugs.negative);
  assert.equal(updated.lugs.positive.centers,null);
  ok(updated);
  const v15=save({rail:original});
  const old=JSON.parse(readFileSync('docs/ejemplo-p2-1c.json','utf8'));
  const historical=JSON.parse(readFileSync('tests/fixtures/p2-a.json','utf8'))[5].project;
  assert.equal(historical.schema,6);
  assert.equal(load(historical).rail.lugs.expanded,undefined);
  const entries=[historical,old,v15].map((project,i)=>({id:'s'+i,title:'Strip '+i,tags:[],project}));
  const library=parseLibrary(serializeLibrary(entries));
  for (const [i,e] of library.entries()) {
    assert.equal(e.project.schema,15);
    assert.deepEqual(load(e.project),load(entries[i].project));
  }
  assert.throws(()=>load({...v15,schema:14,rules:'project-3'}));
  assert.throws(()=>load({...historical,lugs:{...historical.lugs,expanded:true}}));
  assert.throws(()=>load({...v15,rail:{...v15.rail,lugs:{...v15.rail.lugs,expanded:'yes'}}}));
  assert.deepEqual(load(save({rail:{...original,lugs:defaultLugs()}})).rail.lugs,defaultLugs());
});

test('P2.1d · closure sweep, both stops and controls determine admissibility',()=>{
  for (const [key,d] of stripCases()) {
    assert.deepEqual(resolveDesign(d).errors,[],key);
    assert.deepEqual(load(save(d)),d);
    if (!d.clamp) continue;
    assert.equal(d.auxiliaries.length,2);
    const conflicting={...d,rail:{...d.rail,value:d.clamp.control?'9':'8'}};
    assert(resolveDesign(conflicting).errors.some(e=>e.code===(d.clamp.control?'handleAccess':'mountBlocked')));
  }
});
