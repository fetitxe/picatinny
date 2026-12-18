import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { cpus } from 'node:os';
import { strict as assert } from 'node:assert';
import init from 'manifold-3d';
import { generatePlate } from '../src/plate.js';
import { encodeSTL } from '../src/stl.js';

const out = new URL('../artifacts/stage1/', import.meta.url);
await mkdir(out, { recursive: true });
function sample() {
  global.gc?.();
  const { rss, heapUsed, external } = process.memoryUsage();
  return { rss, heapUsed, external };
}
const before = sample();
const start = performance.now();
const wasm = await init();
wasm.setup();
const initMs = performance.now() - start;
const files = [];
for (const mode of ['through', 'flush']) {
  const { stats, ...mesh } = generatePlate(wasm, mode);
  const bytes = Buffer.from(encodeSTL(mesh));
  const file = 'picatinny_plate_'+mode+'_mm.stl';
  await writeFile(new URL(file, out), bytes);
  files.push({ mode, stats, file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
}

function exercise(n) {
  const timings = [];
  for (let i=0; i<n; i++) {
    if (i%5 === 4) {
      assert.throws(() => generatePlate(wasm, 'split'), /disconnected/);
      continue;
    }
    const now = performance.now();
    const model = generatePlate(wasm, i%2 ? 'flush' : 'through');
    encodeSTL(model);
    timings.push(performance.now()-now);
  }
  return timings;
}
exercise(100);
const warm = sample();
const timings = exercise(1000);
const after = sample();
timings.sort((a,b) => a-b);
const percentile = p => timings[Math.ceil(p*timings.length)-1];
const report = { node: process.version, os: process.platform, arch: process.arch, cpu: cpus()[0].model,
  initMs, files, warmup: 100, valid: timings.length, invalid: 1000-timings.length,
  medianMs: percentile(.5), p95Ms: percentile(.95), memoryBytes: { gc: !!global.gc, before, warm, after } };
await writeFile(new URL('report.json', out), JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report, null, 2));
