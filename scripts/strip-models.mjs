import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import init from 'manifold-3d';
import { stripCases } from './strip-cases.mjs';
import { resolveDesign } from '../src/assembly.js';
import { generateRail } from '../src/rail-geometry.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { serializeDesign,parseDesign } from '../src/project.js';
import { encodeSTL } from '../src/stl.js';

const dir='artifacts/p2-1d/models';
await mkdir(dir,{recursive:true});
const wasm=await init();
wasm.setup();
let models=0;
for (const [key,design] of stripCases()) {
  const json=serializeDesign(design);
  const copy=parseDesign(json);
  const {errors,inventory}=resolveDesign(copy);
  assert.deepEqual(errors,[]);
  const {parts}=generateDesign(wasm,copy);
  const mesh=parts[0];
  if (key==='strip-cam') {
    await mkdir(dir+'/assembly',{recursive:true});
    for (const [i,p] of parts.entries())
      await writeFile(dir+'/assembly/'+p.part+'.stl',Buffer.from(encodeSTL(p,inventory.parts[i])));
  }
  const stl=Buffer.from(encodeSTL(mesh));
  assert.deepEqual(stl,Buffer.from(encodeSTL(generateRail(wasm,design.rail))));
  await writeFile(dir+'/'+key+'.json',json);
  await writeFile(dir+'/'+key+'.stl',stl);
  models++;
}
assert.equal(models,29);
console.log({models});
