import { encodeSTL } from './stl.js';
import { encodeZIP } from './zip.js';

export const partName = part=>'picatinny_'+part+'_mm.stl';
export function inventory(design) {
  return [...(design.rail?['rail']:[]),...(design.clamp?['clamp_a','clamp_b']:[])];
}

export function exportFile(design,model,scope) {
  const ids = inventory(design);
  const parts = model.parts;
  if (!ids.length || parts.length!==ids.length || parts.some((p,i)=>p.part!==ids[i]))
    throw new Error('archive');
  const chosen = scope==='assembly' && ids.length===3 ? parts :
    scope==='clamp' && design.clamp ? parts.filter(p=>p.part!=='rail') :
    parts.filter(p=>p.part===scope);
  if (!chosen.length) throw new Error('archive');
  const files = chosen.map(p=>({name:partName(p.part),data:encodeSTL(p)}));
  if (files.length===1) return {...files[0],type:'model/stl'};
  return { name:'picatinny_'+scope+'_mm.zip',type:'application/zip',data:encodeZIP(files) };
}

export function modelStats(parts) {
  const bounds = (key,fn)=>[0,1,2].map(i=>fn(...parts.map(p=>p.stats[key][i])));
  const sum = key=>parts.reduce((s,p)=>s+p.stats[key],0);
  return {min:bounds('min',Math.min),max:bounds('max',Math.max),
    volume:sum('volume'),vertices:sum('vertices'),triangles:sum('triangles'),euler:sum('euler')};
}
