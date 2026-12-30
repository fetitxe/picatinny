import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { panelCenters } from '../src/panel.js';
import { newDesign,serializeDesign,parseDesign } from '../src/project.js';
import { addBlock,changeItem,changeGeneral,changeSupport } from '../src/fixings.js';
import { createBlock } from '../src/fixing-catalog.js';
import { offer } from '../src/availability.js';
import { resolveDesign,regenerateDesignBlock } from '../src/assembly.js';
import { dual } from '../scripts/dual-cases.mjs';
import { exportFile } from '../src/exports.js';
import { tubeDefaults } from '../src/tube.js';

const rail=newDesign().rail;
const grid=(count,metric='M4')=>({...createBlock('axial'),metric,count,grid:20});
const centers=d=>d.blocks.at(-1).items.map(p=>Number(p.x));
const codes=d=>resolveDesign({rail:d}).errors.map(e=>e.code);
const copy=d=>parseDesign(serializeDesign({rail:d})).rail;
test('Panel · prioritize ends, exact pitch, uniform interior and deterministic lower X',()=>{
  assert.deepEqual(centers(addBlock(rail,grid(2))),[-20,20]);
  assert.deepEqual(centers(addBlock(rail,grid(3))),[-20,0,20]);
  assert.deepEqual(panelCenters(100,3.7,4,()=>true),[-40,-20,20,40]);
  assert.deepEqual(panelCenters(80,3.7,3,()=>true),[-30,-10,30]);
  assert.deepEqual(panelCenters(100,3.7,3,x=>x!==0),[-40,-20,40]);
  assert.deepEqual(panelCenters(100,3.7,3,x=>x!==40),[-30,-10,30]);
  assert.deepEqual(panelCenters(27.42,3.7,2,()=>true),[-10,10]);
  assert.deepEqual(panelCenters(27.4199,3.7,2,()=>true),[]);
});
test('Panel · 64 lengths, both metrics, 2–8 sites and no implicit metric conversion',()=>{
  for(let n=1;n<=64;n++) for(const metric of ['M3','M4']) for(let count=2;count<=8;count++) {
    const base={...rail,value:String(n)};
    const result=offer({rail:base},'rail',grid(count,metric));
    const steps=Math.floor((n*10.0076-(metric==='M3'?5.92:7.42))/20);
    if (steps<count-1) {
      assert.equal(result.state,'dimension');
      continue;
    }
    const xs=centers(result.candidate);
    assert.deepEqual(codes(result.candidate),[]);
    assert.equal(xs.length,count);
    assert.equal(xs[0],-10*steps);
    assert.equal(xs.at(-1),10*steps);
    const gaps=xs.slice(1).map((x,i)=>x-xs[i]);
    assert(gaps.every(g=>g>0 && g%20===0));
    assert(Math.max(...gaps)-Math.min(...gaps)<=20);
  }
  for(const other of [{base:'expanded'},{base:'minimal',tube:tubeDefaults()}])
    assert.equal(offer({rail:{...rail,...other}},'rail',grid(2)).code,other.tube?'axialBase':undefined);
});
test('Panel · keep hand edits, report grid mismatch, repair only one group and reject unsupported sizes',()=>{
  const ready=addBlock(rail,grid(3));
  assert.equal(offer({rail:ready},'rail',grid(2)).candidate.blocks[1].id,'axial-2');
  const moved=changeItem(ready,'axial','p2',{x:'1'});
  assert.deepEqual(codes(copy(moved)),['panelAlignment']);
  assert.throws(()=>exportFile({rail:moved},{}),/dimensions/);
  const expanded=changeSupport(moved,{...moved,base:'expanded'});
  assert.deepEqual(expanded.blocks,moved.blocks);
  assert.deepEqual(codes(expanded),['panelAlignment']);
  const two=changeGeneral(moved,'axial',{count:2});
  assert.deepEqual(two.blocks[0].items,moved.blocks[0].items);
  assert(codes(two).includes('inventory'));
  const d={rail:moved,clamp:dual(3)};
  const repair=regenerateDesignBlock(d,'rail','axial');
  assert.deepEqual(repair.candidate,ready);
  assert.deepEqual(d.clamp,dual(3));
  const short=changeSupport(moved,{...moved,value:'2'});
  assert.deepEqual(short.blocks,moved.blocks);
  assert.equal(regenerateDesignBlock({rail:short},'rail','axial').error,'noSpace');
  const raw=JSON.parse(serializeDesign({rail:ready}));
  for(const patch of [{grid:19},{grid:21},{count:1},{count:9},{metric:'M6'}]){
    const f=structuredClone(raw);
    Object.assign(f.rail.blocks[0],patch);
    assert.throws(()=>parseDesign(JSON.stringify(f)));
  }
  const both=parseDesign(readFileSync('docs/ejemplo-p2-5b.json','utf8'));
  assert.deepEqual(resolveDesign(both).errors,[]);
  assert.deepEqual(centers(both.rail),[-20,0,20]);
  assert(both.clamp.secondBolt);
});
