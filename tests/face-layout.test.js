import test from 'node:test';
import assert from 'node:assert/strict';
import { faceMargins, facePositions, floorRemaining } from '../src/face-layout.js';
import { defaultLugs, changeLug, coreHalf } from '../src/lugs.js';
import { surface, short } from '../src/operations.js';
import { defaultClamp } from '../src/assembly.js';
import { newDesign } from '../src/project.js';
import { addBlock, changeSupport, removeBlock } from '../src/fixings.js';

const lugs = {...newDesign().rail,base:'lugs',lugs:defaultLugs()};
const at = (spec,x,y,dx=3,dy=2)=>faceMargins(spec,{x,y,dx,dy});
const ok = ({edge,profile})=>!short(Math.min(edge,profile));

test('P1-G the usable roof ends at the cavity, the base stops at the neck',()=>{
  const openings = [{depth:.5},{depth:4.6},{depth:2}];
  for (const [thickness,clampHeight,target] of [['5.5999','10.9999',.9999],['5.6','11',1],['5.6001','11.0001',1.0001]]) {
    const rail = surface({...newDesign().rail,thickness});
    const clamp = surface({...defaultClamp(),clampHeight});
    for (const spec of [rail,clamp]) assert(Math.abs(floorRemaining(spec,openings)-target)<1e-8);
  }
});

test('P1-G the bottom land may span the root only where a lug is present',()=>{
  const base = surface(lugs);
  for (const sign of [-1,1]) {
    const y = sign*coreHalf;
    assert(ok(at(base,15,y)));
    assert(!ok(at(base,0,y)));
    assert(ok(at(base,0,sign*(coreHalf-2.01))));
    assert(!ok(at(base,0,sign*(coreHalf-2.0099))));
    assert(ok(at(base,9.0214,y)));
    assert(!ok(at(base,9.0213,y)));
    assert(ok(at(base,15,sign*(coreHalf+13.99))));
    assert(!ok(at(base,15,sign*(coreHalf+13.9901))));
  }
  assert(ok(at(base,15,0,8,15)));
  const shifted = surface(changeLug(lugs,'positive',{centers:['-16','11']}));
  assert(!ok(at(shifted,15,0,8,15)));
  assert(ok(at(shifted,15,0,8,7)));
  const single = surface(changeLug(lugs,'negative',{enabled:false}));
  assert(!ok(at(single,15,0,8,15)));
  assert(ok(at(single,15,4,8,10)));
});

test('P1-G the two upper lands follow the true split, including both limits',()=>{
  for (const split of ['-6.7772','0','6.7772']) {
    const spec = surface({...defaultClamp(),split});
    for (const sign of [1,-1]) {
      assert(!ok(at(spec,8,+split+sign*2.3099)));
      assert(ok(at(spec,8,+split+sign*2.31)));
    }
    const [first,second] = facePositions(spec,{dx:3,dy:2},2,[]);
    assert(first[1]>+split && second[1]<+split);
    for (const [x,y] of [first,second]) assert(ok(at(spec,x,y)));
  }
});

test('P1-G changing only the split preserves earlier P0 positions',()=>{
  const wide = {...defaultClamp(),clampLength:'70',clampWidth:'65'};
  const anchored = removeBlock(addBlock(addBlock(wide,'holes'),'inserts'),'holes');
  assert.notDeepEqual(anchored.blocks,addBlock(wide,'inserts').blocks);
  const moved = changeSupport(anchored,{...anchored,split:'6'});
  assert.deepEqual(moved.blocks,anchored.blocks);
});

test('P1-G circular reserve over an inside corner measures the actual chord',()=>{
  const spec = surface(lugs);
  const fits = head=>ok(faceMargins(spec,{x:9.0114,y:coreHalf-4,dx:head,dy:head,head}));
  assert(fits(4.9899));
  assert(fits(4.99));
  assert(!fits(4.9901));
  assert(!fits(5));
});

test('P1-G full-width support, one-sided growth and end limits',()=>{
  const spec = surface({...newDesign().rail,base:'expanded',independent:true,positive:'20',negative:'0',
    right:'free',rightLength:'55'});
  assert(ok(at(spec,27.0128,10)));
  assert(!ok(at(spec,27.0129,10)));
  assert(!ok(at(spec,0,-10)));
  assert(ok(at(spec,0,0)));
  const [[x,y]] = facePositions(spec,{dx:3,dy:2},1,[]);
  assert.equal(x,0);
  assert.equal(y,10);
});
