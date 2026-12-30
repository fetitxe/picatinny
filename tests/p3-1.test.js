import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseDesign,newDesign,serializeDesign} from '../src/project.js';
import {changeDesignSupport,changeDesignBlock,regenerateFastening,regenerateDesignBlock,
  regenerateHook,regenerateBracket,resolveDesign,defaultClamp} from '../src/assembly.js';
import {changeSupport,changeItem,addBlock,switchLayout} from '../src/fixings.js';
import {loopDefaults,autoChord} from '../src/tube.js';
import {createBlock} from '../src/fixing-catalog.js';
import {defaultHook} from '../src/hook.js';
import {defaultBracket} from '../src/bracket.js';
import {controlObstacle} from '../src/controls.js';
import {offer} from '../src/availability.js';
import {exportFile} from '../src/exports.js';
import {withStop} from '../src/auxiliary.js';

const sample=id=>parseDesign(readFileSync('docs/p3-0/'+id+'.json','utf8'));
const roundTrip=d=>parseDesign(serializeDesign(d));
const codes=d=>resolveDesign(d).errors.map(e=>e.code);
const a=sample('A'), b=sample('B');
const tube=(r,patch)=>changeDesignSupport({rail:r},'rail',{...r,tube:{...r.tube,...patch}});
const diameter=(r,value)=>tube(r,{diameter:value,chord:autoChord(value)});
const ys=r=>r.blocks[0].items.map(i=>Number(i.y));
const clamp={...defaultClamp(),adjustment:null};
const bar={...newDesign().rail,base:'expanded',width:'150',value:'3'};
const strap=(x,y)=>changeItem(addBlock(bar,{...createBlock('ties'),count:1}),'ties','p1',{x:String(x),y:String(y)});

test('P3.1 A · direct, empty, incomplete and equivalent values, whole row or original',()=>{
  const direct=diameter(a.rail,'40');
  assert.deepEqual(ys(direct),[-26,26]);
  for(const path of [['','4','40'],['35','40'],['40.0'],['40,0']]){
    const rail=path.reduce(diameter,a.rail);
    assert.deepEqual(rail.blocks,direct.blocks);
    assert.deepEqual(codes({rail}),[]);
  }
  assert.deepEqual(changeSupport(a.rail,{...a.rail,tube:direct.tube}),direct);
  assert.equal(diameter(a.rail,'35').blocks,a.rail.blocks);
  const blocked=diameter(a.rail,'55');
  assert.equal(blocked.blocks,a.rail.blocks);
  assert.deepEqual(codes({rail:blocked}),['tubeAccess','tubeAccess']);
  assert.deepEqual(diameter(roundTrip({rail:blocked}).rail,'40'),direct);
  const manual=changeItem(a.rail,'holes','p1',{x:'2'});
  const conflict=diameter(manual,'40');
  assert.equal(conflict.blocks,manual.blocks);
  assert.deepEqual(roundTrip({rail:conflict}).rail,conflict);
  assert.deepEqual(codes({rail:conflict}),['tubeAccess','tubeAccess']);
});

test('P3.1 A · bridge, tunnel paths and independent automatic and manual siblings',()=>{
  const side=tube(a.rail,{band:true,x:'-18'});
  assert.equal(side.blocks,a.rail.blocks);
  const bridge=tube(side,{x:'0'});
  const tunnel=tube(a.rail,{loops:{...loopDefaults(),count:1}});
  for(const rail of [bridge,tunnel,tube(bridge,{x:'-14'})]){
    assert.deepEqual(codes({rail}),[]);
    assert.deepEqual(rail.blocks[0].items.length,2);
  }
  assert.notDeepEqual(bridge.blocks,side.blocks);
  assert.notDeepEqual(tunnel.blocks,a.rail.blocks);
  assert.notDeepEqual(tube(bridge,{x:'-14'}).blocks,bridge.blocks);
  const mixed=addBlock({...a.rail,width:'92'},'ties');
  for(const start of [mixed,changeItem(mixed,'ties','p1',{x:'3'})]){
    const rail=diameter(start,'40');
    assert.equal(rail.blocks[1],start.blocks[1]);
    assert.notDeepEqual(rail.blocks[0],start.blocks[0]);
    assert.deepEqual(codes({rail}),[]);
    assert.deepEqual(roundTrip({rail}).rail,rail);
  }
});

test('P3.1 · advanced adjustment changes slots, same decision for offer, edit and reset',()=>{
  const op={...createBlock('axial'),style:'slots',travel:'10',count:3};
  const source=addBlock({...newDesign().rail,adjustment:'-0.2'},op);
  const base={...newDesign().rail,adjustment:'0.4'};
  const r=changeDesignSupport({rail:source},'rail',{...source,adjustment:'0.4'});
  assert.deepEqual(codes({rail:r}),[]);
  assert.notDeepEqual(r.blocks,source.blocks);
  assert.deepEqual(r,offer({rail:base},'rail',op).candidate);
  assert.deepEqual(r,changeDesignBlock({rail:addBlock(base,{...op,count:2})},'rail','axial',{count:3}));
  assert.deepEqual(r,regenerateDesignBlock({rail:r},'rail','axial').candidate);
  const manual=changeItem(source,'axial','p1',{x:'-22.86'});
  const locked=changeDesignSupport({rail:manual},'rail',{...manual,adjustment:'0.4'});
  assert.equal(locked.blocks,manual.blocks);
  assert(codes({rail:locked}).includes('edgeConflict'));
});

test('P3.1 B · both repair orders, unchanged siblings, draft recovery, CAD lock',()=>{
  const text=serializeDesign(b);
  let final;
  for(const first of ['rail','clamp']){
    let d=b;
    for(const part of [first,first==='rail'?'clamp':'rail']){
      const {candidate}=part==='rail'?regenerateDesignBlock(d,'rail','axial-2'):regenerateFastening(d);
      assert(candidate);
      assert.equal(serializeDesign(b),text);
      if(part==='rail') for(const i of [0,2]) assert.equal(candidate.blocks[i],d.rail.blocks[i]);
      const next={...d,[part]:candidate};
      if(first===part){
        assert.deepEqual(codes(next),part==='rail'?['boltMotion','boltPitch','noMount']:['collision']);
        assert.throws(()=>exportFile(next,{}),/dimensions/);
        if(first==='rail') assert.equal(next.clamp,b.clamp);
        else assert.equal(next.rail,b.rail);
      }
      d=roundTrip(next);
      assert.deepEqual(next,d);
    }
    assert.deepEqual(codes(d),[]);
    assert.deepEqual(resolveDesign(d).clamp.axes,[-15.0114,15.0114]);
    final??=d;
    assert.deepEqual(d,final);
  }
});

test('P3.1 · no substitute for unavailable mounting, including the full cam sweep',()=>{
  const manual={...clamp,control:'cam',fastening:{count:1,centers:['0']}};
  const d={rail:strap(11,-55),clamp:manual};
  const {spec,clamp:{drive,closure}}=resolveDesign(d);
  for(const pose of ['closed','open'])
    assert.equal(controlObstacle(drive,spec.cuts[0],0,closure.z,pose),undefined);
  assert.equal(regenerateFastening(d).error,'armBlocked');
  assert.equal(regenerateFastening({...d,rail:strap(0,40)}).error,'boltAccess');
  assert.equal(regenerateFastening({...d,rail:strap(0,-40)}).error,'handleAccess');
  const short={...b,rail:{...b.rail,value:'1'}};
  assert(!regenerateDesignBlock(short,'rail','axial-2').candidate);
  assert(!regenerateFastening(short).candidate);
  for(const control of ['cam','knob']){
    const small={...manual,control,fastening:{count:2,centers:['0','1']}};
    assert(!regenerateFastening({clamp:small}).candidate);
    const long={...small,clampLength:'100'};
    const fixed=regenerateFastening({clamp:long}).candidate;
    assert.deepEqual(resolveDesign({clamp:fixed}).clamp.axes,[-45.0342,45.0342]);
    const rail={...strap(45,-55),value:'11'};
    const repair=regenerateFastening({rail,clamp:long});
    if (control==='cam') assert.equal(repair.error,'handleAccess');
    else {
      const row=resolveDesign({rail,clamp:repair.candidate});
      assert.deepEqual(row.errors,[]);
      assert.equal(row.clamp.axes.length,2);
      for(const x of row.clamp.axes)
        assert.equal(controlObstacle(row.clamp.drive,row.spec.cuts[0],x+row.mount.x,row.clamp.closure.z),undefined);
    }
  }
  assert(!regenerateFastening(withStop({rail:{...bar,value:'3'},clamp:manual},'left',true)).candidate);
});

test('P3.1 · a separate collision does not suppress alternative closure rows',()=>{
  let body={...clamp,clampLength:'45',clampWidth:'56',fastening:{count:2,centers:['0','1']}};
  const hole={...createBlock('holes'),count:1};
  for(const key of ['holes','holes-2'])
    body=changeItem(addBlock(body,hole),key,'p1',{x:'-15',y:'-18'});
  const reset=regenerateFastening({clamp:body});
  assert.equal(reset.candidate.blocks,body.blocks);
  const next=roundTrip({clamp:reset.candidate});
  assert.deepEqual(codes(next),['collision']);
  assert.deepEqual(resolveDesign(next).clamp.axes,[0,10.0076]);
  const final=regenerateDesignBlock(next,'clamp','holes').candidate;
  assert.deepEqual(codes({clamp:final}),[]);
  const lock=changeItem(addBlock({...clamp,clampWidth:'56',fastening:{count:1,centers:['1']}},hole),
    'holes','p1',{x:'0',y:'-18'});
  assert.equal(regenerateFastening({clamp:lock}).error,'repairCuts');
});

test('P3.1 · a lost face and unrelated conflicts survive repair of another group',()=>{
  const top=addBlock({...clamp,clampWidth:'48',clampLength:'46',split:'6'},{...createBlock('magnet'),count:1});
  const moved=changeItem(top,'magnet','p1',{x:'0',y:'0'});
  const lost=switchLayout(moved,true);
  const d={rail:b.rail,clamp:lost};
  assert(codes(d).includes('pendingFace'));
  const repaired=regenerateDesignBlock(d,'rail','axial-2').candidate;
  assert(repaired);
  assert.equal(lost.tripart.pending.length,1);
  assert.deepEqual(roundTrip({rail:repaired,clamp:lost}).clamp,lost);
  const reset=regenerateDesignBlock(d,'clamp','magnet').candidate;
  assert.deepEqual(codes({rail:d.rail,clamp:reset}),['collision']);
  assert.deepEqual(codes({rail:repaired,clamp:reset}),[]);
  const h={rail:b.rail,clamp:{...clamp,hook:{...defaultHook(),x:'42'}}};
  assert.deepEqual(codes(regenerateHook(h)),['collision']);
  const w={rail:b.rail,clamp:{...clamp,bracket:{...defaultBracket(),through:true,point:{x:'9',z:'9'}}}};
  assert.deepEqual(codes(regenerateBracket(w)),['collision']);
});
