import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import init from 'manifold-3d';
import {generateDesign} from '../src/assembly-geometry.js';
import {defaultClamp,resolveDesign} from '../src/assembly.js';
import {newDesign,parseDesign,serializeDesign} from '../src/project.js';
import {buildSTEP} from '../src/step-kernel.js';
import {addBlock,changeItem,changeGeneral,switchLayout} from '../src/fixings.js';
import {createBlock} from '../src/fixing-catalog.js';
import {tubeDefaults,loopDefaults} from '../src/tube.js';
import {defaultZones} from '../src/zones.js';
import {exportFile} from '../src/exports.js';
import {bodyMinimum} from '../src/fastening.js';
import {stepTarget} from '../src/step-shapes.js';
import {endCases} from './end-cases.mjs';
import {refactorCases} from './refactor-cases.mjs';
const wasm=await init();wasm.setup();
const oc=await createRequire(import.meta.url)('replicad-opencascadejs')({print(){},printErr(){}});
const subset=process.argv.includes('--limits')?'limits':process.argv.includes('--ends')?'ends':'solids';
const out='artifacts/pre-p3/'+subset+'/';
await mkdir(out,{recursive:true});
const rows=[],errors=[];
const {rail}=newDesign(), clamp={...defaultClamp(),adjustment:null};
async function run(id,d) {
  if (subset==='limits' && !id.startsWith('limit-')) return;
  if (subset==='ends' && !id.startsWith('free-') && !id.startsWith('end-')) return;
  try {
    const text=serializeDesign(d), restored=parseDesign(text);
    assert.equal(serializeDesign(restored),text);
    const r=resolveDesign(restored);
    assert.deepEqual(r.errors,[]);
    const obj=generateDesign(wasm,restored);
    await writeFile(out+id+'.json',text);
    for(const entry of r.inventory.parts) {
      const file=id+'_'+entry.id;
      const stl=exportFile(restored,obj,'part:'+entry.id).data;
      const bytes=buildSTEP(oc,r,entry);
      await writeFile(out+file+'.stl',new Uint8Array(stl));
      await writeFile(out+file+'.step',bytes);
      rows.push({file,...stepTarget(r,entry)});
    }
  } catch(e){errors.push([id,e.stack?.slice(0,600)]);console.error(id,e.message.slice(0,340));}
}
if(subset==='solids') for(const [id,d] of refactorCases()) await run('refactor-'+id,d);
for(const diameter of ['15','25','40.0001','60','120','250','1000']) {
  for(const band of [false,true]) await run('tube-'+diameter+'-'+band,{rail:{...rail,
    tube:{...tubeDefaults(),chord:'12',diameter,band,loops:loopDefaults()}}});
}
for(const style of ['counterbore','countersink','holes']) for(const metric of ['M3','M4','M5']){
  const block={...createBlock('axial'),metric,style,count:3};
  await run('axis-'+style+'-'+metric,{rail:addBlock({...rail,value:'9'},block)});
}
for(const tri of [false,true]){
  const body=switchLayout(clamp,tri);
  for(const [name,settings] of Object.entries({m3:{bolt:'M3',clampWidth:'27',clampHeight:'9.3'},m4:{clampWidth:'26',clampHeight:'10'},knob:{control:'knob'},cam:{control:'cam'}})){
    const min=bodyMinimum({...body,...settings});
    await run('limit-'+name+tri,{clamp:{...body,...settings,clampWidth:String(min.width),clampHeight:String(min.height)}});
    const c={...body,...settings,clampLength:'135',fastening:{count:3,centers:null}};
    await run('multi-'+name+tri,{rail:{...rail,value:'18'},clamp:c});
    await run('pads-'+name+tri,{clamp:{...c,zones:{...defaultZones(),span:'30'},fastening:{count:2,centers:null}}});
  }
  const pad={...body,clampLength:'64',zones:defaultZones(),clampWidth:'64'};
  for(const x of ['0','20','21','22']) {
    const band=changeItem(changeGeneral(addBlock(pad,'ties'),'ties',{count:1}),'ties','p1',{x});
    await run('tie-'+x+tri,{clamp:band});
  }
}
for (const length of [16,5.1,5.5,6,6.5,7,7.5,8,8.5,9,9.5,10,11,12,13,14,15,17,18,19,20,25,30,40,50,80]) {
  await run('free-'+length,{rail:{...rail,right:'free',rightLength:String(length)}});
}
for(const [id,d] of endCases()) if(id.startsWith('end-')&&!d.clamp) await run(id,d);
await writeFile(out+'targets.json',JSON.stringify(rows));await writeFile(out+'errors.json',JSON.stringify(errors,null,2));
console.log(rows.length,'pairs',errors.length,'failures');
if(errors.length)process.exitCode=1;
