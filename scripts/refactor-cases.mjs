import {defaultClamp} from '../src/assembly.js';
import {newDesign} from '../src/project.js';
import {addBlock} from '../src/fixings.js';
import {createBlock} from '../src/fixing-catalog.js';
import {defaultLugs} from '../src/lugs.js';
import {tubeDefaults,loopDefaults} from '../src/tube.js';

export function* refactorCases(){
  const {rail}=newDesign();
  const axis=props=>({...createBlock('axial'),metric:'M3',...props});
  for(const style of ['slots','inserts','nuts']) for(const metric of ['M3','M4','M5']) {
    const b=axis({metric,style,count:3,...(style==='slots'?{travel:'6.5'}:{})});
    yield [style+metric,{rail:addBlock({...rail,thickness:'8',value:'9'},b)}];
  }
  yield ['panel-slots',{rail:addBlock({...rail,value:'18'},axis({style:'slots',travel:'23',grid:20,count:4}))}];
  let mixed=rail;
  for(const style of ['counterbore','countersink','holes'])
    mixed=addBlock(mixed,axis({style,count:2}));
  yield ['mixed',{rail:mixed}];
  yield ['short',{rail:addBlock({...rail,driver:'length',value:'19'},axis({count:2}))}];
  for(const expanded of [true,false]) for(const x of ['-7','0','20.0228']){
    const lugs=defaultLugs();
    if(expanded) lugs.expanded=true;
    lugs.negative={...lugs.negative,count:1,centers:['0'],reach:'31'};
    const tube={...tubeDefaults(),x,band:true,diameter:expanded?'120':'25',loops:loopDefaults()};
    yield ['bridge-'+expanded+'-'+x,{rail:{...rail,base:'lugs',width:'26',tube,lugs}}];
  }
  const clamp={...defaultClamp(),adjustment:null,clampLength:'60',fastening:{count:2,centers:null}};
  yield ['alternate',{rail:addBlock(rail,axis({datum:'crest',count:2})),clamp}];
}
