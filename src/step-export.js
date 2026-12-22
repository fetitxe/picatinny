import { resolveDesign } from './assembly.js';
import { archiveBudget } from './inventory.js';
import { writeZIP } from './zip.js';
import { buildSTEP } from './step-kernel.js';
import { stepPlan } from './step-file.js';

export function exportSTEP(oc,{design,scope,format},progress=()=>{}) {
  const resolved = resolveDesign(design);
  if (resolved.errors.length) throw new Error('dimensions');
  const {parts,archive,name,type} = stepPlan(resolved.inventory,scope,format);
  const charge = archiveBudget();
  const files = parts.map((entry,i)=>{
    progress(i,parts.length);
    const bytes = buildSTEP(oc,resolved,entry);
    if (archive) charge(entry.filename,bytes.length);
    return {name:entry.filename,size:bytes.length,write:target=>target.set(bytes),bytes};
  });
  const data = archive?writeZIP(files,parts):files[0].bytes.buffer;
  return {data,name,type,ids:parts.map(p=>p.id)};
}
