import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {tasks,taskCopy} from '../src/task-guide.js';
import {resolveDesign} from '../src/assembly.js';
import {parseDesign,serializeDesign} from '../src/project.js';
import {parseLibrary,serializeLibrary} from '../src/library.js';
import {projectInventory} from '../src/inventory.js';

const read=file=>readFileSync(file,'utf8');
const sources=new Map();
for(const [folder,prefix] of [['public','example-'],['docs','ejemplo-'],['docs','pre-p3-']])
  for(const name of readdirSync(folder).filter(n=>n.startsWith(prefix) && n.endsWith('.json') &&
    (prefix!=='ejemplo-' || n.startsWith('ejemplo-p2-'))))
    sources.set(name.slice(prefix.length,-5),folder+'/'+name);

test('P3.3 · one bilingual guide entry per source, including the ten P2 projects once',()=>{
  assert.equal(sources.size,21);
  assert.deepEqual(tasks.map(t=>t.id).sort(),[...sources.keys()].sort());
  assert.deepEqual(new Set(tasks.map(t=>t.group)),new Set(['object','surface','set']));
  for(const lang of ['es','en']){
    assert.equal(new Set(tasks.map(t=>t[lang][0])).size,21);
    for(const task of tasks) assert(task[lang].length===3 && task[lang].every(s=>s.trim().length));
  }
  const p2=parseLibrary(read('public/collection-p2.json'));
  assert.equal(p2.length,10);
  for(const {id,project} of p2) assert.deepEqual(JSON.parse(serializeDesign(taskCopy(id))),project);
});

test('P3.3 · all 21 editable copies match the source, current inventory and v23 round trip',()=>{
  for(const {id,group} of tasks){
    const d=taskCopy(id), r=resolveDesign(d);
    assert.deepEqual(r.errors,[],id);
    assert.deepEqual(projectInventory(d).parts.map(p=>p.id),r.inventory.parts.map(p=>p.id),id);
    if(group==='object' || group==='set') assert(d.clamp,id);
    if(group==='surface' || group==='set') assert(d.rail,id);
    const bytes=serializeDesign(d);
    assert.equal(JSON.parse(bytes).schema,23);
    assert.equal(bytes,serializeDesign(parseDesign(read(sources.get(id)))),id);
    assert.equal(serializeDesign(parseDesign(bytes)),bytes);
    if(d.rail) d.rail.value='';
    if(d.clamp) d.clamp.clampHeight='-1';
    assert.equal(serializeDesign(taskCopy(id)),bytes,id);
  }
});

test('P3.3 · malformed IDs cannot select prototypes, personal entries or paths',()=>{
  const personal=parseLibrary(read('public/collection-p2.json'));
  const before=serializeLibrary(personal);
  for(const key of ['__proto__','constructor','../example-rail','entry-1','p2-0',''])
    assert.throws(()=>taskCopy(key),/invalidFile/);
  const a=taskCopy('p2-6');
  a.clamp.blocks[0].items[0].x='0';
  assert.equal(serializeLibrary(personal),before);
  assert.notDeepEqual(taskCopy('p2-6'),a);
});
