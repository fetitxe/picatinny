import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import init from 'manifold-3d';
import { labels } from '../src/rail-strings.js';
import { defaultClamp,resolveDesign } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';
import { faceKinds } from '../src/face-catalog.js';
import { kinds, maxCount } from '../src/fixing-catalog.js';
import { addBlock, changeGeneral } from '../src/fixings.js';
import { newDesign,serializeDesign,parseDesign } from '../src/project.js';
import { serializeLibrary,parseLibrary,supportType } from '../src/library.js';
import { examples,p1Examples } from '../src/generated/examples.js';

const gallery={...examples,...p1Examples};
test('P1-M eight bilingual gallery entries match their portable files, support and warning state',()=>{
  const names=['rail','fixings','assembly','project','lugs','faces','knob','complete'];
  assert.deepEqual(Object.keys(gallery),names);
  const types=['rail','rail','assembly','assembly','rail','rail','clamp','assembly'];
  for (const [i,name] of names.entries()) {
    const source=JSON.parse(readFileSync('public/example-'+name+'.json','utf8'));
    const design=parseDesign(gallery[name]);
    assert.deepEqual(JSON.parse(serializeDesign(design)),source);
    assert.equal(supportType(source),types[i]);
    const result=resolveDesign(design);
    assert.deepEqual(result.errors,[]);
    assert.deepEqual(result.warnings.map(x=>x.code),name==='complete'?['washerOver']:[]);
    assert.equal(readFileSync('public/gallery/'+name+'.jpg').readUInt16BE(),0xffd8);
    for(const lang of ['es','en']) for(const suffix of ['Card','Summary']) assert(labels[lang][name+suffix]);
  }
});

test('P2-B all twenty-two project versions migrate together, validate and reload identically',()=>{
  const ajv=new Ajv2020({strict:true});
  const schema=name=>JSON.parse(readFileSync('public/'+name+'.schema.json','utf8'));
  const versions=JSON.parse(readFileSync('tests/fixtures/p2-a.json','utf8')).slice(0,11);
  versions.push(JSON.parse(readFileSync('tests/fixtures/p2-1a.json','utf8'))[1],
    {project:JSON.parse(readFileSync('tests/fixtures/p2-1b.json','utf8'))},
    {project:JSON.parse(readFileSync('docs/ejemplo-p2-1c.json','utf8'))},
    {project:JSON.parse(readFileSync("docs/ejemplo-p2-1d.json","utf8"))},{project:JSON.parse(readFileSync('docs/ejemplo-p2-1e.json'))},
    {project:JSON.parse(readFileSync('docs/ejemplo-p2-2.json'))},
    {project:JSON.parse(readFileSync('docs/ejemplo-p2-3.json'))},
    {project:JSON.parse(readFileSync('docs/ejemplo-p2-4.json'))},
    {project:JSON.parse(readFileSync('docs/ejemplo-p2-5a.json'))},
    {project:JSON.parse(readFileSync('docs/ejemplo-p2-5b.json'))},
    {project:JSON.parse(readFileSync("docs/ejemplo-p2-6.json"))});
  const entries=Array.from({length:22},(_,index)=>{
    const v=index+1, name=(['rail','rail','assembly'][index]??'project')+'-v'+v;
    ajv.addSchema(schema(name),name+'.schema.json');
    assert.equal(versions[index].project.schema,v);
    return {id:'sample-'+v,title:'v'+v,tags:[],project:versions[index].project};
  });
  ajv.addSchema(schema('project-v23'),'project-v23.schema.json');
  const validate=ajv.compile(schema('library-v1'));
  const raw={product:'alpha-tactical.picatinny.library',schema:1,entries};
  assert(validate(raw),JSON.stringify(validate.errors));
  const text=serializeLibrary(entries);
  assert(validate(JSON.parse(text)),JSON.stringify(validate.errors));
  assert.deepEqual(parseLibrary(text),parseLibrary(JSON.stringify(raw)));
  for(const [i,e] of parseLibrary(text).entries()) {
    assert.equal(e.project.schema,23);
    assert.deepEqual(parseDesign(JSON.stringify(e.project)),parseDesign(JSON.stringify(entries[i].project)));
  }
  const future=JSON.parse(text);
  future.entries.at(-1).project.schema=24;
  assert(!validate(future));
  assert.throws(()=>parseLibrary(JSON.stringify(future)));
  assert.equal(serializeLibrary(parseLibrary(text)),text);
});

test('P1-M each family at both counts or AMPS orientations on both supports generates positive volume',async()=>{
  const wasm=await init();
  wasm.setup();
  const rail={...newDesign().rail,thickness:'17',base:'expanded',width:'104',value:'24'};
  const clamp={...defaultClamp(),adjustment:null,clampHeight:'27',clampWidth:'80',clampLength:'200'};
  for (const [support,base] of Object.entries({rail,clamp})) {
    for (const kind of [...kinds,...faceKinds]) {
      for (const count of [1,maxCount]) {
        const update=kind==='amps' ? count===1 ? {metric:'M3',angle:0} : {metric:'M5',angle:90} : {count};
        const body=changeGeneral(addBlock(base,kind),kind,update);
        const design={[support]:body};
        const result=resolveDesign(design);
        assert.deepEqual(result.errors,[],support+' '+kind+' '+count);
        assert.equal((result.spec??result.clamp).cuts.length,kind==='amps'?4:count);
        assert(generateDesign(wasm,design).stats.volume>0);
      }
    }
  }
});

test('P2-I · ten portable projects migrate to v23 and keep the documented geometry',async()=>{
  const text=readFileSync('public/collection-p2.json','utf8');
  const samples=parseLibrary(text);
  assert.deepEqual(parseLibrary(serializeLibrary(samples)),samples);
  const keys=['1c','1d','1e','2','3','4','5a','5b','6','7'];
  assert.deepEqual(samples.map(e=>e.id),keys.map(k=>'p2-'+k));
  const wasm=await init();wasm.setup();
  for(const [i,{project}] of samples.entries()){
    const raw=readFileSync('docs/ejemplo-p2-'+keys[i]+'.json','utf8');
    assert.equal(project.schema,23);
    assert.deepEqual(project,JSON.parse(serializeDesign(parseDesign(raw))));
    const d=parseDesign(JSON.stringify(project));
    assert.deepEqual(resolveDesign(d).errors,[]);
    const mesh=generateDesign(wasm,d);
    assert.equal(mesh.parts.length,[6,1,1,5,5,6,4,4,4,3][i]);
    assert(mesh.stats.volume>0);
    assert.throws(()=>parseDesign(JSON.stringify({...project,schema:24})));
  }
  for(const lang of ['es','en']) assert(labels[lang].collectionP2 && labels[lang].collectionP2Hint);
});
