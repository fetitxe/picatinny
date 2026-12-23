import {newDesign} from '../src/project.js';
import {variant} from './metric-cases.mjs';
import {addBlock,changeItem} from '../src/fixings.js';
import {createBlock} from '../src/fixing-catalog.js';
import {selectControl} from '../src/controls.js';
export const centerGroup=(metric='M3',count=2)=>({...createBlock('inserts'),metric,count,target:'center'});
export const sampleBody=(i,mode='standard')=>({...selectControl(variant(i),mode),clampLength:'44',vJoint:true});
export function plate(segmented=true) {
  let clamp=addBlock({...sampleBody(segmented?3:1),split:'2.5'},centerGroup());
  for(const [id,x] of [['p1','-10'],['p2','10']]) clamp=changeItem(clamp,'inserts',id,{x});
  return {rail:newDesign().rail,clamp};
}
export function* centerCases() {
  yield ['center-plate',plate()];
  yield ['center-flat',plate(false)];
  for(let i=0;i<4;i++) {
    for(const mode of ['standard','m3','knob','cam']) {
      const c=sampleBody(i,mode);
      yield ['guide-'+i+mode,{rail:newDesign().rail,clamp:c}];
      if(i%2) for(const m of ['M3','M4','M5']) {
        yield ['center-'+i+mode+m,{clamp:addBlock(c,centerGroup(m,1))}];
      }
    }
    for(const [j,split] of ['-6','6'].entries())
      yield ['guide-edge'+i+j,{clamp:{...sampleBody(i),clampHeight:'17.8',clampWidth:'34.6',split}}];
    if(i>1) for(const mode of ['standard','m3']) {
      const body={...sampleBody(i,mode),secondBolt:true,clampHeight:'23'};
      yield ['guide-dual'+i+mode,{rail:newDesign().rail,clamp:i===3?addBlock(body,centerGroup('M5')):body}];
    }
  }
  for(const m of ['M3','M4','M5']) {
    const {vJoint,...c}=sampleBody(3);
    yield ['center-wide'+m,{clamp:addBlock({...c,clampLength:'120'},centerGroup(m,8))}];
  }
}
