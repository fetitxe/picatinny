import { legacySTL } from '../scripts/legacy-stl.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import init from 'manifold-3d';
import { generateDesign } from '../src/assembly-geometry.js';
import { defaultClamp } from '../src/assembly.js';
import { newDesign } from '../src/project.js';
import { exportFile } from '../src/exports.js';
import { projectInventory, selectParts } from '../src/inventory.js';
import { shiftY } from '../src/inspection.js';
import { labels } from '../src/rail-strings.js';

test('P1-I group by owner, distinct identities, central body stays in place',()=>{
  const clamp = {...defaultClamp(),tripart:{active:true,pending:[]}};
  for (const design of [{clamp},{...newDesign(),clamp}]) {
    const plan = projectInventory(design,design.rail?-5.0038:0);
    const parts = selectParts(plan,'clamp');
    assert.equal(plan.scope,design.rail?'assembly':'clamp');
    assert.deepEqual(parts.map(p=>p.id),['clamp_left','clamp_center','clamp_right']);
    assert.deepEqual(parts.map(p=>shiftY(p,{mode:'exploded',distance:12})),[-12,0,12]);
    for (const part of parts) {
      for (const lang of Object.values(labels)) assert(lang[part.label]);
      assert.deepEqual(part.origin,[design.rail?-5.0038:0,0,0]);
      assert.equal(shiftY(part,{mode:'mounted',distance:12}),0);
      assert.equal(part.filename,'picatinny_'+part.id+'_mm.stl');
    }
    assert.throws(()=>selectParts(plan,'clamp_a'),/archive/);
  }
});

// Captured from 4e6b041 before adding the second transverse layout.
test('P1-I unchanged two-piece assembly ZIP at centre, offsets and limits',async()=>{
  const wasm = await init();
  wasm.setup();
  for (const [split,expected] of [
    ['0','6e8acde2a169d82b3e2576bb0e5b34229aaeb5b5cad189bee021ace105bd6980'],
    ['6.7772','fd3ff5092ec52d350720cee4ec880c122c52cd1eb19cd768a88941b9489876a7'],
    ['-6.7772','ef7d4a8d9130ccc3ffb4b326df195678ec11d58880ecc21dda60b9fc54e61f44'],
    ['1.25','bf8b9a6befe8b52242f7671bcba50d02332e2e78decec86ec5b2a10d85b6d7c2'],
  ]) {
    const design = {...newDesign(),clamp:{...defaultClamp(),adjustment:null,split}};
    const file = exportFile(design,generateDesign(wasm,design));
    assert.equal(createHash('sha256').update(legacySTL(file.data)).digest('hex'),expected);
  }
});
