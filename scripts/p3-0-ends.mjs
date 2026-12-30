// Cross-check the long smooth ends independently of the old sectional assertions.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import init from 'manifold-3d';
import {generateDesign} from '../src/assembly-geometry.js';
import {resolveDesign} from '../src/assembly.js';
import {parseDesign,serializeDesign} from '../src/project.js';
import {exportFile} from '../src/exports.js';
import {cases,references} from './step-cases.mjs';

const root=process.env.P36?'artifacts/p3-6/':'artifacts/p3-0/';
const folder=process.env.P36?'artifacts/p1-11/matrix/':root+'reference/artifacts/p1-11/matrix/';
const dir=root+'ends/';
await mkdir(dir,{recursive:true});
const wasm=await init();
wasm.setup();
const rejected=JSON.parse(await readFile(folder+'rejected.json','utf8'));
const rows=[];
for(const [key,d] of cases()){
  if(!key.startsWith('nose-')) continue;
  const text=serializeDesign(d);
  const design=parseDesign(text);
  const model=generateDesign(wasm,design);
  const {volume,box}=references(design,model)[0];
  const stl=exportFile(design,model,'part:rail').data;
  await writeFile(dir+key+'.json',text);
  await writeFile(dir+key+'.stl',new Uint8Array(stl));
  rows.push({key,volume,box,errors:resolveDesign(design).errors,
    rejected:rejected.some(r=>r.key===key)});
}
await writeFile(dir+'ends.json',JSON.stringify(rows,null,2)+'\n');
