import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveDesign,regenerateBracket } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { switchLayout } from '../src/fixings.js';
import { defaultZones } from '../src/zones.js';
import { selectControl } from '../src/controls.js';
import { postGuide } from '../src/control-view.js';
import { parseDesign,serializeDesign } from '../src/project.js';
import { parseLibrary,serializeLibrary } from '../src/library.js';
import { blockedRail,bracketCases,carrier,manual } from '../scripts/bracket-cases.mjs';
import { fixAt } from '../scripts/strip-cases.mjs';

const file=d=>JSON.parse(serializeDesign(d));
const read=f=>parseDesign(JSON.stringify(f));
const good=d=>assert.deepEqual(resolveDesign(d).errors,[]);
const reject=(d,code)=>{
  const {errors}=resolveDesign(d);
  assert(errors.some(e=>e.code===code),JSON.stringify(errors));
  assert.throws(()=>generateDesign(null,d),/dimensions/);
  assert.deepEqual(file(read(file(d))),file(d));
};
const design=(b,body)=>({clamp:carrier(b,body)});

test('P2-C local XZ face, 90° on A, two parts and default solid wall',()=>{
  const cases=new Map(bracketCases());
  for (const d of cases.values()) {
    good(d);
    assert.deepEqual(file(read(file(d))),file(d));
    const {clamp,inventory}=resolveDesign(d);
    const {wall:w}=clamp;
    assert.equal(w.y,-clamp.width/2);
    assert.equal(w.top,clamp.top+Number(d.clamp.bracket.height));
    assert(w.inner<clamp.split-.3);
    assert.deepEqual(inventory.parts.filter(p=>p.owner==='clamp').map(p=>p.id),['clamp_a','clamp_b']);
  }
  assert.equal(resolveDesign(design()).clamp.wall.hole,undefined);
  assert.equal(resolveDesign(cases.get('wall-auto')).clamp.wall.hole.radius,2.25);
  assert.equal(resolveDesign(cases.get('wall-min')).clamp.wall.hole.radius,2.15);
  assert.equal(resolveDesign(cases.get('wall-max')).clamp.wall.hole.radius,2.45);
  const c=resolveDesign(cases.get('wall-odd')).clamp;
  assert.equal(c.wall.hole.z,c.top+10.0001);
});

test('P2-C limits, full contact with A, 0.01 mm reserve and chamfer',()=>{
  for (const [k,v] of [['length',13.9999],['length',120.0001],['height',13.9999],
    ['height',80.0001],['thickness',1.9999],['thickness',10.0001]]) reject(design({[k]:String(v)}),'range');
  good(design({length:'23.38'}));
  reject(design({length:'23.3801'}),'wallSupport');
  good(design({length:'24'},{finish:'plain'}));
  reject(design({length:'24.0001'},{finish:'plain'}),'wallSupport');
  for (const [x,z] of [[3.6401,10],[-3.6401,10],[0,6.3599],[0,13.6401]])
    reject(design({through:true,point:{x:String(x),z:String(z)}}),'wallSeat');
  const incomplete=design({height:'',through:true});
  assert(resolveDesign(incomplete).errors.some(e=>e.field==='wallHeight'));
  assert.throws(()=>serializeDesign(incomplete));
});

test('P2-C independent closure, exterior post and interior tool obstructions',()=>{
  reject({rail:blockedRail(),clamp:carrier()},'mountBlocked');
  for (const [x,y] of [[9,-25],[8,25]]) {
    const rail=blockedRail(x,y);
    good({rail,clamp:carrier()});
    reject({rail,clamp:carrier(manual)},'wallAccess');
  }
  good({rail:blockedRail(12),clamp:carrier(manual)});
  const clamp=fixAt(carrier(manual,{clampWidth:'54',clampLength:'48'}),'holes',8,-23);
  reject({clamp},'wallFixing');
  good({clamp:{...clamp,bracket:{...clamp.bracket,enabled:false}}});
  assert.equal(regenerateBracket({clamp}),undefined);
});

test('P2-C unavailable faces and controls preserve point, disabled settings, isolated regeneration',()=>{
  const d=new Map(bracketCases()).get('wall-clear1');
  const original=d.clamp;
  const stepped=switchLayout(original,true);
  reject({clamp:stepped},'wallLayout');
  const back=switchLayout(read(file({clamp:stepped})).clamp,false);
  assert.deepEqual(back.bracket,original.bracket);
  good({clamp:back});
  reject(design(manual,{zones:defaultZones()}),'wallLayout');
  for (const key of ['knob','cam']) {
    const clamp=selectControl(original,key);
    reject({clamp},'wallControl');
    assert.deepEqual(selectControl(clamp,'standard'),original);
  }
  for (const b of [{enabled:false},{through:false},{enabled:false,through:false}]) {
    const off=design({...manual,...b});
    assert.deepEqual(read(file(off)).clamp.bracket,off.clamp.bracket);
    assert.equal(regenerateBracket(off),undefined);
  }
  const bad={clamp:{...original,bracket:{...original.bracket,point:{x:'9',z:'9'}}}};
  const reset=regenerateBracket(bad);
  good(reset);
  assert.equal(reset.clamp.bracket.point,null);
  assert.equal(reset.clamp.blocks,original.blocks);
  assert.equal(bad.clamp.bracket.point.x,'9');
  assert.equal(regenerateBracket(design({...manual,length:'40'})),undefined);
});

test('P2-C migrating v16, v23 library and strict bracket data',()=>{
  const sample=JSON.parse(readFileSync('docs/ejemplo-p2-1e.json'));
  assert.equal(sample.schema,16);
  const modern=file(design(manual)),old={...modern,schema:16,rules:'project-5'};
  assert.throws(()=>read(old));
  delete old.clamp.bracket;
  const prior=read(old);
  assert.equal(prior.clamp.bracket,undefined);
  assert.equal(file(prior).schema,23);
  const current=file(design(manual));
  const items=[sample,old,current].map((project,i)=>({project,id:'w'+i,title:'Wall '+i,tags:[]}));
  const entries=parseLibrary(serializeLibrary(items));
  assert.deepEqual(entries.map(e=>e.project),items.map(e=>file(read(e.project))));
  for (const patch of [{enabled:1},{height:14},{angle:90},{point:{x:'0'}},{point:{x:'0',z:'7',y:'0'}}])
    assert.throws(()=>read({...current,clamp:{...current.clamp,bracket:{...current.clamp.bracket,...patch}}}));
  assert.deepEqual(read(JSON.parse(readFileSync('docs/ejemplo-p2-2.json'))),new Map(bracketCases()).get('wall-zip'));
});

test('P2-C temporary post and tool share the mounted hole axis, separate from inventory',()=>{
  const {clamp,mount}=resolveDesign(new Map(bracketCases()).get('wall-offset'));
  const guide=postGuide(clamp.wall,mount.x);
  assert.equal(guide.origin.x,mount.x+2);
  assert.equal(guide.origin.z,clamp.top+9);
  const [post,tool]=guide.root.children;
  assert.equal(post.geometry.parameters.radiusTop,6.35);
  assert.equal(tool.geometry.parameters.radiusTop,4);
  assert(Math.abs(post.position.y+post.geometry.parameters.height/2-clamp.wall.y)<1e-8);
  assert(Math.abs(tool.position.y-tool.geometry.parameters.height/2-clamp.wall.inner)<1e-8);
  guide.dispose();
});
