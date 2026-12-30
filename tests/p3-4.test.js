import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {taskCopy,tasks} from '../src/task-guide.js';
import {defaultClamp,resolveDesign} from '../src/assembly.js';
import {newDesign,parseDesign,serializeDesign} from '../src/project.js';
import {addBlock,changeItem} from '../src/fixings.js';
import {labels} from '../src/rail-strings.js';
import {assemblySheet} from '../src/assembly-sheet.js';

function sheet(d,lang='es'){
  const r=resolveDesign(d);
  assert.deepEqual(r.errors,[]);
  return assemblySheet(d,r,k=>{assert(labels[lang][k],k);return labels[lang][k];},x=>String(+x.toFixed(5)));
}
const get=id=>sheet(taskCopy(id));
test('P3.4 · sheets follow the applied definition and the actual file inventory in ES and EN',()=>{
  for(const {id} of tasks){
    const d=taskCopy(id), before=serializeDesign(d);
    for(const lang of ['es','en']){
      const s=sheet(d,lang);
      assert(!s.draft);
      const parts=s.groups.flatMap(g=>g.parts);
      assert.equal(parts.length,s.count);
      assert.deepEqual(parts.map(p=>p.id),resolveDesign(d).inventory.parts.map(p=>p.id));
      for(const p of parts)assert.deepEqual(p.files,['stl','step'].map(ext=>'picatinny_'+p.id+'_mm.'+ext));
      assert(s.steps.length);
      assert.doesNotMatch(JSON.stringify([s,[...s.checks]]),/undefined|NaN|\{\w+\}/);
    }
    assert.equal(serializeDesign(d),before);
  }
  assert.deepEqual(get('rail').supplies,[]);
  assert.equal(get('knob').count,2);
  assert.match(get('knob').supplies[0].text,/M4 × 40 DIN 933 \+ DIN 466 M4/);
});
test('P3.4 · the tube, cable, commercial post and external hardware do not add CAD files',()=>{
  const bridge=get('bridge-false-0'),hook=get('p2-4'),post=get('p2-2');
  assert.equal(bridge.count,2);
  assert.deepEqual(bridge.supplies.map(s=>s.count),[2,2]);
  assert.match(bridge.references.join(),/25 mm/);
  assert.match(bridge.steps.join(),/32 mm/);
  assert.doesNotMatch(bridge.supplies[1].text,/M4 ×/);
  assert(bridge.checks.has(labels.es.kitLength));
  assert.deepEqual(hook.groups.map(g=>g.parts.length),[1,3,2]);
  assert.equal(hook.groups[1].parts[2].id,'hook_lid');
  assert.deepEqual(hook.supplies.map(s=>s.count),[1,2]);
  assert.match(hook.references.join(),/5.7 mm/);
  assert(hook.steps.indexOf(labels.es.hookGuide)<hook.steps.indexOf(labels.es.lidInfo));
  assert(post.references.includes(labels.es.kitPost));
  assert(post.checks.has(labels.es.kitLength));
  const d=taskCopy('p2-2');
  d.clamp.bracket.through=false;
  assert.equal(sheet(d).references.length,0);
  const off=taskCopy('p2-4');
  off.clamp.hook.enabled=false;
  assert.equal(sheet(off).count,5);
  assert.equal(sheet(off).references.length,0);
});
test('P3.4 · count transverse kits per axis, distinguish the raised axis and the global slots',()=>{
  const a=get('alternate'),b=get('p2-5b');
  assert.deepEqual(a.supplies.map(x=>x.count),[2,2]);
  assert.match(a.steps.join(),/Ranuras 2, 5 · X = -15.0114 \/ 15.0114/);
  assert.deepEqual(b.supplies.map(x=>x.count),[3,2]);
  assert.match(b.steps.join(),/Ranuras 3 · X = -5.0038/);
  assert.match(b.steps.join(),/X = 6.9962 mm · Z = 6.5/);
  assert.match(get('p2-5a').supplies.at(-1).text,/M3 × 30/);
  for(const control of ['knob','cam']){
    const s=sheet({clamp:{...defaultClamp(),control,clampLength:'120',fastening:{count:2,centers:null}}});
    assert.equal(s.supplies.length,1);
    assert.equal(s.supplies[0].count,2);
    assert.equal(s.supplies[0].text.includes('arandela'),control==='cam');
  }
});
test('P3.4 · count installed points only, distinguish band openings and machining',()=>{
  const rail=changeItem(taskCopy('fixings').rail,'ties','p1',{removed:true});
  rail.blocks[1].count=1;
  const s=sheet({rail});
  assert.deepEqual(s.supplies.map(x=>x.count),[4,1]);
  assert(s.checks.has(labels.es.kitReturn));
  assert.deepEqual(get('mixed').supplies.map(x=>x.count),[2,2,2]);
  assert.match(get('p2-6').groups[1].parts[1].name,/Insertos · M3 × 2/);
  assert.match(get('faces').supplies[0].text,/12 × 30 mm/);
  const stock=addBlock({...newDesign().rail,thickness:'17',base:'expanded',width:'64',value:'12'},'pinlock');
  const pin=sheet({rail:stock});
  assert.equal(pin.supplies.length,0);
  assert.match(pin.steps[0],/⅜-16 UNC/);
  assert(pin.checks.has(labels.es.kitThread));
  stock.blocks[0].mode='manual';
  assert(sheet({rail:stock}).steps[0].includes(labels.es.customReceiver));
});
test('P3.4 · draft retains the requests but offers no files or parts list for purchase',()=>{
  for(const d of [parseDesign(readFileSync('docs/p3-0/B.json','utf8')),
    {clamp:{...defaultClamp(),clampWidth:''}}]){
    const s=assemblySheet(d,resolveDesign(d),k=>labels.es[k],String);
    assert(s.draft && s.count>0);
    assert(s.groups.every(g=>g.parts.every(p=>!p.files.length)));
    assert.deepEqual([...s.steps,...s.supplies,...s.references],[]);
  }
});
