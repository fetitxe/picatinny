import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guide,hookCases,hookRail } from '../scripts/hook-cases.mjs';
import { fixAt } from '../scripts/strip-cases.mjs';
import { newDesign,serializeDesign,parseDesign } from '../src/project.js';
import { serializeLibrary,parseLibrary } from '../src/library.js';
import { resolveDesign,regenerateHook } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { cableClearance,hookSection,hookConflict } from '../src/hook.js';
import { cableGuide } from '../src/control-view.js';
import { defaultBracket } from '../src/bracket.js';
import { selectControl } from '../src/controls.js';
import { defaultZones } from '../src/zones.js';
import { switchLayout } from '../src/fixings.js';
import { withStop } from '../src/auxiliary.js';

const file=d=>JSON.parse(serializeDesign(d));
const read=f=>parseDesign(JSON.stringify(f));
const good=d=>assert.deepEqual(resolveDesign(d).errors,[]);
const reject=(d,code)=>{
  const {errors}=resolveDesign(d);
  assert(errors.some(e=>e.code===code),JSON.stringify(errors));
  assert.throws(()=>generateDesign(null,d),/dimensions/);
  assert.deepEqual(file(read(file(d))),file(d));
};
const design=(h,body)=>({clamp:guide(h,body)});
const near=(a,b)=>assert(Math.abs(a-b)<1e-8);

test('P2-D open throat, root, floor contact, two solids, full interval of diameters',()=>{
  for (const [,d] of hookCases()) {
    good(d);
    assert.deepEqual(file(read(file(d))),file(d));
    const {clamp,inventory}=resolveDesign(d);
    const h=clamp.hook,c=h.cable;
    assert.equal(h.y,-clamp.width/2);
    near(h.y-h.outer-3,h.diameter+.6);
    near(h.inner-h.y,3);
    near(h.top-clamp.top,10);
    near(h.lip-h.floor,5);
    near(h.floor-clamp.top,3);
    near(c.z-c.radius,h.floor);
    near(c.start-c.radius,h.top+.3);
    near(c.hi-c.lo,h.length+20);
    assert.equal(hookSection(h).length,8);
    assert.deepEqual(inventory.parts.filter(p=>p.owner==='clamp').map(p=>p.id),['clamp_a','clamp_b']);
  }
  for(const [k,v] of [['length',7.9999],['length',40.0001],['diameter',1.9999],['diameter',8.0001]])
    reject(design({[k]:String(v)}),'range');
  for(const sign of [-1,1]) {
    good(design({x:String(sign*5.69)}));
    reject(design({x:String(sign*5.6901)}),'hookSupport');
    good(design({x:String(sign*6)},{finish:'plain'}));
    reject(design({x:String(sign*6.0001)},{finish:'plain'}),'hookSupport');
  }
  for(const key of ['diameter','length','x']) {
    const d=design({[key]:''});
    assert(resolveDesign(d).errors.some(e=>e.code==='decimal'));
    assert.throws(()=>serializeDesign(d));
  }
});

test('P2-D hidden obstacle halfway through insertion and removal, both endpoints clear',()=>{
  const h=resolveDesign(design()).clamp.hook,c=h.cable;
  const z=(c.start+c.z)/2;
  const box={x0:10,x1:11,y0:c.y-.2,y1:c.y+.2,z0:z-.2,z1:z+.2};
  for (const t of [c.z,c.start]) assert(cableClearance({...c,start:t,z:t},box)>.5);
  assert.equal(cableClearance(c,box),0);
  assert.equal(cableClearance(c,{...box,x0:17,x1:18}),1);
  near(cableClearance(c,{...box,y0:h.y,y1:h.inner}),.3);
  assert(hookConflict(h,{x:10,y:c.y,dx:1,dy:1}));
  assert(!hookConflict(h,{x:10,y:c.y,dx:1,dy:1,headHeight:1}));
});

test('P2-D vertical bands obstruct closure, lip or cable only, admissible slot and stops',()=>{
  for(const enabled of [false,true]) reject({rail:hookRail(0,-28),clamp:guide({enabled})},'mountBlocked');
  for(const [x,y] of [[7,-26],[10,-21]]) {
    const rail=hookRail(x,y);
    good({rail,clamp:guide({enabled:false})});
    reject({rail,clamp:guide()},'hookAccess');
  }
  for (const y of [-28,25]) good({rail:hookRail(10,y),clamp:guide()});
  const d={rail:hookRail(10,-21,'5'),clamp:guide()};
  good(d);
  assert.equal(resolveDesign(d).mount.x,-10.0076);
  assert.equal(d.rail.blocks[0].items[0].x,'10');
  const stop=n=>withStop({rail:{...newDesign().rail,value:String(n)},clamp:guide()},'left',true);
  reject(stop(3),'stopClamp');
  good(stop(5));
  const body={clampWidth:'54',clampLength:'48'};
  for (const kind of ['holes','nuts','slots','inserts']) {
    const clamp=fixAt(guide({},body),kind,8,-23);
    reject({clamp},'hookFixing');
  }
  good({clamp:fixAt(guide({},body),'holes',10,-20)});
});

test('P2-D face loss, shared bracket, alternative closures, preservation and isolated centring',()=>{
  const d=new Map(hookCases()).get('hook-clear1'), a=d.clamp;
  const tripart=switchLayout(a,true);
  reject({clamp:tripart},'hookLayout');
  const back=switchLayout(read(file({clamp:tripart})).clamp,false);
  assert.deepEqual(back.hook,a.hook);
  good({clamp:back});
  reject(design({x:'1'},{zones:defaultZones()}),'hookLayout');
  for(const key of ['knob','cam']) reject({clamp:selectControl(a,key)},'hookControl');
  const bracket={...defaultBracket(),through:true,point:{x:'2',z:'9'}};
  reject(design({x:'1'},{bracket}),'hookWall');
  const b=design({x:'1',enabled:false},{bracket});
  good(b);
  assert.deepEqual(read(file(b)).clamp.hook,b.clamp.hook);
  assert.equal(regenerateHook(b),undefined);
  const bad={clamp:{...a,hook:{...a.hook,x:'30'},bracket:{...bracket,enabled:false}}};
  const reset=regenerateHook(bad);
  good(reset);
  assert.equal(reset.clamp.hook.x,null);
  assert.equal(reset.clamp.blocks,a.blocks);
  assert.equal(reset.clamp.bracket,bad.clamp.bracket);
  assert.equal(bad.clamp.hook.x,'30');
  assert.equal(regenerateHook(design({length:'40',x:'12'})),undefined);
});

test('P2-D strict v23 migration and library with disabled or conflicting hooks',()=>{
  const old=JSON.parse(readFileSync('docs/ejemplo-p2-2.json'));
  assert.equal(old.schema,17);
  const previous=read(old);
  assert.equal(previous.clamp.hook,undefined);
  assert.equal(file(previous).schema,23);
  const current=file(design({x:'2'}));
  assert.throws(()=>read({...current,schema:17,rules:'project-6'}));
  const items=[old,current,file(design({x:'-22'})),file(design({enabled:false}))].map((project,i)=>
    ({project,id:'h'+i,title:'Hook '+i,tags:[]}));
  const entries=parseLibrary(serializeLibrary(items));
  assert.deepEqual(entries.map(e=>e.project),items.map(e=>file(read(e.project))));
  for (const patch of [{enabled:1},{length:14},{diameter:null},{x:0},{angle:90},{side:'b'}])
    assert.throws(()=>read({...current,clamp:{...current.clamp,hook:{...current.clamp.hook,...patch}}}));
  assert.deepEqual(read(JSON.parse(readFileSync('docs/ejemplo-p2-3.json'))),new Map(hookCases()).get('hook-zip'));
});

test('P2-D finite travel in assembly coordinates, independent of exported geometry',()=>{
  const {clamp,mount}=resolveDesign(new Map(hookCases()).get('hook-offset'));
  const h=clamp.hook,c=h.cable;
  const g=cableGuide(h,mount.x);
  near(g.origin.x,mount.x+h.x);
  near(g.origin.y,c.y);
  near(g.origin.z,c.z);
  const [cable]=g.root.children;
  near(cable.geometry.parameters.height,h.length+20);
  for(const p of [100,50,0,50,100]) {
    g.turn(p);
    near(cable.position.z+g.origin.z,c.z+(c.start-c.z)*p/100);
  }
  g.dispose();
});
