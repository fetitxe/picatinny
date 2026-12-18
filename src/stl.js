import { standardParts, stlSize } from './inventory.js';

const plate = Object.freeze({id:'plate',header:'test plate'});

/** Binary STL in model coordinates. Input must already have passed mesh validation. */
export function encodeSTL(mesh,entry=mesh.part==='plate'?plate:standardParts.find(p=>p.id===mesh.part)) {
  if (!entry || entry.id!==mesh.part) throw new Error('archive');
  const bytes = new Uint8Array(stlSize(mesh.indices.length/3));
  writeSTL(mesh,entry,bytes);
  return bytes.buffer;
}

export function writeSTL({positions,indices,part},entry,target) {
  const count = indices.length/3;
  if (entry.id!==part || stlSize(count)!==target.byteLength) throw new Error('archive');
  target.set(new TextEncoder().encode('ALPHA TACTICAL / Picatinny / '+entry.header+' / mm'));
  const view = new DataView(target.buffer,target.byteOffset,target.byteLength);
  view.setUint32(80, count, true);
  let at = 84;
  function write(x) {
    if (!Number.isFinite(Math.fround(x))) throw new Error('mesh');
    view.setFloat32(at, x, true);
    at += 4;
  }
  for (let i = 0; i < indices.length; i += 3) {
    const [a,b,c] = [indices[i],indices[i+1],indices[i+2]].map(v => 3*v);
    const p = positions;
    const u = [0,1,2].map(k => p[b+k]-p[a+k]), v = [0,1,2].map(k => p[c+k]-p[a+k]);
    const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    const norm = Math.hypot(...n);
    n.forEach(x => write(x/norm));
    for (const j of [a,b,c]) { write(p[j]); write(p[j+1]); write(p[j+2]); }
    at += 2; // The zero-initialized attribute byte count.
  }
}
