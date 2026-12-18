import { inspectMesh } from './mesh.js';

// Synthetic fixture only. No manufacturing or product tolerances.
export const cases = Object.freeze(['through', 'flush', 'split']);
const cuts = { through: [8, 6, 6], flush: [8, 6, 4], split: [8, 26, 6] };
const lengthError = 1e-5, measureError = 1e-3;
function expectNear(actual, target, epsilon) {
  if (!Number.isFinite(actual) || Math.abs(actual - target) > epsilon) throw new Error('dimensions');
}

export function inspectPlate(mesh) {
  const stats = inspectMesh(mesh);
  const { positions: p, indices: t } = mesh;
  if (stats.euler !== 0) throw new Error('mesh');
  expectNear(stats.area, 2448, measureError);
  expectNear(stats.volume, 3648, measureError);

  // Inspect the actual planes, including both faces and the four walls of the hole.
  const planes = [[-20, -4, 4, 20], [-12, -3, 3, 12], [-2, 2]];
  const area = planes.map(group => group.map(() => 0));
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i], t[i+1], t[i+2]].map(v => 3*v);
    const normal = [0,1,2].find(k => p[a+k] === p[b+k] && p[a+k] === p[c+k]);
    if (normal === undefined) throw new Error('dimensions');
    const plane = planes[normal].findIndex(x => Math.abs(x-p[a+normal]) <= lengthError);
    if (plane < 0) throw new Error('dimensions');
    const u = (normal+1)%3, v = (normal+2)%3;
    const twice = (p[b+u]-p[a+u])*(p[c+v]-p[a+v]) - (p[b+v]-p[a+v])*(p[c+u]-p[a+u]);
    area[normal][plane] += Math.abs(twice)/2;
  }
  const targets = [[96,24,24,96], [160,32,32,160], [912,912]];
  for (const [axis, group] of planes.entries()) {
    expectNear(stats.min[axis], group[0], lengthError);
    expectNear(stats.max[axis], group.at(-1), lengthError);
    expectNear(stats.max[axis]-stats.min[axis], group.at(-1)-group[0], lengthError);
    area[axis].forEach((value,i) => expectNear(value, targets[axis][i], measureError));
  }
  return { ...stats, topArea: area[2][1], bottomArea: area[2][0] };
}

export function generatePlate(wasm, mode) {
  if (!cases.includes(mode)) throw new Error('mode');
  const owned = [];
  const own = solid => { owned.push(solid); return solid; };
  try {
    const block = own(wasm.Manifold.cube([40, 24, 4], true));
    const cutter = own(wasm.Manifold.cube(cuts[mode], true));
    const solid = own(block.subtract(cutter));
    if (solid.status() !== 'NoError' || solid.isEmpty()) throw new Error('mesh');
    const raw = solid.getMesh();
    const positions = new Float32Array(raw.numVert * 3);
    for (let i = 0; i < raw.numVert; i++) {
      positions.set(raw.vertProperties.subarray(i*raw.numProp, i*raw.numProp+3), i*3);
    }
    const mesh = { part:'plate', positions, indices: new Uint32Array(raw.triVerts) };
    const stats = inspectPlate(mesh);
    expectNear(solid.volume(), stats.volume, measureError);
    expectNear(solid.surfaceArea(), stats.area, measureError);
    if (solid.genus() !== 1) throw new Error('mesh');
    return { ...mesh, stats };
  } finally {
    for (let i = owned.length-1; i >= 0; i--) owned[i].delete();
  }
}
