import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {edgeView} from '../src/edge-view.js';
import {resolveDesign,defaultClamp} from '../src/assembly.js';
import {serializeDesign,newDesign,parseDesign} from '../src/project.js';
import {chooseAttachment,activeAttachment} from '../src/appendage.js';
import {bodyMinimum} from '../src/fastening.js';
import {createBlock} from '../src/fixing-catalog.js';
import {addBlock,switchLayout,changeGeneral,changeItem} from '../src/fixings.js';
import {defaultZones} from '../src/zones.js';
import {tubeDefaults,autoChord,loopDefaults,tubeFeatures} from '../src/tube.js';

const {rail}=newDesign(), clamp={...defaultClamp(),adjustment:null};
const check=d=>{
  const copy=parseDesign(serializeDesign(d));
  const result=resolveDesign(copy);
  assert.deepEqual(result.errors,[]);
  return result;
};
const reject=(d,code)=>assert(resolveDesign(d).errors.some(e=>e.code===code),code);
const fastening=(count,...xs)=>({count,centers:xs.length?xs.map(String):null});

test('Edge-only silhouette follows the local camera and releases its children',()=>{
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(4,4,10,64));
  const overlay=edgeView(mesh,0xffffff);
  const contour=overlay.lines.children[0].geometry;
  overlay.update(new THREE.Vector3(1,0,0));
  const n=contour.drawRange.count;
  assert(n>0 && Number.isFinite(n));
  const side=contour.index.array.slice(0,n);
  mesh.rotation.y=.6;
  overlay.update(new THREE.Vector3(1,0,0));
  assert.notDeepEqual(side,contour.index.array.slice(0,n));
  overlay.dispose();
  assert.equal(mesh.children.length,0);
});

test('A common selector retains both drafts without discarding intermediate values',()=>{
  const h=chooseAttachment(clamp,'hook').next;
  h.hook.x='1.5';
  const w=chooseAttachment(h,'bracket').next;
  assert.equal(activeAttachment(w),'bracket');
  const copy=parseDesign(serializeDesign({clamp:w}));
  assert.deepEqual(chooseAttachment(copy.clamp,'hook').next.hook,h.hook);
  assert.equal(chooseAttachment({...h,hook:{...h.hook,x:'-'}},'none').incomplete,'hook');
});

test('Tube seat on minimal Rail, independent bridge and transverse tunnels',()=>{
  assert.equal(autoChord('15'),'12');
  assert.equal(autoChord('80'),'15.6718');
  for(const band of [true,false]) for(const enabled of [true,false]){
    const tube={...tubeDefaults(),automatic:true,diameter:'120',band,loops:{...loopDefaults(),enabled}};
    const r=check({rail:{...rail,tube}});
    const {pads,tunnels,strip}=tubeFeatures(r.spec);
    assert.equal(pads.length,band?2:0);
    assert.equal(strip.width,15.6718);
    assert.equal(tunnels.length,enabled?2:0);
    assert.equal(r.inventory.parts.length,band?2:1);
    if(band&&enabled) assert(r.spec.tube.loops.every(s=>Math.abs(s.x)-s.dx>10));
    if(enabled) reject({rail:{...rail,tube,thickness:'1.81'}},'loopHeight');
  }
});

test('Flat axial variants and metrics share placement and reserve installed heads only',()=>{
  for(const base of ['minimal','expanded']) for(const metric of ['M3','M4','M5']) {
    for(const style of ['holes','counterbore','countersink']){
      const block={...createBlock('axial'),metric,style,count:3};
      const d=addBlock({...rail,base,value:'9'},block);
      const points=check({rail:d}).spec.cuts;
      assert.equal(points.length,3);
      assert(points.every(p=>p.y===0 && (style==='holes'?p.headRadius===0:p.headRadius>0)));
      if(style==='countersink') assert(points.every(p=>p.headTop<-2.9972 && p.cone>0));
      reject({rail:{...d,tube:tubeDefaults()}},'axialBase');
    }
  }
});

test('Lower closure positions use real slots, counts and independent swept volumes',()=>{
  for(const control of ['standard','m3','knob','cam']) {
    const body={...clamp,...(control==='standard'?{}:control==='m3'?{bolt:'M3'}:{control}),clampLength:'135'};
    const result=check({rail:{...rail,value:'18'},clamp:{...body,fastening:fastening(3)}});
    assert.equal(result.clamp.axes.length,3);
    for(const x of result.clamp.axes) assert(result.spec.centers.some(v=>Math.abs(v-result.mount.x-x)<1e-8));
    if(body.control) reject({clamp:{...body,fastening:fastening(2,0,10.0076)}},'boltMotion');
    reject({clamp:{...body,fastening:fastening(2,0,11)}},'boltPitch');
    const changed={clamp:{...body,fastening:fastening(3,0,10.0076)}};
    reject(parseDesign(serializeDesign(changed)),'boltMismatch');
  }
  const segmented={...clamp,zones:defaultZones(),fastening:fastening(2)};
  reject({clamp:segmented},'boltSpace');
  check({rail,clamp:{...segmented,clampLength:'32.0152'}});
  check({clamp:{...clamp,clampLength:'250',fastening:fastening(25)}});
  reject({clamp:{...clamp,clampLength:'250',fastening:fastening(26)}},'boltSpace');
});

test('A projecting head is a warning. A missing seat or guide is an error',()=>{
  for(const tri of [false,true]) for(const m3 of [false,true]){
    const c=switchLayout({...clamp,...(m3?{bolt:'M3'}:{})},tri);
    const {width,height}=bodyMinimum(c);
    const piece={...c,clampWidth:String(width),clampHeight:String(height)};
    assert(check({clamp:piece}).warnings.some(w=>w.code==='exposedHardware'));
    reject({clamp:{...piece,clampWidth:(width-.0001).toFixed(4)}},'range');
    reject({clamp:{...piece,vJoint:true}},'jointHeight');
  }
});

test('A strap can cross the edge of a pad or the upper body between pads',()=>{
  for(const tri of [false,true]){
    const c=switchLayout({...clamp,clampLength:'64',clampWidth:'64'},tri);
    const band=changeGeneral(addBlock(c,'ties'),'ties',{count:1});
    reject({clamp:changeItem(band,'ties','p1',{x:'0'})},'closureReserve');
    for(const x of ['10','20','21','22']){
      const d=changeItem(band,'ties','p1',{x});
      const plain=check({clamp:d}), segmented=check({clamp:{...d,zones:defaultZones()}});
      assert.equal(plain.clamp.cuts[0].x,segmented.clamp.cuts[0].x);
    }
  }
});
