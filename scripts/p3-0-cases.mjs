import assert from 'node:assert/strict';
import {readFile, readdir, mkdir, writeFile} from 'node:fs/promises';
import {newDesign,parseDesign,serializeDesign} from '../src/project.js';
import {resolveDesign,regenerateDesignBlock,defaultClamp} from '../src/assembly.js';
import {changeItem,changeSupport} from '../src/fixings.js';
import {tubeDefaults,autoChord} from '../src/tube.js';
import {createBlock} from '../src/fixing-catalog.js';
import {offer} from '../src/availability.js';

const out='artifacts/p3-0/';
await mkdir(out,{recursive:true});
const read=async file=>readFile('docs/'+file+'.json','utf8');
const fixture=async (name,content)=>{
  const path='docs/p3-0/'+name+'.json';
  if(process.argv.includes('--fixtures')) await writeFile(path,content);
  else assert.deepEqual(JSON.parse(await readFile(path,'utf8')),JSON.parse(content));
};
const manual=JSON.parse(await read('ejemplo-p2-5b'));
const group=manual.rail.blocks[0];
group.mode='manual';
group.items.forEach(i=>i.x=String(Number(i.x)+1));
await fixture('ajuste',JSON.stringify(manual,null,2)+'\n');
const rail={...newDesign().rail,base:'expanded',width:'64',tube:{...tubeDefaults(),automatic:true}};
const start=offer({rail},'rail',createBlock('holes')).candidate;
await fixture('A',serializeDesign({rail:start}));
const d=parseDesign(await read('pre-p3-mixed'));
const bad=changeItem(d.rail,'axial-2','p1',{x:d.rail.blocks[0].items[0].x});
const clamp={...defaultClamp(),adjustment:null,clampLength:'45',fastening:{count:2,centers:['0','1']}};
await fixture('B',serializeDesign({rail:bad,clamp}));
const fixed={...clamp,fastening:{count:2,centers:null}};
const candidate=regenerateDesignBlock({rail:bad,clamp:fixed},'rail','axial-2').candidate;
const withDiameter=(r,diameter)=>changeSupport(r,{...r,tube:{...r.tube,diameter,chord:autoChord(diameter)}});
const errors=d=>resolveDesign(d).errors.map(e=>e.code);
const paths=[['40'],['','4','40']];
const A=[start,changeItem(start,'holes','p1',{y:'-22.25'})].flatMap(initial=>paths.map(path=>{
  const result=path.reduce(withDiameter,initial);
  return {path,mode:result.blocks[0].mode,y:result.blocks[0].items.map(i=>Number(i.y)),errors:errors({rail:result})};
}));

const B={
  initial:errors({rail:bad,clamp}),
  axes:resolveDesign({rail:bad,clamp:fixed}).clamp.axes,
  afterFirst:errors({rail:bad,clamp:fixed}),afterBoth:errors({rail:candidate,clamp:fixed})
};
const widths=['26','35.2489','35.249','35.2491'].map(width=>{
  const {state,min}=offer({rail:{...rail,tube:undefined,width}},'rail',createBlock('holes'));
  return {width,state,min};
});
const sample=parseDesign(JSON.stringify(manual));
const heights=['16','16.5999','16.6','16.6001','18'].map(clampHeight=>({
  clampHeight,errors:errors({...sample,clamp:{...sample.clamp,clampHeight}})
}));
const examples={};
const {entries}=JSON.parse(await readFile('public/collection-p2.json','utf8'));
assert.equal(entries.length,10);
assert.equal(new Set(entries.map(e=>e.id)).size,10);
for(const [folder,prefix,total] of [['public','example-',8],['docs','ejemplo-p2-',10],['docs','pre-p3-',3]]){
  const files=(await readdir(folder)).filter(f=>f.startsWith(prefix)&&f.endsWith('.json')).sort();
  assert.equal(files.length,total);
  for(const file of files){
    const raw=await readFile(folder+'/'+file,'utf8');
    const design=parseDesign(raw);
    assert.deepEqual(errors(design),[],file);
    const saved=serializeDesign(design);
    assert.equal(JSON.parse(saved).schema,23);
    assert.equal(serializeDesign(parseDesign(saved)),saved);
    examples[file]=JSON.parse(raw).schema;
    if(file.startsWith('ejemplo-')){
      const {project}=entries.find(e=>'ejemplo-'+e.id+'.json'===file);
      assert.equal(serializeDesign(parseDesign(JSON.stringify(project))),saved);
    }
  }
}
const report={A,B,widths,heights,examples};
console.log(JSON.stringify(report));
assert.deepEqual(widths.map(i=>i.state),['dimension','dimension','ready','ready']);
assert.equal(widths[1].min,35.249);
assert.deepEqual(heights.map(i=>!!i.errors.length),[true,true,false,false,false]);
assert.deepEqual(B.initial,['collision','boltMotion','boltPitch','noMount']);
assert.deepEqual(B.axes,[-15.0114,15.0114]);
assert.deepEqual(B.afterFirst,['collision']);
assert.deepEqual(B.afterBoth,[]);
assert.deepEqual(A.map(i=>i.mode),['auto','auto','manual','manual']);
for(const i of [0,2,3]){
  assert.deepEqual(A[i].y,[-22.25,22.25]);
  assert.deepEqual(A[i].errors,['tubeAccess','tubeAccess']);
}
assert.deepEqual(A[1].y,[-26,26]);
assert.deepEqual(A[1].errors,[]);
await writeFile(out+'model.json',JSON.stringify(report,null,2)+'\n');
