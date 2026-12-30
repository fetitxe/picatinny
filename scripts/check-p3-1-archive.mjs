import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {parseDesign,serializeDesign} from '../src/project.js';
import {resolveDesign} from '../src/assembly.js';
import assert from 'node:assert/strict';
const read=file=>readFileSync(file,'utf8');
const files=['public','docs'].flatMap(dir=>readdirSync(dir).filter(name=>
  (dir==='public'?/^example-.*\.json$/:/^(ejemplo-p2-|pre-p3-).*\.json$/).test(name)).map(name=>dir+'/'+name));
const entries=JSON.parse(read('public/collection-p2.json')).entries;
const report=files.map(file=>{
  const data=read(file);
  const design=parseDesign(data);
  const serialized=serializeDesign(design);
  assert.deepEqual(resolveDesign(design).errors,[],file);
  assert.equal(serializeDesign(parseDesign(serialized)),serialized,file);
  const entry=entries.find(e=>'docs/ejemplo-'+e.id+'.json'===file);
  if(entry) assert.equal(serializeDesign(parseDesign(JSON.stringify(entry.project))),serialized,file);
  return {file,initial:JSON.parse(data).schema,saved:JSON.parse(serialized).schema,library:entry?.id};
});
assert.equal(report.filter(r=>r.library).length,entries.length);
assert.ok(report.length>=21);
writeFileSync((process.env.P31_OUT??'artifacts/p3-1')+'/archive.json',JSON.stringify(report,null,2));
console.log(report.length,'files,',entries.length,'library entries, schemas', [...new Set(report.map(e=>e.saved))]);
