import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import { examples } from '../src/generated/examples.js';
import { withStop } from '../src/auxiliary.js';
import { defaultLugs } from '../src/lugs.js';
import { libraryLimits, matchesEntry, parseLibrary, putEntry, readLibrary, serializeLibrary } from '../src/library.js';
import { parseDesign, serializeDesign } from '../src/project.js';
import { resolveDesign } from '../src/assembly.js';
import { changeItem } from '../src/fixings.js';
import { createBlock,kinds } from '../src/fixing-catalog.js';
import { labels } from '../src/rail-strings.js';

const schema = name=>JSON.parse(readFileSync('public/'+name+'.schema.json','utf8'));
const project = JSON.parse(examples.project);
const base = {id:'entry-1',title:'Cámara 🎥',tags:['Foto','montaña'],project};
const wrap = entries=>({product:'alpha-tactical.picatinny.library',schema:1,entries});
const sample = ()=>Object.values(examples).map((text,i)=>({...base,id:'a'+i,project:JSON.parse(text)}));
const fail = (data,code,index)=>assert.throws(()=>parseLibrary(JSON.stringify(data)),
  e=>e.message===code && e.entry===index,code+' '+index);

test('P1-D original examples, previews, ES/EN and isolated editable copies',()=>{
  assert.deepEqual(Object.keys(examples),['rail','fixings','assembly','project']);
  for (const [name,text] of Object.entries(examples)) {
    const source = JSON.parse(readFileSync('public/example-'+name+'.json','utf8'));
    assert.deepEqual(JSON.parse(text),source);
    assert(readFileSync('public/gallery/'+name+'.jpg').length>0);
    for (const l of ['es','en']) for (const suffix of ['Card','Summary']) assert(labels[l][name+suffix]);
    const edit = parseDesign(text);
    edit.rail.value = '999';
    assert.deepEqual(JSON.parse(serializeDesign(parseDesign(text))),source);
  }
});

test('P1-D public envelope schema with all project schemas and a conflicting draft',()=>{
  const ajv = new Ajv2020({strict:true});
  for (const name of ['rail-v1','rail-v2','assembly-v3','project-v4','project-v5','project-v6','project-v7','project-v8','project-v9','project-v10','project-v11','project-v12','project-v13','project-v14','project-v15','project-v16','project-v17','project-v18','project-v19','project-v20','project-v21','project-v22','project-v23'])
    ajv.addSchema(schema(name),name+'.schema.json');
  const validate = ajv.compile(schema('library-v1'));
  const draft = parseDesign(examples.project);
  draft.rail = changeItem(draft.rail,'slots','p1',{y:'0'});
  draft.clamp = changeItem(draft.clamp,'nuts','p1',{x:'0'});
  const data = serializeDesign(draft);
  const entries = [...sample(),{...base,project:JSON.parse(data)}];
  const project5 = JSON.parse(serializeDesign(withStop(draft,'right',true)));
  assert(validate(wrap([{...base,project:project5}])),JSON.stringify(validate.errors));
  assert(!validate(wrap([{...base,project:{...project5,auxiliaries:[]}}])));
  const project6 = JSON.parse(serializeDesign({...draft,rail:{...draft.rail,base:'lugs',lugs:defaultLugs()}}));
  assert(validate(wrap([{...base,project:project6}])),JSON.stringify(validate.errors));
  assert(!validate(wrap([{...base,project:{...project6,lugs:{}}}])));
  assert(!validate(wrap([{...base,project:{...project6,support:project5}}])));
  const saved = serializeLibrary(entries);
  assert(validate(JSON.parse(saved)),JSON.stringify(validate.errors));
  assert(!validate(wrap([{...base,project:{...project,schema:5}}])));
  const loaded = parseLibrary(saved);
  assert.deepEqual(loaded,entries);
  assert.deepEqual(loaded.map(e=>e.project.schema),Array(5).fill(23));
  assert.equal(serializeLibrary(loaded),saved);
  const copy = parseDesign(JSON.stringify(loaded.at(-1).project));
  assert.equal(resolveDesign(copy).errors.length,2);
  assert.equal(serializeDesign(copy),data);
  assert.deepEqual(parseLibrary(serializeLibrary([])),[]);
});

test('P1-D snapshots, independent nested data, ID reuse protection and metadata-only edits',()=>{
  const first = putEntry([],{title:'  Test ',tags:' foto , cámara ',project:structuredClone(project)});
  assert.equal(first[0].title,'Test');
  assert.deepEqual(first[0].tags,['foto','cámara']);
  const pair = putEntry(first,{title:'Otra',tags:'',project:first[0].project});
  assert.notEqual(pair[0].id,pair[1].id);
  const edited = putEntry(pair,{id:pair[1].id,title:'Nueva',tags:'nuevo',project:null});
  assert.deepEqual(edited[0],first[0]);
  assert.equal(edited[1].id,pair[1].id);
  assert.equal(edited[1].title,'Nueva');
  assert.equal(pair[1].title,'Otra');
  assert.deepEqual(edited[1].project,project);
  edited[1].project.rail.blocks[0].items[0].x = '9';
  assert.deepEqual(edited[0].project,project);
  assert.deepEqual(pair[1].project,project);
  assert.throws(()=>putEntry(pair,{id:'missing',title:'OK',tags:''}),/libraryID/);
});

test('P1-D filter by title, tag, project type and locale-independent Unicode',()=>{
  const [rail,,assembly] = sample();
  const clamp = structuredClone(assembly);
  delete clamp.project.rail;
  assert(matchesEntry(rail,'ca\u0301mARA','rail'));
  assert(matchesEntry(assembly,' MONTAÑA ','assembly'));
  assert(matchesEntry(clamp,'fot','clamp'));
  assert(!matchesEntry(clamp,'','assembly'));
  assert(!matchesEntry(rail,'cámara','assembly'));
  assert(!matchesEntry(rail,'missing',''));
  assert(matchesEntry(rail,'',''));
});

test('P1-D full validation locates the bad entry and leaves the previous snapshot unchanged',()=>{
  const active = sample(), before = serializeLibrary(active);
  for (const bad of [null,{},[],project,{...wrap([]),url:'external'}, {...wrap([]),entries:{}}])
    fail(bad,'libraryFormat');
  fail({...wrap([]),schema:2},'libraryVersion');
  const deep = JSON.stringify(wrap([base])).replace(JSON.stringify(project),'['.repeat(20000)+'0'+']'.repeat(20000));
  assert.throws(()=>parseLibrary(deep),e=>e.entry===1 && ['invalidFile','foreign'].includes(e.message));
  for (const [bad,code] of [[{...base,id:'a0'},'duplicateID'],[{...base,id:'a/b'},'libraryID'],
    [{...base,id:'x'.repeat(65)},'libraryID'],[{...base,mesh:{}},'libraryEntry'],
    [null,'libraryEntry'],[{...base,project:{...project,schema:24}},'version'],
    [{...base,project:{...project,reference:'future'}},'version'],
    [{...base,project:{...project,asset:'http://example.invalid'}},'invalidFile'],
    [{...base,project:{...project,unit:'cm'}},'invalidFile'],
    [{...base,project:{...project,product:'other'}},'foreign']])
    fail(wrap([...active,bad]),code,5);
  const broken = structuredClone(base);
  broken.project.rail.blocks[0].items[0].id='p2';
  fail(wrap([...active,broken]),'invalidFile',5);
  assert.throws(()=>parseLibrary('{'),/syntax/);
  assert.throws(()=>parseDesign(before),/foreign/);
  assert.equal(serializeLibrary(active),before);
});

test('P1-D title and tag limits count Unicode characters, repeated tags and unsupported controls',()=>{
  const good = {...base,title:'🎥'.repeat(80),tags:Array.from({length:8},(_,i)=>'á'.repeat(31)+i)};
  assert.deepEqual(parseLibrary(serializeLibrary([good])),[good]);
  for (const title of [false,'','\t',' x','x ','x\nx','\ud800',good.title+'x'])
    fail(wrap([{...base,title}]),'invalidTitle',1);
  for (const tags of ['x',['a,b'],[''],['uno','UNO'],['á','a\u0301'],['a'.repeat(33)],[...good.tags,'9']])
    fail(wrap([{...base,tags}]),'invalidTags',1);
  const html = '<img src=x onerror=alert(1)>';
  assert.equal(parseLibrary(serializeLibrary([{...base,title:html}]))[0].title,html);
});

test('P1-D byte and count limits in both directions, UTF-8 and short circuit before file read',async()=>{
  const entries = Array.from({length:100},(_,i)=>({...base,id:String(i)}));
  const text = serializeLibrary(entries);
  assert.equal(parseLibrary(text).length,100);
  const padded = text+' '.repeat(libraryLimits.bytes-Buffer.byteLength(text));
  assert.equal((await readLibrary(new Blob([padded]))).length,100);
  assert.throws(()=>parseLibrary(padded+' '),/librarySize/);
  await assert.rejects(readLibrary({size:libraryLimits.bytes+1,arrayBuffer:()=>assert.fail()}),/librarySize/);
  await assert.rejects(readLibrary(new Blob([new Uint8Array([0xff])])),/libraryEncoding/);
  fail(wrap([...entries,base]),'libraryCount');
  assert.throws(()=>serializeLibrary([...entries,base]),/libraryCount/);
  assert.throws(()=>putEntry(entries,{title:'Test',tags:'',project}),/libraryCount/);
  const big = structuredClone(project);
  for (const part of [big.rail,big.clamp]) part.blocks = kinds.map(k=>({...createBlock(k),mode:'manual',
    items:Array.from({length:16},(_,i)=>({id:'u'+(i+1),x:'-999999.9999',y:'-999999.9999',angle:0,removed:i>1}))}));
  assert.throws(()=>serializeLibrary(entries.map(e=>({...e,project:big}))),/librarySize/);
  assert.equal(serializeLibrary(entries),text);
});
