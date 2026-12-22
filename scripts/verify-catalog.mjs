import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import init from 'manifold-3d';
import { blank } from '../src/rail.js';
import { defaultClamp,resolveDesign } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { addBlock, changeGeneral, changeItem } from '../src/fixings.js';
import { kinds, isBand, rotates, circular, createBlock } from '../src/fixing-catalog.js';
import { serializeDesign,parseDesign } from '../src/project.js';
import { exportFile } from '../src/exports.js';

const wasm = await init();
wasm.setup();
const root = resolve('artifacts/stage5');
const report = {node:process.version,projects:0,stl:0,zip:0,rejected:0,cases:[]};

async function check(name,d) {
  const folder = resolve(root,'models',name);
  await mkdir(folder,{recursive:true});
  const text = serializeDesign(d);
  const loaded = parseDesign(text);
  assert.deepEqual(resolveDesign(loaded).errors,[],name);
  const result = generateDesign(wasm,d);
  const again = generateDesign(wasm,loaded);
  await writeFile(resolve(folder,'project.json'),text);
  for (const id of [...result.parts.map(p=>p.part),...(d.clamp?['clamp']:[]),...(d.clamp&&d.rail?['assembly']:[])]) {
    const file = exportFile(d,result,id);
    assert.deepEqual(Buffer.from(file.data),Buffer.from(exportFile(loaded,again,id).data));
    await writeFile(resolve(folder,file.name),Buffer.from(file.data));
    report[file.name.split('.').at(-1)]++;
  }
  report.projects++;
  report.cases.push(name);
}

const rail = {...blank(),base:'expanded',width:'84',value:'10',thickness:'10',adjustment:null};
const clamp = {...defaultClamp(),clampLength:'60',clampWidth:'64',adjustment:null};
for (const [part,base] of Object.entries({rail,clamp})) {
  for (const kind of kinds) {
    for (const metric of isBand(kind)?[null]:['M3','M4','M5']) {
      const adjustment = metric==='M3'?'-0.2':metric==='M5'?'0.4':null;
      const option = metric ? {metric} : {};
      if (kind==='amps' && metric==='M5') option.angle = 90;
      for (const angle of rotates(kind)?[0,90]:[null]) {
        if (angle!==null) option.angle = angle;
        const draft = changeGeneral(addBlock({...base,adjustment},kind),kind,option);
        const name = [part,kind,metric,angle].filter(v=>v!==null).join('-');
        await check(name,{[part]:draft});
        const invalid = {[part]:changeItem(draft,kind,'p1',{y:'0'})};
        assert.ok(resolveDesign(invalid).errors.some(e=>e.code==='profileConflict'));
        assert.throws(()=>generateDesign(wasm,invalid),/dimensions/);
        report.rejected++;
      }
    }
  }
}
// The hardware and the four centre positions are independent. Compare
// all seats and both components, including repeated free groups.
for (const [part,base] of Object.entries({rail,clamp})) {
  for (const kind of circular) {
    const pattern = {...createBlock('amps'),kind,angle:90};
    await check(part+'-pattern-'+kind,{[part]:addBlock(base,pattern)});
  }
  for (const kind of ['holes','ties'])
    await check(part+'-repeat-'+kind,{[part]:addBlock(addBlock(base,kind),kind)});
}
const project = parseDesign(await readFile('public/example-project.json','utf8'));
await check('project',project);
await check('adjusted',{rail:{...project.rail,adjustment:'0.4'},clamp:{...project.clamp,adjustment:'-0.2'}});
await check('no-cuts',{rail,clamp});
console.log({projects:report.projects,stl:report.stl,zip:report.zip,rejected:report.rejected});
await writeFile(resolve(root,'report.json'),JSON.stringify(report,null,2)+'\n');
