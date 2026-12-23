import { requestedStops } from './auxiliary.js';
import { ticks, toMM } from './reference.js';

// The resolver supplies physical parts. Hardware envelopes and view state never
// participate. Positions in the mesh already include the nominal origin (mm).
export const limits = Object.freeze({
  parts:16, stl:16*1024*1024, archive:32*1024*1024, mesh:16*1024*1024,
});

const railBody = {id:'rail',owner:'rail',role:'body',side:0,label:'rail',header:'civil rail',color:0xc3cab7};
const clampBodies = [
  {id:'clamp_a',owner:'clamp',role:'half',side:-1,label:'clamp_a',header:'civil clamp A',color:0xd9aa79},
  {id:'clamp_b',owner:'clamp',role:'half',side:1,label:'clamp_b',header:'civil clamp B',color:0x9abcca},
];
const tripartBodies = [
  {id:'clamp_left',owner:'clamp',role:'jaw',side:-1,label:'clamp_left',header:'civil clamp left',color:0xd9aa79},
  {id:'clamp_center',owner:'clamp',role:'center',side:0,label:'clamp_center',header:'civil clamp center',color:0xa8bc82},
  {id:'clamp_right',owner:'clamp',role:'jaw',side:1,label:'clamp_right',header:'civil clamp right',color:0x9abcca},
];
export const bodiesFor = clamp=>clamp.tripart?.active ? tripartBodies : clampBodies;

export function createInventory(entries) {
  if (!Array.isArray(entries) || !entries.length || entries.length>limits.parts) throw new Error('archive');
  const ids = new Set();
  const parts = Array.from(entries,entry=>{
    const {id,owner,role,side,label,header,color,origin=[0,0,0]} = entry || {};
    if (typeof id!=='string' || !/^[a-z][a-z0-9_]{0,39}$/.test(id) || ids.has(id) ||
        ['assembly','clamp','aux','plate'].includes(id) || (id==='rail' && owner!=='rail') ||
        !['rail','clamp','aux'].includes(owner) || ![-1,0,1].includes(side) ||
        typeof role!=='string' || !role || typeof label!=='string' || !label ||
        typeof header!=='string' || !/^[ -~]{1,44}$/.test(header) ||
        !Number.isInteger(color) || color<0 || color>0xffffff ||
        !Array.isArray(origin) || origin.length!==3 || !Array.from(origin).every(Number.isFinite))
      throw new Error('archive');
    ids.add(id);
    return Object.freeze({id,owner,role,side,label,header,color,origin:Object.freeze([...origin]),
      filename:'picatinny_'+id+'_mm.stl'});
  });
  const owners = [...new Set(parts.map(p=>p.owner))];
  return Object.freeze({parts:Object.freeze(parts),scope:owners.length===1?owners[0]:'assembly'});
}

export function projectInventory(design,mountX=0) {
  if (Object.keys(design).some(k=>!['rail','clamp','auxiliaries'].includes(k))) throw new Error('archive');
  const {rail,clamp} = design;
  const entries = [];
  if (rail) entries.push(railBody);
  if (rail?.tube?.band) entries.push({id:'tube_bridge',owner:'rail',role:'bridge',side:0,
    label:'tubeBridge',header:'civil tube saddle',color:0x79a9a0,origin:[toMM(ticks(rail.tube.x)??0),0,0]});
  if (clamp) for (const body of bodiesFor(clamp)) entries.push({...body,origin:[mountX,0,0]});
  if (clamp?.hook?.enabled && clamp.hook.lid)
    entries.push({id:'hook_lid',owner:'clamp',role:'lid',side:-1,label:'hookLid',
      header:'civil cable guide lid',color:0x79a9a0,origin:[mountX,0,0]});
  for (const {id,side,x} of requestedStops(design)) {
    entries.push({id,owner:'aux',role:'stop',side:side==='left'?-1:1,label:id,
      header:'civil stop '+side,color:side==='left'?0xe08e55:0xd77969,origin:[x,0,0]});
  }
  return createInventory(entries);
}

export const standardParts = projectInventory({rail:true,clamp:true}).parts;

export function assertInventory(plan,parts) {
  if (!Array.isArray(parts) || parts.length!==plan.parts.length ||
      plan.parts.some(({id},i)=>parts[i]?.part!==id)) throw new Error('archive');
}

export function selectParts(plan,scope) {
  if (scope==='assembly' && plan.scope==='assembly') return plan.parts;
  const chosen = plan.parts.filter(p=>p.id===scope || p.owner===scope || 'part:'+p.id===scope);
  if (!chosen.length) throw new Error('archive');
  return chosen;
}

export function stlSize(triangles) {
  if (!Number.isSafeInteger(triangles) || triangles<=0) throw new Error('mesh');
  const size = 84+50*triangles;
  if (size>limits.stl) throw new Error('capacity');
  return size;
}

// Charge the indexed buffers before extracting data from WASM. The STL and
// complete STORE directory are bounded separately, before any file allocation.
export function meshBudget() {
  let total = 0;
  return (vertices,triangles)=>{
    stlSize(triangles);
    if (!Number.isSafeInteger(vertices) || vertices<=0) throw new Error('mesh');
    total += 12*(vertices+triangles);
    if (total>limits.mesh) throw new Error('capacity');
  };
}

// STORE uses deterministic ASCII names. Include the central directory and end record.
export function archiveBudget() {
  let total = 22;
  return (name,size)=>{
    total += 76+2*name.length+size;
    if (size>limits.stl || total>limits.archive) throw new Error('capacity');
    return total;
  };
}

export function checkModel(plan,model) {
  assertInventory(plan,model?.parts);
  const charge = meshBudget(), addFile = archiveBudget();
  for (const [i,{positions,indices}] of model.parts.entries()) {
    if (!(positions instanceof Float32Array) || !(indices instanceof Uint32Array)) throw new Error('mesh');
    charge(positions.length/3,indices.length/3);
    if (plan.parts.length>1) addFile(plan.parts[i].filename,stlSize(indices.length/3));
  }
}
