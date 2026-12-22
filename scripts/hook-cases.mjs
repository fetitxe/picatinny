import { defaultClamp } from '../src/assembly.js';
import { defaultHook } from '../src/hook.js';
import { newDesign } from '../src/project.js';
import { withStop } from '../src/auxiliary.js';
import { fixAt } from './strip-cases.mjs';

export const guide=(hook={},body={})=>({...defaultClamp(),adjustment:null,...body,hook:{...defaultHook(),...hook}});
export const hookRail=(x,y=-21.15,value='3')=>fixAt({...newDesign().rail,value,base:'expanded',width:'64'},
  'ties',x,y);
export function* hookCases() {
  yield ['hook-default',{clamp:guide()}];
  yield ['hook-manual',{clamp:guide({x:'-3'})}];
  yield ['hook-min',{clamp:guide({length:'8',diameter:'2'},{clampWidth:'34.6',clampLength:'10',clampHeight:'11'})}];
  yield ['hook-max',{clamp:guide({length:'40',diameter:'8'},{clampWidth:'80',clampLength:'40',clampHeight:'80',finish:'plain'})}];
  yield ['hook-fraction',{clamp:guide({length:'11.2345',diameter:'5.1235',x:'-3.3123'},
    {clampWidth:'41.0001',clampHeight:'18.1234',split:'-4.1123'})}];
  yield ['hook-chamfers',{clamp:guide({length:'23.38',diameter:'8'})}];
  for (const sign of [-1,1]) {
    yield ['hook-edge'+sign,{clamp:guide({x:String(sign*5.69)},{split:String(sign*5)})}];
    yield ['hook-clear'+sign,{clamp:fixAt(guide({x:String(-sign*4)},{clampWidth:'54',clampLength:'48'}),'holes',sign*17,-20)}];
  }
  yield ['hook-offset',{rail:newDesign().rail,clamp:guide({x:'2.2345'})}];
  yield ['hook-ends',{rail:{...newDesign().rail,left:'stop',right:'free',value:'7'},clamp:guide()}];
  yield ['hook-zip',withStop(withStop({rail:{...newDesign().rail,value:'6'},clamp:guide({x:'-3'})},'left',true),'right',true)];
}
