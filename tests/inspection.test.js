import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import init from 'manifold-3d';
import { parseDesign, serializeDesign } from '../src/project.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { resolveDesign } from '../src/assembly.js';
import { exportInventory } from '../src/exports.js';
import { shiftY, bounds } from '../src/inspection.js';
import { sectionMesh,sectionState } from '../src/section.js';
import { inspectionLabels } from '../src/inspection-strings.js';
import { labels } from '../src/rail-strings.js';
import { sampleInventory } from './inventory-fixture.js';

const wasm = await init();
wasm.setup();
const design = parseDesign(readFileSync('public/example-project.json','utf8'));
const model = generateDesign(wasm,design);
const {inventory} = resolveDesign(design);
const [rail,a,b] = model.parts;
const slice = (p,axis,position,keep=-1)=>sectionMesh(p.positions,p.indices,{axis,position,keep});

function area({vertices,faces},axis) {
  const x = i=>vertices[i*3+(axis+1)%3], y = i=>vertices[i*3+(axis+2)%3];
  let total = 0;
  for (let i=0;i<faces.length;i+=3) {
    const [a,b,c] = faces.slice(i,i+3);
    total += Math.abs((x(b)-x(a))*(y(c)-y(a))-(y(b)-y(a))*(x(c)-x(a)))/2;
  }
  return total;
}

// Independent point test on the triangles actually used as visual caps.
function covered({vertices,faces},x,y) {
  function sign(a,b) {
    const i = a*3, j = b*3;
    return (vertices[j]-vertices[i])*(y-vertices[i+1])-(vertices[j+1]-vertices[i+1])*(x-vertices[i]);
  }
  for (let i=0;i<faces.length;i+=3) {
    const [a,b,c] = faces.slice(i,i+3);
    const turns = [sign(a,b),sign(b,c),sign(c,a)];
    if (turns.every(t=>t>=-1e-10) || turns.every(t=>t<=1e-10)) return true;
  }
  return false;
}

test('P1-C translations follow owners and sides, independent of order and visibility',()=>{
  const {plan} = sampleInventory(5);
  for (const distance of [0,12,100]) {
    const view = {mode:'exploded',distance};
    for (const p of plan.parts.toReversed()) {
      const expected = {clamp_a:-distance,clamp_b:distance}[p.id]??0;
      assert.equal(shiftY(p,view),expected);
      for (const mode of ['mounted','sectionView']) assert.equal(shiftY(p,{...view,mode}),0);
    }
  }
});

test('P1-C both sides at project and part extrema are full or empty',()=>{
  for (const {stats} of [model,rail,a,b]) for (const axis of [0,1,2]) {
    const [low,high] = bounds(stats,axis);
    for (const keep of [-1,1]) {
      const state = position=>sectionState(stats,{axis,keep,position,mode:'sectionView'});
      assert.equal(state(low),keep===1?'full':'empty');
      assert.equal(state(high),keep===1?'empty':'full');
      assert.equal(state((low+high)/2),'cut');
      assert.equal(sectionState(stats,{mode:'exploded'}),'full');
    }
  }
});

test('P1-C channel and its bore remain open on both halves with no false bridging',()=>{
  for (const [part,side] of [[a,-1],[b,1]]) for (const keep of [1,-1]) {
    const cross = slice(part,2,3.6,keep);
    assert(!covered(cross,-19.5823,side*23));
    assert(!covered(cross,-19.5823,side*17.4523));
    assert(covered(cross,-15,side*23));
    assert(covered(cross,9.5747,side*17.4523));
    assert(!covered(cross,-5.0038,side*18));
    const top = slice(part,2,10,keep);
    assert(covered(top,-19.5823,side*23));
    assert(!covered(top,-19.5823,side*17.4523));
    assert(!covered(top,9.5747,side*17.4523));
    const expected = 50*23.7-.3**2-64*Math.sin(Math.PI/64)*(2.25**2+2.85**2);
    assert(Math.abs(area(top,2)-expected)<.001);
  }
});

test('P1-C exact seat planes use the retained side, including the blind bore floor',()=>{
  for (const [z,keep,material] of [[7.6,1,false],[7.6,-1,true],[7.61,-1,false],[7.59,1,true]]) {
    assert.equal(covered(slice(a,2,z,keep),9.5747,-17.4523),material);
  }
  for (const [z,keep,material] of [[1.9,-1,true],[1.9,1,false],[5.3,-1,false],[5.3,1,true]])
    assert.equal(covered(slice(a,2,z,keep),-19.5823,-23),material);
});

test('P1-C axial sweep leaves valid indices, coplanar caps, identical project and mesh bytes',()=>{
  const saved = serializeDesign(design), zip = exportInventory(inventory,model).data;
  for (const p of model.parts) for (const axis of [0,1,2]) {
    const [lo,hi] = bounds(p.stats,axis);
    for (let i=1;i<20;i++) {
      const position = lo+(hi-lo)*i/20;
      const cut = slice(p,axis,position);
      assert(cut.faces.length>0 && cut.lines.length>0 && area(cut,axis)>0);
      assert(cut.faces.every(k=>k>=0 && k*3<cut.vertices.length));
      for (const data of [cut.vertices,cut.lines]) {
        assert(data.every(Number.isFinite));
        for (let k=axis;k<data.length;k+=3) assert.equal(data[k],Math.fround(position));
      }
    }
  }
  assert.equal(serializeDesign(design),saved);
  assert.deepEqual(exportInventory(inventory,model).data,zip);
});

test('P1-C cap area matches oriented boundaries at vertex planes, including tangencies',()=>{
  for (const p of model.parts) for (const axis of [0,1,2]) {
    const [lo,hi] = bounds(p.stats,axis);
    const u = (axis+1)%3, v = (axis+2)%3;
    const planes = new Set();
    for (let k=axis;k<p.positions.length;k+=3) planes.add(Math.round(p.positions[k]*1e4)/1e4);
    for (const position of planes) for (const keep of [-1,1]) {
      if (position<=lo || position>=hi) continue;
      const cut = slice(p,axis,position,keep);
      const l = cut.lines;
      let sum = 0;
      for (let i=0;i<l.length;i+=6) sum += l[i+u]*l[i+3+v]-l[i+v]*l[i+3+u];
      const expected = keep*sum/2;
      assert(expected>0 && Math.abs(area(cut,axis)-expected)<1e-6,
        [p.part,axis,position,keep].join(' / '));
    }
  }
  // Two regions touch at one vertex of the side passage. Both must be filled.
  const tangent = slice(b,2,3,-1);
  assert(covered(tangent,-12,18));
  assert(covered(tangent,5,18));
});

test('P1-C section labels, dynamic controls and help in both languages',()=>{
  for (const lang of ['es','en']) for (const key of Object.keys(inspectionLabels.es)) {
    assert(labels[lang][key]);
    assert.equal(labels[lang][key],inspectionLabels[lang][key]);
  }
});
