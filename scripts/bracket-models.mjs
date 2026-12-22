import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import init from 'manifold-3d';
import { bracketCases } from './bracket-cases.mjs';
import { resolveDesign } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { serializeDesign,parseDesign } from '../src/project.js';
import { encodeSTL } from '../src/stl.js';

const dir='artifacts/p2-2/models';
await mkdir(dir+'/bare',{recursive:true});
const wasm=await init();
wasm.setup();
let models=0;
for (const [key,design] of bracketCases()) {
  const json=serializeDesign(design);
  const copy=parseDesign(json);
  const {errors,inventory}=resolveDesign(copy);
  assert.deepEqual(errors,[]);
  const {parts}=generateDesign(wasm,copy);
  const {bracket,...body}=copy.clamp;
  const bare=generateDesign(wasm,{...copy,clamp:body}).parts;
  assert.equal(parts.length,bare.length);
  assert.equal(parts.filter(p=>p.part.startsWith('clamp_')).length,2);
  for (const [i,p] of parts.entries()) {
    const data=Buffer.from(encodeSTL(p,inventory.parts[i]));
    const other=Buffer.from(encodeSTL(bare[i],inventory.parts[i]));
    if (p.part==='clamp_a') {
      assert.notDeepEqual(data,other);
      await writeFile(dir+'/bare/'+key+'.stl',other);
    } else assert.deepEqual(data,other);
    await writeFile(dir+'/'+key+'_'+p.part+'.stl',data);
    models++;
  }
  await writeFile(dir+'/'+key+'.json',json);
}
assert.equal(models,31);
console.log(models,'parts, 13 integrated brackets; all companion STLs unchanged');
