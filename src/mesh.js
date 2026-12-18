/** Inspect indexed triangles without welding positions or repairing the surface. */
export function inspectMesh({ positions: p, indices: t }) {
  if (!p.length || p.length % 3 || !t.length || t.length % 3 ||
      !p.every(Number.isFinite)) throw new Error('mesh');
  const vertices = p.length / 3, triangles = t.length / 3;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const unmatched = new Map(), paired = new Set();
  const neighbors = Array.from({ length: triangles }, () => []);
  const incident = Array.from({ length: vertices }, () => []);
  let volume6 = 0, area2 = 0;

  for (let i = 0; i < t.length; i += 3) {
    const face = i / 3;
    const ids = [t[i], t[i + 1], t[i + 2]];
    if (new Set(ids).size !== 3 ||
        ids.some(v => !Number.isInteger(v) || v < 0 || v >= vertices)) throw new Error('mesh');
    const [a, b, c] = ids.map(v => v * 3);
    const ux = p[b] - p[a], uy = p[b+1] - p[a+1], uz = p[b+2] - p[a+2];
    const vx = p[c] - p[a], vy = p[c+1] - p[a+1], vz = p[c+2] - p[a+2];
    const nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
    const length = Math.hypot(nx, ny, nz);
    if (!Number.isFinite(length) || length <= 0) throw new Error('mesh');
    area2 += length;
    volume6 += p[a]*nx + p[a+1]*ny + p[a+2]*nz;

    for (let k = 0; k < 3; k++) {
      const u = ids[k], v = ids[(k+1)%3];
      incident[u].push(face);
      const key = Math.min(u,v) * vertices + Math.max(u,v);
      if (paired.has(key)) throw new Error('mesh');
      const other = unmatched.get(key);
      if (!other) unmatched.set(key, { from: u, face });
      else {
        if (other.from === u) throw new Error('mesh');
        neighbors[face].push(other.face);
        neighbors[other.face].push(face);
        unmatched.delete(key);
        paired.add(key);
      }
    }
  }
  if (unmatched.size || !Number.isFinite(volume6) || volume6 <= 0) throw new Error('mesh');

  // Face adjacency catches separate shells even if they touch at a vertex.
  function visit(remaining) {
    const stack = [remaining.values().next().value];
    while (stack.length) {
      const f = stack.pop();
      if (remaining.delete(f)) stack.push(...neighbors[f]);
    }
  }
  const unseen = new Set(neighbors.keys());
  visit(unseen);
  if (unseen.size) throw new Error('disconnected');
  for (let v = 0; v < vertices; v++) {
    const star = new Set(incident[v]);
    if (!star.size) throw new Error('mesh');
    visit(star);
    if (star.size) throw new Error('mesh');
    for (let axis = 0; axis < 3; axis++) {
      min[axis] = Math.min(min[axis], p[3*v+axis]);
      max[axis] = Math.max(max[axis], p[3*v+axis]);
    }
  }
  return { min, max, vertices, triangles, edges: paired.size,
    euler: vertices - paired.size + triangles, volume: volume6/6, area: area2/2 };
}
