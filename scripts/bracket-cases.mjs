import { defaultClamp } from '../src/assembly.js';
import { defaultBracket } from '../src/bracket.js';
import { newDesign } from '../src/project.js';
import { withStop } from '../src/auxiliary.js';
import { fixAt } from './strip-cases.mjs';

export const carrier=(wall={},body={})=>({...defaultClamp(),adjustment:null,...body,
  bracket:{...defaultBracket(),...wall}});
export const manual={through:true,point:{x:'2',z:'9'}};
export const blockedRail=(x=0,y=-25)=>fixAt({...newDesign().rail,value:'3',base:'expanded',width:'64'},
  'ties',x,y,{angle:90});

export function* bracketCases() {
  yield ['wall-solid',{clamp:carrier()}];
  yield ['wall-auto',{clamp:carrier({through:true})}];
  yield ['wall-manual',{clamp:carrier(manual)}];
  yield ['wall-min',{clamp:carrier({through:true,height:'14',length:'14',thickness:'2'},
    {clampWidth:'34.6',clampLength:'14.62',clampHeight:'11',adjustment:'-0.2'})}];
  yield ['wall-max',{clamp:carrier({through:true,height:'80',length:'120',thickness:'10'},
    {clampWidth:'80',clampLength:'120',clampHeight:'80',finish:'plain',adjustment:'0.4'})}];
  yield ['wall-odd',{clamp:carrier({through:true,height:'20.0001',length:'21.1234',thickness:'5.1234'},
    {split:'-4.1123',clampWidth:'41.0001'})}];
  for (const sign of [-1,1]) {
    const point={x:String(sign*3.64),z:sign===1?'6.36':'13.64'};
    yield ['wall-edge'+sign,{clamp:carrier({through:true,point},{split:String(sign*5)})}];
    yield ['wall-clear'+sign,{clamp:fixAt(carrier(manual,{clampWidth:'54',clampLength:'48'}),'holes',sign*17,-20)}];
  }
  yield ['wall-offset',{rail:newDesign().rail,clamp:carrier(manual)}];
  yield ['wall-ends',{rail:{...newDesign().rail,left:'stop',right:'free',value:'7'},clamp:carrier({through:true})}];
  yield ['wall-zip',withStop(withStop({rail:{...newDesign().rail,value:'8'},clamp:carrier(manual)},'left',true),'right',true)];
}
