import { defaultClamp } from '../src/assembly.js';
import { newDesign } from '../src/project.js';
import { defaultZones } from '../src/zones.js';
import { withStop } from '../src/auxiliary.js';
import { switchLayout } from '../src/fixings.js';
import { tubeDefaults } from '../src/tube.js';
import { fixAt } from './strip-cases.mjs';
import { carrier,manual } from './bracket-cases.mjs';
import { guide } from './hook-cases.mjs';

export const small=()=>({...defaultClamp(),adjustment:null,bolt:'M3'});
export function variant(i,room=false) {
  const d=i&1?switchLayout(small(),true):small();
  return i<2?d:room?{...d,clampLength:'44',zones:{...defaultZones(),span:'20'}}:{...d,zones:defaultZones()};
}
export const closePoint=(i,offset=6.5)=>fixAt(variant(i,true),'holes',offset-(i<2?0:11),-14.5,{metric:'M3'});
export const band=(x,y)=>fixAt({...newDesign().rail,base:'expanded',width:'64',value:'3'},'ties',x,y);
export function* metricCases() {
  const rail=newDesign().rail;
  for(let i=0;i<4;i++) {
    const clamp=variant(i);
    yield ['metric-solo'+i,{clamp}];
    yield ['metric-center'+i,{rail:{...rail,value:'7'},clamp}];
    yield ['metric-end'+i,i<2?{rail:{...rail,value:'1'},clamp:{...clamp,clampLength:'10'}}:
      {rail:{...rail,value:'3',left:'free',leftLength:'5'},clamp}];
    yield ['metric-tight'+i,{rail,clamp:closePoint(i)}];
    yield ['metric-room'+i,{rail,clamp:closePoint(i,7)}];
    yield ['metric-stops'+i,withStop(withStop({rail:{...rail,value:'8'},clamp},'left',true),'right',true)];
    yield ['metric-min'+i,{clamp:{...clamp,clampWidth:'34.6',clampHeight:'11',split:'-4'}}];
    yield ['metric-max'+i,{clamp:{...clamp,clampWidth:'80',clampHeight:'80',clampLength:'120',split:'4'}}];
  }
  for(const y of [-24,24]) yield ['metric-band'+y,{rail:band(6,y),clamp:small()}];
  yield ['metric-axial',{rail:fixAt({...rail,value:'3'},'axial',5.3,0,{datum:'crest'}),clamp:small()}];
  yield ['metric-post',{rail,clamp:carrier(manual,{bolt:'M3'})}];
  yield ['metric-hook',{rail,clamp:guide({lid:true},{bolt:'M3'})}];
  yield ['metric-tube',{rail:{...rail,value:'12',base:'expanded',width:'64',
    tube:{...tubeDefaults(),x:'-22',band:true}},clamp:variant(3)}];
}
