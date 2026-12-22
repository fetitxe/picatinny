import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import init from 'manifold-3d';
import { generateDesign } from '../src/assembly-geometry.js';
import { resolveDesign } from '../src/assembly.js';
import { newDesign,parseDesign,serializeDesign } from '../src/project.js';
import { buildSTEP } from '../src/step-kernel.js';
import { withStop } from '../src/auxiliary.js';
import { references,cases } from './step-cases.mjs';

const out = resolve('artifacts/p1-11/matrix');
await mkdir(out,{recursive:true});
const wasm = await init();
wasm.setup();
const oc = await createRequire(import.meta.url)('replicad-opencascadejs')({print(){},printErr(){}});
// Compare a historical curved solid before and after the smooth Rail series.
// SetTolerance is shared by successive OCCT writers in this WASM instance.
const prior = resolveDesign(parseDesign(await readFile('public/example-complete.json','utf8')));
const normalized = bytes=>Buffer.from(bytes).toString().replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/g,'TIME')
  .replace(/Open CASCADE STEP translator 8\.0 \d+/g,'PRODUCT_ID');
const baseline = normalized(buildSTEP(oc,prior,prior.inventory.parts[0]));
const rows = [];
async function verify(key,design) {
  const resolved = resolveDesign(design);
  assert.deepEqual(resolved.errors,[]);
  const mesh = generateDesign(wasm,design);
  const refs = references(design,mesh);
  for (const [i,entry] of resolved.inventory.parts.entries()) {
    const start = performance.now();
    const bytes = buildSTEP(oc,resolved,entry);
    if (key==='example-complete' && entry.id==='rail')
      assert(normalized(bytes)===baseline,'STEP precision leaked between exports');
    const file = key+'_'+entry.id+'.step';
    rows.push({key,file,...refs[i],ms:performance.now()-start,bytes:bytes.length,heap:oc.wasmMemory.buffer.byteLength});
    await writeFile(resolve(out,file),bytes);
  }
  console.log(key,refs.length);
}
for (const [key,d] of cases()) await verify(key,parseDesign(serializeDesign(d)));
for (const suffix of ['rail','fixings','assembly','project','lugs','faces','knob','complete']) {
  await verify('example-'+suffix,parseDesign(await readFile('public/example-'+suffix+'.json','utf8')));
}
// Regression: the two trimmed ellipse edges on each stop must survive
// exact re-import even at the farthest valid longitudinal coordinates.
for (let i=1;i<=64;i++) for (const side of ['left','right']) {
  const d = withStop({rail:{...newDesign().rail,value:String(i)}},side,true);
  const resolved = resolveDesign(d);
  assert.deepEqual(resolved.errors,[]);
  const entry = resolved.inventory.parts.at(-1);
  const bytes = buildSTEP(oc,resolved,entry);
  const file = 'stop-'+i+'-'+side+'.step';
  rows.push({key:'sweep'+i+side,file,...references(d).at(-1),euler:-2,bytes:bytes.length,
    heap:oc.wasmMemory.buffer.byteLength});
  await writeFile(resolve(out,file),bytes);
}
await writeFile(resolve(out,'matrix.json'),JSON.stringify(rows,null,2)+'\n');
console.log(rows.length,Math.max(...rows.map(r=>r.ms??0)),Math.max(...rows.map(r=>r.heap)));
