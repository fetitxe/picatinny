// Fixture for P1-A only. Independent tetrahedra, no new product geometry.
import { createInventory, standardParts } from '../src/inventory.js';
import { inspectMesh } from '../src/mesh.js';
import { modelStats } from '../src/exports.js';

export function sampleInventory(count) {
  const [rail,a,b] = standardParts;
  const center = {id:'sample_center',owner:'clamp',role:'sample',side:0,label:'centerSample',
    header:'sample center',color:0xbbaadd};
  const extra = {id:'sample_extra',owner:'aux',role:'sample',side:1,label:'extraSample',
    header:'sample extra',color:0xaaddbb};
  const entries = [a,center,b];
  if (count>=4) entries.unshift(rail);
  if (count===5) entries.push(extra);
  const plan = createInventory(entries.map((entry,i)=>({...entry,origin:[3*i,0,0]})));
  const parts = plan.parts.map(({id,origin:[x]})=>{
    const mesh = {part:id,positions:new Float32Array([x,0,0, x+2,0,0, x,2,0, x,0,2]),
      indices:new Uint32Array([0,2,1, 0,1,3, 0,3,2, 1,2,3])};
    return {...mesh,stats:inspectMesh(mesh)};
  });
  return {plan,model:{parts,stats:modelStats(parts)}};
}
