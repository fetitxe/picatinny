import { newDesign } from '../src/project.js';
import { changeLug,defaultLugs } from '../src/lugs.js';
import { createBlock } from '../src/fixing-catalog.js';
import { addBlock,switchLayout } from '../src/fixings.js';
import { defaultClamp } from '../src/assembly.js';
import { defaultZones } from '../src/zones.js';
import { withStop } from '../src/auxiliary.js';

export const stripRail = (width='26',options={})=>({...newDesign().rail,base:'lugs',
  lugs:{...defaultLugs(),expanded:true},width,thickness:'7',...options});

export function fixAt(rail,kind,x,y,options={}) {
  const block = {...createBlock(kind),count:1,...options,mode:'manual',
    items:[{id:'p1',x:String(x),y:String(y),angle:0,removed:false}]};
  return {...rail,blocks:[...(rail.blocks??[]),block]};
}

export const fixture = ()=>addBlock(changeLug(changeLug(stripRail(),'positive',{reach:'6'}),
  'negative',{reach:'6'}),'amps');

export function* stripCases() {
  yield ['strip-plain',{rail:stripRail()}];
  yield ['strip-amps',{rail:fixture()}];
  yield ['strip-wide',{rail:stripRail('50')}];
  yield ['strip-half',{rail:stripRail('41.4605')}];
  const uneven = stripRail('26',{value:'8',independent:true,negative:'11.1641',positive:'17.1641'});
  yield ['strip-unequal',{rail:changeLug(changeLug(uneven,'positive',{count:4}),'negative',{count:1,reach:'11'})}];
  for (const [side,sign] of [['negative',-1],['positive',1]]) {
    const other = sign===1?'negative':'positive';
    const onOne = changeLug({...uneven,[other]:'0'},other,{enabled:false});
    yield ['strip-'+side,{rail:changeLug(onOne,side,{count:4})}];
    yield ['strip-min-'+side,{rail:changeLug(onOne,side,{reach:'0.01',count:1})}];
    yield ['strip-max-'+side,{rail:changeLug({...onOne,[side]:'84'},side,{reach:'16'})}];
    yield ['strip-corner-'+side,{rail:fixAt(stripRail('40'),'holes',sign*8.6114,sign*17.4)}];
    yield ['strip-limit-'+side,{rail:fixAt(stripRail('41.4604'),'holes',0,sign*17.2202)}];
    yield ['strip-gap-'+side,{rail:fixAt(stripRail('50'),'nuts',0,sign*17.2202)}];
    yield ['strip-exit-'+side,{rail:fixAt(stripRail('50'),'nuts',sign*15.0114,sign*17.2202)}];
    yield ['strip-blind-'+side,{rail:fixAt(stripRail(),'magnet',sign*15.0114,sign*13)}];
    yield ['strip-band-'+side,{rail:fixAt(stripRail(),'straps',sign*15.0114,sign*13)}];
  }
  for (const [site,x] of [['gap',1.9014],['exit',10.1214]])
    yield ['strip-m5-'+site,{rail:fixAt(stripRail('50'),'nuts',x,17.2202,{metric:'M5'})}];
  const bare = stripRail('50');
  let mixed = fixAt(bare,'nuts',-15.0114,17.2202);
  mixed = fixAt(mixed,'straps',15.0114,25);
  mixed = fixAt(mixed,'holes',0,-17.2202);
  mixed = fixAt(mixed,'magnet',-15.0114,-25);
  yield ['strip-mixed',{rail:mixed}];
  const anchored = {centers:['-19','19']};
  const mounted = addBlock(changeLug(changeLug(stripRail('26',{value:'9'}),'negative',anchored),
    'positive',anchored),'amps');
  for (const key of ['standard','knob','cam']) {
    const clamp = key==='standard'?defaultClamp():{...switchLayout({...defaultClamp(),zones:defaultZones()},true),control:key};
    const pair = {rail:key==='standard'?mounted:{...mounted,value:'8'},clamp};
    yield ['strip-'+key,withStop(withStop(pair,'left',true),'right',true)];
  }
}
