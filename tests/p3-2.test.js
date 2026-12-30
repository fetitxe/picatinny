import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createBlock,requested,variant} from '../src/fixing-catalog.js';
import {newDesign,parseDesign,serializeDesign} from '../src/project.js';
import {resolveDesign,defaultClamp} from '../src/assembly.js';
import {offer} from '../src/availability.js';
import {alternatives,familyOf} from '../src/proposal-options.js';
import {downloadSummary} from '../src/download-summary.js';
import {labels} from '../src/rail-strings.js';
import {halfSurface} from '../src/assembly-geometry.js';
const t=k=>labels.es[k];
const read=file=>parseDesign(readFileSync(file,'utf8'));
const describe=d=>downloadSummary(d,resolveDesign(d),t);

test('P3.2 · consult three alternatives without updating the project or the proposal',()=>{
  const d=newDesign(), b={...createBlock('countersink'),metric:'M3',count:3};
  const source=structuredClone(b), initial=serializeDesign(d);
  assert.equal(offer(d,'rail',b).state,'disabled');
  const suggestions=alternatives(d,'rail',b);
  assert.equal(suggestions[0].kind,'axial');
  assert.equal(suggestions[0].style,'countersink');
  assert.equal(suggestions.length,3);
  for(const a of suggestions){
    assert.equal(a.metric,b.metric);
    assert.equal(requested(a),3);
    const trial=offer(d,'rail',a);
    assert.equal(trial.state,'ready');
    const saved=serializeDesign({...d,rail:trial.candidate});
    assert.deepEqual(resolveDesign(parseDesign(saved)).errors,[]);
  }
  assert.equal(serializeDesign(d),initial);
  assert.deepEqual(b,source);
});

test('P3.2 · every shortcut corresponds to an accessible, valid form and component',()=>{
  const tube=read('docs/p3-0/A.json');
  const clamp={clamp:{...defaultClamp(),clampLength:'50',clampWidth:'54'}};
  for(const [d,part] of [[tube,'rail'],[clamp,'clamp'],[read('docs/ejemplo-p2-6.json'),'clamp']]){
    for(const kind of ['holes','slots','inserts','ties','tape','magnet']){
      for(const b of alternatives(d,part,createBlock(kind))){
        assert(familyOf(variant(b)));
        if(part==='clamp'||d.rail.tube?.enabled) assert.notEqual(b.kind,'axial');
        const result=offer(d,part,b);
        assert.equal(result.state,'ready');
        const next=parseDesign(serializeDesign({...d,[part]:result.candidate}));
        assert.deepEqual(resolveDesign(next).errors,[]);
      }
    }
  }
  assert.deepEqual(alternatives(read('docs/p3-0/B.json'),'rail',createBlock('holes')),[]);
});

test('P3.2 · equal point count and position, distinct operation, preview restricted to added group',()=>{
  const d=newDesign();
  const make=style=>({rail:offer(d,'rail',{...createBlock('axial'),style,count:2}).candidate});
  const plain=make('holes'), other=make('countersink');
  assert.deepEqual(plain.rail.blocks[0].items,other.rail.blocks[0].items);
  assert.match(describe(plain).total,/Pasantes · M4 × 2/);
  assert.match(describe(other).total,/Avellanados · M4 × 2/);
  assert.match(describe(d).total,/× 0/);
  const added=offer(other,'rail',{...createBlock('axial'),style:'holes',count:1}).candidate;
  const trial={rail:added};
  const summary=downloadSummary(trial,resolveDesign(trial),t,added.blocks.at(-1));
  assert.match(summary.total,/Pasantes · M4 × 1/);
  assert.doesNotMatch(summary.total,/Avellanados/);
  assert.match(describe(trial).total,/Avellanados/);
});

test('P3.2 · body and group summaries use the same cuts and targets as the geometry',()=>{
  const d=read('docs/ejemplo-p2-6.json'), r=resolveDesign(d);
  const {byPart}=describe(d);
  for(const p of r.inventory.parts.filter(p=>p.owner==='clamp')){
    const count=halfSurface(r.clamp,p.side).cuts.length;
    assert.equal(count,p.id==='clamp_center'?2:0);
    assert.equal(byPart.get(p.id).includes('Insertos · M3 × 2'),count===2);
  }
  const combined=describe(read('docs/pre-p3-bridge-false-0.json'));
  assert.equal(combined.byPart.size,2);
  assert.doesNotMatch(combined.total,/Sin fijaciones/);
  assert.match(combined.total,/Puente inferior/);
  assert.deepEqual(describe(read('docs/p3-0/B.json')),{total:t('draftOnly'),byPart:new Map()});
});

test('P3.2 · every archived example has one translated entry per physical part',()=>{
  const examples=['public','docs'].flatMap(dir=>readdirSync(dir).filter(name=>
    (dir==='public'?/^example-.*\.json$/:/^(ejemplo-p2-|pre-p3-).*\.json$/).test(name)).map(name=>dir+'/'+name));
  assert(examples.length>=21);
  for(const file of examples){
    const d=read(file), r=resolveDesign(d);
    for(const lang of ['es','en']){
      const {byPart,total}=downloadSummary(d,r,key=>{
        assert(labels[lang][key],file+' '+key);
        return labels[lang][key];
      });
      assert.deepEqual([...byPart.keys()],r.inventory.parts.map(p=>p.id));
      for(const text of byPart.values()) assert(total.includes(text));
    }
  }
});
