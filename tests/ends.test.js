import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDesign,serializeDesign,newDesign,restoreDefaults } from '../src/project.js';
import { resolveDesign,defaultClamp,axialReport } from '../src/assembly.js';
import { resolveRail,blank } from '../src/rail.js';
import { withStop } from '../src/auxiliary.js';
import { parseLibrary,serializeLibrary } from '../src/library.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { contours,outline } from '../src/ends.js';
import { endCases,bar,clamps,mounting } from '../scripts/end-cases.mjs';
import { changeItem } from '../src/fixings.js';

const file = d=>JSON.parse(serializeDesign(d));
const read = f=>parseDesign(JSON.stringify(f));
const saved = d=>read(file(d));
const reject = (d,code)=>{
  assert(resolveDesign(d).errors.some(e=>e.code===code),code);
  assert.throws(()=>generateDesign(null,d),/dimensions/);
  assert.deepEqual(saved(d),d);
};
const good = d=>assert.deepEqual(resolveDesign(d).errors,[]);
const near = (a,b)=>assert(Math.abs(a-b)<1e-8,a+' vs '+b);

test('P2.1e · defaults, per-side persistence, v1/v15 preservation and strict v23',()=>{
  const prior=JSON.parse(readFileSync('docs/ejemplo-p2-1d.json'));
  const early=JSON.parse(readFileSync('tests/fixtures/p2-a.json'))[0].project;
  assert.equal(prior.schema,15);
  const v13={...JSON.parse(readFileSync('public/example-rail.json')),schema:13,rules:'project-2'};
  const v14=JSON.parse(readFileSync('docs/ejemplo-p2-1c.json'));
  for (const project of [prior,early,v13,v14]) {
    const d=read(project);
    for (const side of ['left','right']) {
      assert.equal(d.rail[side+'Profile'],undefined);
      assert.equal(restoreDefaults(d).rail[side+'Profile'],'smooth');
      assert.equal(saved(d).rail[side+'Profile'],undefined);
      assert.equal(newDesign().rail[side+'Profile'],'smooth');
    }
    assert.equal(file(d).schema,23);
  }
  const both={rail:bar({left:'stop',right:'free',leftRise:'3.2',rightLength:'10'})};
  delete both.rail.leftProfile;
  const off={rail:{...both.rail,left:'none',right:'none'}};
  assert.deepEqual({...saved(off).rail,left:'stop',right:'free'},both.rail);
  const items=[early,v13,v14,prior,file(both),file(off)].map((project,i)=>({project,id:'e'+i,title:'End '+i,tags:[]}));
  const entries=parseLibrary(serializeLibrary(items));
  assert.deepEqual(entries.map(e=>read(e.project)),items.map(e=>read(e.project)));
  assert.deepEqual(read(JSON.parse(readFileSync('docs/ejemplo-p2-1e.json'))),new Map(endCases()).get('end-mixed'));
  const bad=file(both);
  for (const rightProfile of [false,null,1,'round','straight']) {
    assert.throws(()=>read({...bad,rail:{...bad.rail,rightProfile}}));
    assert.throws(()=>resolveRail({...both.rail,rightProfile}));
  }
  assert.throws(()=>read({...bad,schema:15,rules:'project-4'}));
  assert.throws(()=>read({...bad,schema:24}));
});

test('R-03 · length, rise and neighbouring ticks, stored conflicts and removable stops',()=>{
  for (const side of ['left','right']) for (const kind of ['free','stop']) {
    const make = n=>({rail:bar({[side]:kind,[side+'Length']:n})});
    for (const n of ['0.01','4.9999','100.0001']) reject(make(n),'range');
    for (const n of ['5','5.0001','99.9999','100']) good(make(n));
    const old = make('0.01');
    delete old.rail[side+'Profile'];
    good(old);
    const d=make('5');
    const blocked=withStop(d,side,true);
    reject(blocked,'stopEnd');
    good({...blocked,rail:{...d.rail,[side]:'none'}});
    if (kind==='stop') {
      for (const h of ['0.0099','50.0001']) reject({rail:{...d.rail,[side+'Rise']:h}},'range');
      for (const h of ['0.01','50']) good({rail:{...d.rail,[side+'Rise']:h}});
    }
  }
  for(const [key,d] of endCases()) {
    good(d);
    assert.deepEqual(saved(d),d,key);
    const {spec}=resolveDesign(d), original=resolveRail({...d.rail,left:'none',right:'none'}).spec;
    assert.deepEqual(spec.centers,original.centers);
    assert.equal(spec.extra,original.extra);
    assert.deepEqual(spec.base,original.base);
    near(spec.total,spec.length+spec.left.length+spec.right.length);
  }
});

test('R-03 · tangent blends, truncation, independent drop and inset limits',()=>{
  for (const length of [5,5.0001,6,7,7.9999,8,8.1666,8.1667,10,20,99.9999,100]) {
    const {plan,roof,sole}=contours({kind:'free',length,rise:0});
    const path=outline(plan,true);
    const slope=([u,y],[x,v])=>(y-v)/(x-u);
    const [a,b,x]=outline(plan);
    near(a[0],2); near(a[1],10.6045);
    near(slope([b.u+b.r*Math.sin(b.b),b.v+b.r*Math.cos(b.b)],x),Math.tan(b.b));
    near(plan[1].a,b.b);
    near(path.at(-1)[0],length);
    near(path.at(-1)[1],10.6045-Math.min(3.7,.6*(length-2)));
    for (const points of [path,outline(roof,true)])
      for(let j=1;j<points.length;j++) assert(points[j][0]>points[j-1][0] && points[j][1]<points[j-1][1]);
    for (const chain of [roof,sole]) {
      const [c,end]=chain;
      near(slope([c.u+c.r*Math.sin(c.b),c.v+c.r*Math.cos(c.b)],outline(chain)[2]),Math.tan(c.b));
      near(c.b,end.a);near(end.b,Math.PI/2);
      near(outline(chain,true).at(-1)[0],length);
    }
    near(roof[1].v,-Math.min(3,.5*(length-2)));
    near(sole[1].v,9.3218-Math.min(2.4,.48*(length-2)));
    const stop=contours({kind:'stop',length,rise:2});
    assert.deepEqual(stop.roof,[[2,2],[length,0]]);
    near(stop.plan[0].r,3);
  }
});

test('P2-B · continuous bearing, actual segmented pads, roof overhang and raised face',()=>{
  for (const clamp of clamps()) {
    const rail=bar({value:'1',left:'free',right:'free',leftLength:'10',rightLength:'10'});
    if (!clamp.zones) {
      good({rail,clamp:{...clamp,clampLength:'14.0076'}});
      reject({rail,clamp:{...clamp,clampLength:'14.0077'}},'noMount');
      const straight={...blank(),value:'1',left:'free',right:'free',leftLength:'10',rightLength:'10'};
      good({rail:straight,clamp});
      continue;
    }
    // A central locator at X=0, 3 pads of 10 mm on a 3-slot stock.
    const host={...rail,value:'3'};
    const body={...clamp,clampLength:'40',zones:{...clamp.zones,count:3,centers:['-12.0114','0','12.0114']}};
    good({rail:host,clamp:body});
    for(const n of [0,2]) {
      const centers=[...body.zones.centers];
      centers[n]=n?'12.0115':'-12.0115';
      reject({rail:host,clamp:{...body,zones:{...body.zones,centers}}},'noMount');
    }
    good({rail:host,clamp:{...body,clampLength:'50.0228'}});
    reject({rail:host,clamp:{...body,clampLength:'50.0229'}},'noMount');
    reject({rail:{...host,left:'stop'},clamp:body},'noMount');
  }
});

test('P2-B · manual axial seats survive end changes, blocked slots and full loss of mounting positions',()=>{
  for (const side of ['left','right']) {
    const rail=changeItem(mounting(bar({value:'2',[side]:'free'}),'crest'),'axial','p1',{x:'-5.0038'});
    const d={rail,clamp:{...defaultClamp(),clampLength:'10'}};
    assert.deepEqual(axialReport(d).mounts,[]);
    reject(d,'axialMount');
    const fixed={...d,rail:{...rail,blocks:[{...rail.blocks[0],datum:'floor'}]}};
    good(fixed);
    assert.deepEqual(axialReport(fixed).mounts,[1,2]);
    assert.deepEqual(saved(fixed).rail.blocks[0].items,rail.blocks[0].items);
  }
});
