import {createBlock,requested,variant,circular,faceKinds} from './fixing-catalog.js';
import {offer} from './availability.js';
import {resolveDesign} from './assembly.js';

export const families=Object.freeze({fastener:[...circular,'slots'],passage:['ties','straps'],recess:faceKinds});
export const familyOf=kind=>kind==='axial'?'fastener':Object.keys(families).find(k=>families[k].includes(kind));

// Only on request. Test the same quantity and metric first. Every shortcut
// must pass both the picker and the complete project, including neighbours.
export function alternatives(design,part,source) {
  const count=requested(source);
  const preferred=source.kind==='axial'?source.style??'counterbore':variant(source);
  const types=[preferred,...families.fastener];
  const options=[];
  if(part==='rail') {
    for(const style of new Set(types.filter(k=>families.fastener.includes(k)))) {
      const b={...createBlock('axial'),style};
      if(style==='slots') b.travel=source.travel??'4';
      options.push(b);
    }
  }
  for(const kind of new Set([...types,...families.passage,...families.recess])) {
    const b=createBlock(kind);
    if(b.kind==='slots') b.travel=source.travel??'4';
    if(part==='clamp' && kind==='inserts' && design.clamp.tripart?.active)
      options.push({...b,target:'center'});
    options.push(b);
  }
  const found=[];
  for(const n of new Set([count,1])) {
    for(const candidate of options) {
      const b={...candidate,count:n};
      if(source.metric && b.metric) b.metric=source.metric;
      const result=offer(design,part,b);
      if(result.state!=='ready' || resolveDesign({...design,[part]:result.candidate}).errors.length) continue;
      found.push(b);
      if(found.length===3) return found;
    }
    if(found.length) break;
  }
  return found;
}
