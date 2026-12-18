import test from 'node:test';
import assert from 'node:assert/strict';
import init from 'manifold-3d';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { Vector3 } from 'three';
import { generatePlate, inspectPlate } from '../src/plate.js';
import { inspectMesh } from '../src/mesh.js';
import { encodeSTL } from '../src/stl.js';

const wasm = await init();
wasm.setup();
const close = (actual, expected, tolerance) => assert.ok(
  Math.abs(actual-expected) <= tolerance, actual+' differs from '+expected,
);
for (const mode of ['through', 'flush']) {
  test(mode+' matches the analytic fixture and is closed, connected and oriented', () => {
    const { stats } = generatePlate(wasm, mode);
    assert.deepEqual(stats.min, [-20, -12, -2]);
    assert.deepEqual(stats.max, [20, 12, 2]);
    close(stats.volume, 3648, .001);
    close(stats.area, 2448, .001);
    close(stats.topArea, 912, .001);
    close(stats.bottomArea, 912, .001);
    assert.equal(stats.euler, 0);
    assert.equal(stats.edges*2, stats.triangles*3);
  });

  test(mode+' survives binary serialization and a separate STLLoader read', () => {
    const mesh = generatePlate(wasm, mode);
    const copy = structuredClone(mesh);
    const bytes = encodeSTL(mesh);
    assert.deepEqual(mesh, copy);
    assert.equal(bytes.byteLength, 84+50*mesh.stats.triangles);
    assert.equal(new DataView(bytes).getUint32(80,true), mesh.stats.triangles);
    const geometry = new STLLoader().parse(bytes);
    const { position, normal } = geometry.attributes;
    assert.equal(position.count, mesh.indices.length);
    let volume = 0, area = 0;
    const points = new Set();
    for (let i=0; i<position.count; i+=3) {
      const [a,b,c] = [i,i+1,i+2].map(k => new Vector3().fromBufferAttribute(position,k));
      const cross = b.clone().sub(a).cross(c.clone().sub(a));
      area += cross.length()/2;
      volume += a.dot(cross)/6;
      cross.normalize();
      for (let j=i; j<i+3; j++) {
        const point = new Vector3().fromBufferAttribute(position,j);
        const source = mesh.positions.subarray(3*mesh.indices[j],3*mesh.indices[j]+3);
        close(point.distanceTo(new Vector3(...source)), 0, 1e-5);
        close(cross.distanceTo(new Vector3().fromBufferAttribute(normal,j)), 0, 1e-6);
        points.add(point.toArray().join(','));
      }
    }
    for (const [x,y] of [[4,3],[20,12]]) {
      for (const a of [-x,x]) for (const b of [-y,y]) for (const c of [-2,2])
        assert.ok(points.has([a,b,c].join(',')));
    }
    close(volume, 3648, .001);
    close(area, 2448, .001);
    geometry.dispose();
  });
}

test('STL round trips have empty difference in both directions despite triangulation', () => {
  const owned = [];
  function reload(mode) {
    const bytes = encodeSTL(generatePlate(wasm, mode));
    const geometry = new STLLoader().parse(bytes);
    try {
      const points = geometry.attributes.position;
      const vertex = new Map(), xyz = [], triangles = [];
      for (let i=0; i<points.count; i++) {
        const p = [points.getX(i), points.getY(i), points.getZ(i)];
        const key = p.join(',');
        if (!vertex.has(key)) {
          vertex.set(key, vertex.size);
          xyz.push(...p);
        }
        triangles.push(vertex.get(key));
      }
      const solid = new wasm.Manifold(new wasm.Mesh({
        numProp: 3, vertProperties: new Float32Array(xyz), triVerts: new Uint32Array(triangles),
      }));
      owned.push(solid);
      assert.equal(solid.status(), 'NoError');
      close(solid.volume(), 3648, .001);
      return solid;
    } finally { geometry.dispose(); }
  }
  try {
    const a = reload('through'), b = reload('flush');
    for (const [first, second] of [[a,b], [b,a]]) {
      const difference = first.subtract(second);
      owned.push(difference);
      assert.equal(difference.status(), 'NoError');
      assert.equal(difference.isEmpty(), true);
    }
  } finally { owned.reverse().forEach(s => s.delete()); }
});

test('split is rejected as disconnected and subsequent valid generation works', () => {
  assert.throws(() => generatePlate(wasm,'split'), /disconnected/);
  assert.throws(() => generatePlate(wasm,'other'), /mode/);
  assert.equal(generatePlate(wasm,'through').stats.volume, 3648);
});

test('native handles are released exactly once on valid and invalid geometry', () => {
  let live = 0, allocated = 0;
  function track(solid) {
    live++;
    allocated++;
    return {
      subtract(other) { return track(solid.subtract(other.native)); },
      native: solid,
      status: () => solid.status(), isEmpty: () => solid.isEmpty(),
      getMesh: () => solid.getMesh(), volume: () => solid.volume(),
      surfaceArea: () => solid.surfaceArea(), genus: () => solid.genus(),
      delete() { solid.delete(); live--; },
    };
  }
  const watched = { Manifold: { cube: (...args) => track(wasm.Manifold.cube(...args)) } };
  for (let i=0; i<10; i++) {
    generatePlate(watched, i%2 ? 'through' : 'flush');
    assert.equal(live,0);
    assert.throws(() => generatePlate(watched,'split'), /disconnected/);
    assert.equal(live,0);
  }
  assert.equal(allocated,60);
});

test('a shifted hole is rejected even with unchanged area and volume', () => {
  const mesh = generatePlate(wasm,'through');
  for (let i=0; i<mesh.positions.length; i+=3) {
    if (Math.abs(mesh.positions[i]) === 4) mesh.positions[i] += 1;
  }
  assert.equal(inspectMesh(mesh).volume,3648);
  assert.throws(() => inspectPlate(mesh), /dimensions/);
});

for (const [name, damage] of Object.entries({
  empty: m => { m.positions = []; },
  invalid: m => { m.positions[0] = NaN; },
  range: m => { m.indices[0] = 9999; },
  degenerate: m => { m.indices[1] = m.indices[0]; },
  open: m => { m.indices = m.indices.slice(3); },
  inverted: m => { m.indices.reverse(); },
  duplicate: m => { m.indices = [...m.indices,...m.indices.slice(0,3)]; },
  inconsistent: m => { [m.indices[1], m.indices[0]] = [m.indices[0], m.indices[1]]; },
})) {
  test('mesh rejects '+name, () => {
    const mesh = generatePlate(wasm,'flush');
    damage(mesh);
    assert.throws(() => inspectMesh(mesh), /mesh/);
  });
}
