import test from 'node:test';
import assert from 'node:assert/strict';
import {refactorCases} from '../scripts/refactor-cases.mjs';
import {resolveDesign,axialReport,regenerateDesignBlock} from '../src/assembly.js';
import {serializeDesign,newDesign,parseDesign} from '../src/project.js';
import {createBlock} from '../src/fixing-catalog.js';
import {changeGeneral,changeItem,patchBlock,addBlock} from '../src/fixings.js';
import {operationLimit,offer} from '../src/availability.js';
import {surface,reserve} from '../src/operations.js';

const cases=new Map(refactorCases());
test('Independent groups, longitudinal slots and stepped supports round-trip',()=>{
  for(const [name,d] of cases){
    const text=serializeDesign(d);
    const restored=parseDesign(text);
    assert.deepEqual(resolveDesign(restored).errors,[],name);
    assert.equal(serializeDesign(restored),text);
  }
  const slots=resolveDesign(cases.get('panel-slots')).spec.cuts;
  assert.equal(slots.length,4);
  assert(slots.slice(1).every((p,i)=>p.x-slots[i].x>=40));
});
test('Seat, target, pattern, metric and layout changes have one interpretation',()=>{
  const base=createBlock('axial');
  const slot=patchBlock(base,{style:'slots'});
  assert.equal(slot.travel,'4');
  assert.equal(patchBlock(slot,{style:'holes'}).travel,undefined);
  assert.equal(patchBlock(base,{grid:20}).count,2);
  const target=patchBlock(createBlock('inserts'),{target:'center'});
  assert(!('target' in patchBlock(target,{pattern:'amps'})));
  assert(!('target' in patchBlock(target,{kind:'holes'})));
  const d=newDesign(),spec=surface(d.rail);
  for(const b of [{...base,style:'nuts'},{...slot,travel:''},{...slot,travel:'200'},createBlock('ties')])
    assert.deepEqual(offer(d,'rail',b),operationLimit(d.rail,spec,b));
  const nut={...base,style:'nuts'};
  assert.equal(offer(d,'rail',nut).min,5.4);
  const rail={...d.rail,thickness:'5.4'};
  const ready=offer({rail},'rail',nut);
  const p=resolveDesign({rail:ready.candidate}).spec.cuts[0];
  const channel=reserve(surface(rail),p);
  assert(Math.abs(channel.y+channel.dy-surface(rail).base.max)<1e-8);
});
test('A group report and regeneration never borrow another group’s P1',()=>{
  const {rail}=cases.get('mixed');
  assert.equal(rail.blocks.length,3);
  assert.deepEqual(axialReport({rail},undefined,'axial-2').openings.map(o=>o.touched),[[2],[5]]);
  const moved=changeItem(rail,'axial-2','p1',{x:rail.blocks[0].items[0].x});
  const edited=changeGeneral(moved,'axial-2',{metric:'M4'});
  assert.deepEqual(edited.blocks[1].items,moved.blocks[1].items);
  assert(resolveDesign({rail:edited}).errors.some(e=>e.code==='collision'&&e.block==='axial-2'&&e.otherBlock==='axial'));
  const {candidate}=regenerateDesignBlock({rail:edited},'rail','axial-2');
  assert.deepEqual(resolveDesign({rail:candidate}).errors,[]);
  for(const i of [0,2]) assert.deepEqual(candidate.blocks[i],rail.blocks[i]);
});
test('Only automatic fastening rows shift around a raised head',()=>{
  const d=cases.get('alternate');
  assert.deepEqual(resolveDesign(d).clamp.axes,[-15.0114,15.0114]);
  const centers=['-25.019','25.019'];
  const clamp={...d.clamp,fastening:{count:2,centers}};
  const r=resolveDesign({...d,clamp});
  assert(r.errors.some(e=>e.code==='axialMount'));
  assert.deepEqual(r.clamp.axes,centers.map(Number));
  assert.equal(d.clamp.fastening.centers,null);
});
test('A bridge adds only missing material and keeps the original lug coordinates',()=>{
  const d=cases.get('bridge-false-0'), raw=structuredClone(d);
  const {base}=resolveDesign(d).spec;
  assert(base.stepped);
  for(const side of [-1,1]){
    const row=base.pads.filter(p=>p.side===side);
    row.slice(1).forEach((p,i)=>assert(p.x-p.length/2>=row[i].x+row[i].length/2-1e-8));
  }
  assert.deepEqual(d,raw);
  assert.equal(base.pads.find(p=>p.x===0&&p.side===-1).reach,31);
});
test('The slot sweep is reserved at every point, including the two ends',()=>{
  const d=cases.get('slotsM4'), a=d.rail.blocks[0].items[0];
  const added=addBlock(d.rail,{...createBlock('axial'),style:'holes'});
  const conflict=changeItem(added,'axial-2','p1',{x:String(Number(a.x)+6)});
  assert(resolveDesign({rail:conflict}).errors.some(e=>e.code==='collision'));
});
