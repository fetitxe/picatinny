import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {centerGroup,sampleBody,plate,centerCases} from '../scripts/center-cases.mjs';
import {resolveDesign,regenerateDesignBlock,clampSections} from '../src/assembly.js';
import {newDesign,parseDesign,serializeDesign} from '../src/project.js';
import {offer} from '../src/availability.js';
import {addBlock,switchLayout,changeGeneral,changeSupport,changeItem} from '../src/fixings.js';
import {remaining} from '../src/central.js';
import {exportFile} from '../src/exports.js';
import {fixAt} from '../scripts/strip-cases.mjs';

const read=file=>parseDesign(JSON.stringify(file));
const save=d=>JSON.parse(serializeDesign(d));
const copy=clamp=>read(save({clamp})).clamp;
const codes=clamp=>resolveDesign({clamp}).errors.map(e=>e.code);
const changed=(body,y)=>changeItem(body,'inserts','p1',{y:String(y)});
test('P2-G · all cases keep positions and contact plane, straight is the default',()=>{
  let n=0;
  for(const [key,d] of centerCases()) {
    const a=resolveDesign(read(save(d))), b=resolveDesign({...d,clamp:{...d.clamp,vJoint:false}});
    assert.deepEqual(a.errors,[],key);
    assert.deepEqual(a.mount,b.mount);
    assert.deepEqual(a.clamp.zones,b.clamp.zones);
    assert.deepEqual(a.clamp.raised,b.clamp.raised);
    const plain=clampSections(b.clamp);
    for(const [i,p] of clampSections(a.clamp).entries()) {
      if(d.clamp.vJoint) {
        const joins=a.clamp.tripart?.active && i===1?2:1;
        assert.equal(p.length-plain[i].length,3*joins);
        assert.deepEqual(p.filter(([,z])=>z<9||z>11.4),plain[i]);
      } else assert.deepEqual(p,plain[i]);
    }
    n++;
  }
  assert.equal(n,57);
});
test('P2-G · each interface clears the roof, detects cuts on the receiving side',()=>{
  for(let i=0;i<4;i++) {
    const b=sampleBody(i);
    const short={...b,clampHeight:'17.7999'};
    assert.deepEqual(codes(copy(short)),['jointHeight']);
    assert.throws(()=>exportFile({clamp:short},{}),/dimensions/);
    assert.deepEqual(codes({...b,clampHeight:'17.8'}),[]);
    for(const sign of i%2?[1,-1]:[1]) {
      const magnet=fixAt(b,'magnet',0,sign*(i%2?12:5.7));
      assert.deepEqual(codes({...magnet,vJoint:false}),[]);
      assert(codes(magnet).includes('guideConflict'));
      assert.deepEqual(codes({...magnet,clampHeight:'21'}),[]);
    }
  }
});
test('P2-G · catalog walls, lower channel, zone gap and raised closure with 1 mm floor',()=>{
  for(const [metric,y,h] of [['M3',2.69,13.4],['M4',1.34,14.4],['M5',.44,16.2]]) {
    const b=addBlock(sampleBody(1),centerGroup(metric,1));
    for(const sign of [-1,1]) {
      assert.deepEqual(codes(changed(b,sign*y)),[]);
      assert(codes(changed(b,sign*Number((y+.0001).toFixed(4)))).includes('centerMargin'));
    }
    const at=v=>({...b,vJoint:false,clampHeight:v.toFixed(4)});
    assert.deepEqual(codes(at(h)),[]);
    assert(codes(at(h-.0001)).includes('centerFloor'));
    const s=addBlock({...sampleBody(3),secondBolt:true},centerGroup(metric,1));
    const high=changeItem(s,'inserts','p1',{x:'16'});
    const height=h+5.75;
    assert.deepEqual(codes({...high,clampHeight:height.toFixed(4)}),[]);
    assert(codes({...high,clampHeight:(height-.0001).toFixed(4)}).includes('centerFloor'));
    const spec=resolveDesign({clamp:s}).clamp;
    assert(Math.abs(remaining(spec,spec.cuts[0])-(12.6-spec.cuts[0].depth-.5))<1e-8);
  }
  const b=addBlock({...sampleBody(3),vJoint:false},centerGroup('M5',1));
  assert.deepEqual(codes({...b,clampHeight:'13.7'}),[]);
  assert(codes({...b,clampHeight:'13.6999'}).includes('zoneFloor'));
});
test('P2-G · only explicit reassignment changes the group, independent regeneration',()=>{
  const {clamp}=plate();
  for(const source of [clamp,addBlock(sampleBody(3),centerGroup())]){
    const lost=copy(switchLayout(source,false));
    assert.deepEqual(lost.blocks,source.blocks);
    assert(codes(lost).includes('centerOnly'));
    assert.equal(regenerateDesignBlock({clamp:lost},'clamp','inserts').error,'checkInputs');
    assert.deepEqual(changeSupport(lost,{...lost,clampLength:'48'}).blocks,source.blocks);
    assert.deepEqual(switchLayout(lost,true),source);
    assert.deepEqual(lost.zones,source.zones);
    assert.throws(()=>exportFile({clamp:lost},{}),/dimensions/);
    const wider={...lost,clampWidth:'60'};
    const side=changeGeneral(wider,'inserts',{target:null});
    if (source===clamp) {
      assert.deepEqual(side.blocks[0].items,source.blocks[0].items);
      assert(codes(side).includes('profileConflict'));
    }
    const regen=regenerateDesignBlock({clamp:side},'clamp','inserts').candidate;
    assert.deepEqual(codes(regen),[]);
    assert.equal(regen.split,source.split);
    assert.deepEqual(regen.zones,source.zones);
  }
});
test('P2-G · selectable quantities and strict v22 with historical v21 read only',()=>{
  const old=JSON.parse(readFileSync('docs/ejemplo-p2-5b.json'));
  assert.equal(save(read(old)).schema,22);
  assert(!read(old).clamp.vJoint);
  assert.throws(()=>read({...old,clamp:{...old.clamp,vJoint:true}}));
  for (const i of [1,3]) for (const metric of ['M3','M4','M5']) for(let n=1;n<=8;n++){
    const d={clamp:{...sampleBody(i),clampLength:'110'}};
    const p=offer(d,'clamp',centerGroup(metric,n));
    assert.equal(p.state,'ready');
    assert.equal(p.candidate.blocks[0].items.length,n);
    assert(p.candidate.blocks[0].items.every(u=>u.y==='0'));
    assert.deepEqual(codes(copy(p.candidate)),[]);
  }
  const f=save(plate());
  for(const patch of [{target:'side'},{count:9},{kind:'holes'},{pattern:'amps',angle:0,count:4}]) {
    const raw=structuredClone(f);
    Object.assign(raw.clamp.blocks[0],patch);
    assert.throws(()=>read(raw));
  }
  assert.throws(()=>read({...f,rail:{...newDesign().rail,blocks:f.clamp.blocks}}));
  assert.throws(()=>read({...f,clamp:{...f.clamp,vJoint:1}}));
  assert.equal(offer({clamp:sampleBody(0)},'clamp',centerGroup()).code,'centerOnly');
});
