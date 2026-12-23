import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { m3,m4 } from '../src/closure.js';
import { selectControl } from '../src/controls.js';
import { resolveDesign,slotCheck,axialReport,regenerateDesignBlock } from '../src/assembly.js';
import { serializeDesign,parseDesign } from '../src/project.js';
import { serializeLibrary,parseLibrary } from '../src/library.js';
import { exportFile } from '../src/exports.js';
import { small,band,metricCases,closePoint } from '../scripts/metric-cases.mjs';

const load=d=>parseDesign(JSON.stringify(d));
const save=d=>JSON.parse(serializeDesign(d));
const errors=d=>resolveDesign(d).errors.map(e=>e.code);
const samples=new Map(metricCases());

test('P2-F · M3 nominal stack, replacement nut, positive engagement and narrow grooves',()=>{
  assert.equal(m3.bore,3.4);
  assert.equal(m3.length,m3.thread);
  assert.equal(m3.length-m3.seat,16.8);
  assert.equal(17.3-(m3.length-m3.seat),.5);
  assert(m3.nutFlats<m3.nutPocket && m3.nutPocket<m3.nutCornersMin);
  for(const [w,h,s] of [[5.2324,2.9972,'flat'],[4.572,1.9,'flat'],[4.572,2.286,'round']]) {
    const fit=slotCheck(w,h,s,m3);
    assert(fit.fits && fit.side>slotCheck(w,h,s,m4).side);
    assert(Math.abs(fit.engagement-.55)<1e-8);
  }
  assert(!slotCheck(3,2,'flat',m3).fits);
  assert(!slotCheck(5,.95,'flat',m3).fits);
});
for (let i=0;i<4;i++) test('P2-F · architecture '+i+' · reserve, unchanged placement, manual repair and round trip',()=>{
  const metric=offset=>({clamp:closePoint(i,offset)});
  const prior=offset=>({clamp:selectControl(closePoint(i,offset),'standard')});
  assert.deepEqual(errors(metric(6.0508)),['closureReserve']);
  assert.deepEqual(errors(metric(6.0509)),[]);
  assert.deepEqual(errors(metric(6.5)),[]);
  assert.deepEqual(errors(prior(6.5)),['closureReserve']);
  assert.deepEqual(errors(prior(7)),[]);
  assert.deepEqual(errors(metric(7)),[]);
  const draft=load(save(prior(6.5)));
  assert.deepEqual(errors(draft),['closureReserve']);
  assert.deepEqual(draft.clamp.blocks,metric(6.5).clamp.blocks);
  assert.throws(()=>exportFile(draft,{}),/dimensions/);
  assert.deepEqual(save({clamp:selectControl(draft.clamp,'m3')}),save(metric(6.5)));
  assert(!regenerateDesignBlock(draft,'clamp','holes').error);
  assert.equal(resolveDesign(samples.get('metric-end'+i)).mount.index,0);
  const d=samples.get('metric-center'+i);
  assert.deepEqual(resolveDesign(d).mount,resolveDesign({...d,clamp:selectControl(d.clamp,'standard')}).mount);
});
test('P2-F · lateral access blocked from either side and independent M4 stops',()=>{
  for(const y of [-24,24]) {
    assert.deepEqual(errors({rail:band(5.3,y),clamp:small()}),['mountBlocked']);
    assert.deepEqual(errors({rail:band(6,y),clamp:small()}),[]);
  }
  const axial=samples.get('metric-axial');
  assert.deepEqual(axialReport(axial).mounts,[2]);
  assert.deepEqual(errors({...axial,clamp:selectControl(small(),'standard')}),['axialMount']);
  assert.deepEqual(axialReport({rail:axial.rail}).stops,[[1],[]]);
});
test('P2-F · all four choices mutually exclusive, v19 preserved, v22 library, invalid mixtures rejected',()=>{
  const old=JSON.parse(readFileSync('docs/ejemplo-p2-4.json','utf8'));
  assert.equal(old.schema,19);
  assert.equal(resolveDesign(load(old)).clamp.closure.metric,'M4');
  assert.equal(save(load(old)).schema,22);
  assert.throws(()=>load({...old,clamp:{...old.clamp,bolt:'M3'}}));
  for (const key of ['knob','cam','standard']) {
    const d={clamp:selectControl(small(),key)};
    assert.equal(save(d).clamp.bolt,undefined);
    assert.equal(resolveDesign(load(save(d))).clamp.closure.metric,'M4');
    assert.deepEqual(selectControl(d.clamp,'m3'),small());
  }
  const d=save({clamp:small()});
  for (const patch of [{control:'cam'},{control:'knob'},{bolt:'M4'},{bolt:null}])
    assert.throws(()=>load({...d,clamp:{...d.clamp,...patch}}));
  const entries=[old,d].map((project,i)=>({id:'m'+i,title:'M'+i,tags:[],project}));
  const read=parseLibrary(serializeLibrary(entries));
  assert.deepEqual(read.map(e=>e.project.schema),[22,22]);
  assert.deepEqual(read.map(e=>e.project.clamp.bolt),[undefined,'M3']);
});
