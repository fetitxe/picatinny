import { newDesign } from '../src/project.js';
import { defaultClamp } from '../src/assembly.js';
import { defaultZones } from '../src/zones.js';
import { withStop } from '../src/auxiliary.js';
import { addBlock,switchLayout } from '../src/fixings.js';
import { createBlock } from '../src/fixing-catalog.js';
import { tubeDefaults } from '../src/tube.js';
import { fixture } from './strip-cases.mjs';

export const bar = options=>({...newDesign().rail,...options});
export const mounting = (rail,datum='floor')=>addBlock(rail,{...createBlock('axial'),datum,count:2});
export const clamps = ()=>{
  const plain = {...defaultClamp(),adjustment:null};
  const zoned = {...plain,zones:defaultZones()};
  return [plain,switchLayout(plain,true),zoned,switchLayout(zoned,true)];
};

export function* endCases() {
  for (const side of ['left','right']) for (const kind of ['free','stop']) {
    for (const [i,length] of ['5','5.0001','8.1667','10','100'].entries()) {
      const rail = bar({[side]:kind,[side+'Length']:length,value:['1','2','5','13','64'][i],
        [side+'Rise']:['2','0.01','2.85','5','50'][i]});
      yield ['end-'+side+'-'+kind+i,{rail}];
    }
  }
  yield ['end-mixed',{rail:bar({left:'stop',right:'free',rightLength:'10'})}];
  yield ['end-short',{rail:bar({value:'1',left:'free',right:'free',thickness:'0.01'})}];
  yield ['end-unequal',{rail:bar({driver:'length',value:'57.1357',left:'free',right:'stop',
    rightLength:'12.0013',leftLength:'6.3325',rightRise:'3.5',base:'expanded',independent:true,negative:'0'})}];
  const old=bar({left:'stop',leftLength:'0.01',right:'free',rightLength:'8'});
  delete old.leftProfile;
  yield ['end-retained',{rail:old}];
  yield ['end-lugs',{rail:{...fixture(),left:'stop',right:'free'}}];
  yield ['end-tube',{rail:bar({base:'expanded',width:'64',tube:{...tubeDefaults(),band:true},
    left:'free',right:'free',leftLength:'11',rightLength:'15'})}];
  for (const [i,clamp] of clamps().entries()) {
    for (const datum of ['floor','crest']) {
      const rail=mounting(bar({value:'9',left:'free',right:'stop',leftLength:'12'}),datum);
      yield ['end-'+datum+i,{rail,clamp}];
    }
    const rail=mounting(bar({value:'9',left:'free',leftLength:'8'}));
    yield ['end-slide'+i,withStop({rail,clamp},'right',true)];
  }
}
