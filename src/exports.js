import { encodeSTL, writeSTL } from './stl.js';
import { writeZIP } from './zip.js';
import { resolveDesign } from './assembly.js';
import { checkModel, projectInventory, selectParts, stlSize } from './inventory.js';

export const inventory = design=>projectInventory(design).parts.map(p=>p.id);

export function exportFile(design,model,scope) {
  if ((design.auxiliaries || design.rail?.tube || design.rail?.lugs || design.rail?.blocks ||
      design.clamp?.hook?.enabled || design.clamp?.vJoint || design.clamp?.secondBolt || design.clamp?.bolt || design.clamp?.control || design.clamp?.tripart || design.clamp?.zones || design.clamp?.blocks) &&
      resolveDesign(design).errors.length) throw new Error('dimensions');
  return exportInventory(projectInventory(design),model,scope);
}

export function exportInventory(plan,model,scope=plan.scope) {
  checkModel(plan,model);
  const chosen = selectParts(plan,scope);
  const meshes = new Map(model.parts.map(p=>[p.part,p]));
  if (chosen.length===1) {
    const [entry] = chosen;
    return {name:entry.filename,type:'model/stl',data:encodeSTL(meshes.get(entry.id),entry)};
  }
  const files = chosen.map(entry=>{
    const mesh = meshes.get(entry.id);
    return {name:entry.filename,size:stlSize(mesh.indices.length/3),
      write:target=>writeSTL(mesh,entry,target)};
  });
  return {name:'picatinny_'+scope+'_mm.zip',type:'application/zip',data:writeZIP(files,chosen)};
}

export function modelStats(parts) {
  const bounds = (key,fn)=>[0,1,2].map(i=>fn(...parts.map(p=>p.stats[key][i])));
  const sum = key=>parts.reduce((s,p)=>s+p.stats[key],0);
  return {min:bounds('min',Math.min),max:bounds('max',Math.max),
    volume:sum('volume'),vertices:sum('vertices'),triangles:sum('triangles'),euler:sum('euler')};
}
