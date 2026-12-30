// Companion to step-matrix.mjs. Retain rejected cases separately and check the remaining files.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import init from 'manifold-3d';
import {generateDesign} from '../src/assembly-geometry.js';
import {resolveDesign} from '../src/assembly.js';
import {newDesign,parseDesign,serializeDesign} from '../src/project.js';
import {buildSTEP} from '../src/step-kernel.js';
import {withStop} from '../src/auxiliary.js';
import {references,cases} from './step-cases.mjs';

const out='artifacts/p1-11/matrix/';
const index=Number(process.argv[2]??0), count=Number(process.argv[3]??1);
const onlyNoses=process.argv.includes('--noses');
let serial=0;
const part=onlyNoses?'nose-'+index:String(index);

await mkdir(out,{recursive:true});

const wasm=await init();
wasm.setup();
const oc=await createRequire(import.meta.url)('replicad-opencascadejs')({print(){},printErr(){}});
const rows=[],rejected=[];
const normalize=bytes=>Buffer.from(bytes).toString().replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/g,'TIME')
  .replace(/Open CASCADE STEP translator 8\.0 \d+/g,'PRODUCT_ID');
const example=async suffix=>parseDesign(await readFile('public/example-'+suffix+'.json','utf8'));
const prior=resolveDesign(await example('complete'));
const baseline=normalize(buildSTEP(oc,prior,prior.inventory.parts[0]));
async function verify(key,d,sweep=false){
  if(key.startsWith('nose-')!==onlyNoses || serial++ % count!==index)return;
  const design=parseDesign(serializeDesign(d));
  const resolved=resolveDesign(design);
  assert.deepEqual(resolved.errors,[],key);
  const refs=references(design,sweep?undefined:generateDesign(wasm,design));
  for(const [i,entry] of resolved.inventory.parts.entries()){
    if(sweep && i!==refs.length-1) continue;
    const file=key+'_'+entry.id+'.step';
    let bytes;
    const reused=false;
    {
      try {bytes=buildSTEP(oc,resolved,entry);}
      catch(e){
        console.error(key,entry.id,e.message);
        rejected.push({key,id:entry.id,message:String(e),design});
        continue;
      }
      await writeFile(out+file,bytes);
    }
    if(key==='example-complete' && entry.id==='rail') assert.equal(normalize(bytes),baseline);
    rows.push({key,file,...refs[i],...(sweep?{euler:-2}:{}),bytes:bytes.length,reused});
  }
}
for(const [key,d] of cases()) await verify(key,d);
for(const suffix of ['rail','fixings','assembly','project','lugs','faces','knob','complete'])
  await verify('example-'+suffix,await example(suffix));
for(let i=1;i<=64;i++) for(const side of ['left','right'])
  await verify('sweep'+i+side,withStop({rail:{...newDesign().rail,value:String(i)}},side,true),true);
assert.equal(new Set(rows.map(r=>r.file)).size,rows.length);
await writeFile(out+'matrix-'+part+'.json',JSON.stringify(rows,null,2)+'\n');
await writeFile(out+'rejected-'+part+'.json',JSON.stringify(rejected,null,2)+'\n');
console.log(rows.length,'generated,',rows.filter(r=>r.reused).length,'from original run,',rejected.length,'rejected');
if(rejected.length) process.exitCode=1;
