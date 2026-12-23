import { newDesign } from '../src/project.js';
import { selectControl } from '../src/controls.js';
import { withStop } from '../src/auxiliary.js';
import { variant } from './metric-cases.mjs';
import { fixAt } from './strip-cases.mjs';

export const dual=(i,n=2)=>{
  const d=selectControl(variant(2+i%2),i<2?'m3':'standard');
  return {...d,secondBolt:true,clampLength:String(n*12),zones:{...d.zones,count:n}};
};

// Explicit independent centers on the existing flat minimal base.
export function panel(rail,metric='M4',datum='floor') {
  const sample=fixAt(rail,'axial',-10,0,{metric,datum,count:2});
  const b=sample.blocks.at(-1);
  b.items.push({...b.items[0],id:'p2',x:'10'});
  return sample;
}

export function* dualCases() {
  const rail=newDesign().rail;
  for (let i=0;i<4;i++) {
    const clamp=dual(i);
    yield ['dual-panel'+i,{rail:panel(rail,i<2?'M3':'M4'),clamp}];
    yield ['dual-alone'+i,{clamp}];
    yield ['dual-end'+i,{rail:{...rail,value:'3',left:'free',leftLength:'5'},clamp}];
    for (let n=2;n<=6;n++)
      yield ['dual-center'+i+'n'+n,{rail:{...rail,value:'12'},clamp:dual(i,n)}];
    yield ['dual-limits'+i,{clamp:{...clamp,clampWidth:'34.6',clampHeight:i<2?'15.85':'16.6',split:'6'}}];
    yield ['dual-wide'+i,{clamp:{...clamp,clampWidth:'80',clampHeight:'80',split:'-6',clampLength:'250',
      zones:{...clamp.zones,span:'120'}}}];
    yield ['dual-exact'+i,{rail:{...rail,value:'9'},clamp:{...clamp,clampLength:'34.0152',
      zones:{...clamp.zones,span:'12'}}}];
    yield ['dual-manual'+i,{rail,clamp:{...dual(i,3),clampLength:'42',
      zones:{...dual(i,3).zones,centers:['14','-14','0']}}}];
    yield ['dual-low'+i,{clamp:fixAt(clamp,'magnet',-6,-12)}];
    yield ['dual-high'+i,{clamp:fixAt({...clamp,clampHeight:'20'},'magnet',6,-12)}];
    yield ['dual-hole'+i,{clamp:fixAt(dual(i,3),'holes',12,14.5,{metric:'M3'})}];
    yield ['dual-stops'+i,withStop(withStop({rail:{...rail,value:'8'},clamp},'left',true),'right',true)];
  }
}
