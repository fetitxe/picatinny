import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guide,hookRail } from '../scripts/hook-cases.mjs';
import { fixAt } from '../scripts/strip-cases.mjs';
import { serializeDesign,parseDesign } from '../src/project.js';
import { serializeLibrary,parseLibrary } from '../src/library.js';
import { resolveDesign,regenerateHook } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { exportFile } from '../src/exports.js';
import { cableGuide } from '../src/control-view.js';
import { defaultBracket } from '../src/bracket.js';
import { selectControl } from '../src/controls.js';
import { defaultZones } from '../src/zones.js';
import { switchLayout } from '../src/fixings.js';
import { lidCases } from '../scripts/lid-cases.mjs';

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

test('P2-E nominal seat, clearance, inventory and reversible two-phase preview',()=>{
  for (const [,d] of lidCases()) {
    good(d);
    assert.deepEqual(file(read(file(d))),file(d));
    const {clamp,mount,inventory}=resolveDesign(d);
    const h=clamp.hook,c=h.cable,l=h.lid;
    const piece=inventory.parts.find(p=>p.id==='hook_lid');
    assert.equal(piece.owner,'clamp');
    near(h.outer-l.left,2.3);
    near(l.right-h.inner,2.3);
    near(l.z-c.z-c.radius,8.3-h.diameter);
    near(l.low+l.lift-c.start-c.radius,8.7-h.diameter);
    const g=cableGuide(h,mount?.x??0);
    for(const t of [0,25,50,75,100,50,0]) {
      g.turn(t);
      near(g.lift,Math.min(15,.3*t));
      near(g.root.children[0].position.z+g.origin.z,c.z+(c.start-c.z)*Math.max(0,t/50-1));
    }
    g.dispose();
  }
});

test('P2-E conflicts specific to skirts, disabled preference, recovery without loss',()=>{
  for(const [k,v] of [['length',7.9999],['length',40.0001],['diameter',1.9999],['diameter',8.0001]])
    reject(design({lid:true,[k]:String(v)}),'range');
  for(const sign of [-1,1]) {
    const off=design({lid:true,x:String(sign*5.6901)});
    reject(off,'hookSupport');
    assert.throws(()=>exportFile(off,{parts:[]}),/dimensions/);
  }
  const rail=hookRail(7,-29);
  good({rail,clamp:guide()});
  reject({rail,clamp:guide({lid:true})},'hookAccess');
  const hole=lid=>fixAt(guide({lid},{clampWidth:'54',clampLength:'48'}),'holes',8,-19);
  good({clamp:hole(false)});
  reject({clamp:hole(true)},'hookFixing');
  const h={lid:true,x:'-2'};
  reject(design(h,{bracket:defaultBracket()}),'hookWall');
  reject(design(h,{zones:defaultZones()}),'hookLayout');
  reject({clamp:switchLayout(guide(h),true)},'hookLayout');
  for(const key of ['knob','cam']) reject({clamp:selectControl(guide(h),key)},'hookControl');
  const draft=design({...h,enabled:false});
  assert.equal(resolveDesign(draft).inventory.parts.length,2);
  assert.deepEqual(read(file(draft)).clamp.hook,draft.clamp.hook);
  const reset=regenerateHook(design({...h,x:'20'}));
  good(reset);
  assert.deepEqual(reset.clamp.hook,guide({lid:true}).hook);
});

test('P2-E v18 remains open, strict v19 and library round trip',()=>{
  const old=JSON.parse(readFileSync('docs/ejemplo-p2-3.json'));
  assert.equal(old.schema,18);
  assert.equal(resolveDesign(read(old)).clamp.hook.lid,undefined);
  const lid=JSON.parse(readFileSync('docs/ejemplo-p2-4.json'));
  assert.deepEqual(read(lid),new Map(lidCases()).get('lid-zip'));
  assert.throws(()=>read({...old,clamp:lid.clamp}));
  for(const value of [0,1,null,'yes',{}]) {
    const bad=structuredClone(lid);
    bad.clamp.hook.lid=value;
    assert.throws(()=>read(bad));
  }
  const projects=[old,lid,file(design({lid:true,enabled:false})),file(design({lid:true,x:'30'}))];
  const entries=projects.map((project,i)=>({project,id:'l'+i,title:'Lid '+i,tags:[]}));
  assert.deepEqual(parseLibrary(serializeLibrary(entries)).map(e=>e.project),projects.map(p=>file(read(p))));
});
