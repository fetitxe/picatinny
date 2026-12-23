import assert from 'node:assert/strict';
import { mkdir,writeFile,readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import init from 'manifold-3d';
import { newDesign,serializeDesign,parseDesign } from '../src/project.js';
import { resolveDesign } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { addBlock } from '../src/fixings.js';
import { createBlock } from '../src/fixing-catalog.js';
import { encodeSTL } from '../src/stl.js';
import { buildSTEP } from '../src/step-kernel.js';
import { references } from './step-cases.mjs';
import { dual } from './dual-cases.mjs';

const dir='artifacts/p2-5b/panel';
await mkdir(dir,{recursive:true});
const wasm=await init();
wasm.setup();
const oc=await createRequire(import.meta.url)('replicad-opencascadejs')({print(){},printErr(){}});
const rows=[];
for(const metric of ['M3','M4']) for(const datum of ['floor','crest']) {
  for(const count of [2,3,4,5,6,7,8]) {
    const value=count<=3?'6':count===8?'64':'18';
    const rail=addBlock({...newDesign().rail,value},{...createBlock('axial'),metric,datum,count,grid:20});
    const key='panel-'+metric+'-'+datum+count;
    const saved=serializeDesign({rail});
    const d=parseDesign(saved);
    const resolved=resolveDesign(d);
    assert.deepEqual(resolved.errors,[],key);
    const model=generateDesign(wasm,d);
    const [entry]=resolved.inventory.parts;
    const step=buildSTEP(oc,resolved,entry);
    const [ref]=references(d,model);
    rows.push({key,file:key+'.step',...ref});
    await writeFile(dir+'/'+key+'.json',saved);
    await writeFile(dir+'/'+key+'.stl',Buffer.from(encodeSTL(model.parts[0],entry)));
    await writeFile(dir+'/'+key+'.step',step);
    if (metric==='M4' && datum==='floor' && count===3) {
      const pair={rail,clamp:dual(3)};
      const sample=serializeDesign(pair);
      assert.deepEqual(JSON.parse(sample),JSON.parse(serializeDesign(parseDesign(await readFile('docs/ejemplo-p2-5b.json','utf8')))));
      const combined=generateDesign(wasm,pair);
      const ready=resolveDesign(pair);
      const expected=references(pair,combined);
      for(const [i,entry] of ready.inventory.parts.entries()) {
        const part=dir+'/example-'+entry.id;
        await writeFile(part+'.stl',Buffer.from(encodeSTL(combined.parts[i],entry)));
        await writeFile(part+'.step',buildSTEP(oc,ready,entry));
      }
      await writeFile(dir+'/example.json',sample);
      await writeFile(dir+'/assembly.json',JSON.stringify(expected));
    }
    console.log(key,ref.axial.map(p=>p[0]));
  }
}
await writeFile(dir+'/matrix.json',JSON.stringify(rows));
