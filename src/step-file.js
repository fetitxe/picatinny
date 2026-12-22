import { limits,selectParts } from './inventory.js';

export function stepPlan(inventory,scope,format) {
  if (format!=='step' || typeof scope!=='string') throw new Error('unsupported');
  const parts = selectParts(inventory,scope).map(p=>({...p,filename:p.filename.replace(/\.stl$/,'.step')}));
  const archive = parts.length>1;
  return {parts,archive,name:archive?'picatinny_'+scope+'_step_mm.zip':parts[0].filename,
    type:archive?'application/zip':'model/step'};
}

export function checkStepFile(plan,file) {
  if (plan.type!==file.type || plan.name!==file.name || !(file.data instanceof ArrayBuffer) ||
      !Array.isArray(file.ids) || plan.parts.length!==file.ids.length ||
      !plan.parts.every((p,i)=>file.ids[i]===p.id)) throw new Error('archive');
  if (!file.data.byteLength || file.data.byteLength>(plan.archive?limits.archive:limits.stl))
    throw new Error('capacity');
}
