/** Binary STL in model coordinates. Input must already have passed mesh validation. */
export function encodeSTL({ positions, indices, part }) {
  const count = indices.length/3;
  if (!Number.isInteger(count) || count === 0 || count > 0xffffffff) throw new Error('mesh');
  const bytes = new ArrayBuffer(84 + count * 50);
  const label = {rail:'civil rail',clamp_a:'civil clamp A',clamp_b:'civil clamp B'}[part] || 'test plate';
  new Uint8Array(bytes, 0, 80).set(new TextEncoder().encode('ALPHA TACTICAL / Picatinny / '+label+' / mm'));
  const view = new DataView(bytes);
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
  return bytes;
}
