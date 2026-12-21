// P1-F. Keep the first block in place and try adding a second family.
import assert from 'node:assert/strict';
import init from 'manifold-3d';
import { generateDesign } from '../../src/assembly-geometry.js';
import { resolveDesign } from '../../src/assembly.js';
import { newDesign } from '../../src/project.js';
import { defaultLugs, changeLug, lugSides } from '../../src/lugs.js';
import { addBlock } from '../../src/fixings.js';
import { kinds } from '../../src/fixing-catalog.js';

const wasm = await init();
wasm.setup();
const initial = {...newDesign().rail, base:'lugs', lugs:defaultLugs(), thickness:'9'};
const larger = lugSides.reduce((rail,side)=>changeLug(rail,side,{span:'26',reach:'24'}),initial);

function measure(base, ordered) {
  let generated = 0;
  const blocked = [];
  for (const [i,a] of kinds.entries()) {
    for (const b of ordered ? kinds : kinds.slice(i+1)) {
      if (a===b) continue;
      const design = {rail:addBlock(addBlock(base,a),b)};
      const {errors} = resolveDesign(design);
      if (errors.length) {
        assert.deepEqual(errors.map(e=>e.code),['noSpace']);
        blocked.push([a,b]);
      } else {
        assert.equal(generateDesign(wasm,design).parts.length,1);
        generated++;
      }
    }
  }
  return {generated,blocked};
}

const compact = measure(initial,true);
const roomy = measure(larger,false);
console.log({compact,roomy},compact.blocked);
assert.equal(compact.generated,63);
assert.deepEqual(compact.blocked,[['amps','slots'],...kinds.filter(k=>k!=='amps').map(k=>[k,'amps'])]);
assert.deepEqual(roomy,{generated:36,blocked:[]});
