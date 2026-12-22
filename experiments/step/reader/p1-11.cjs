// Offline comparison only. No brepkit dependency in the application.
const assert = require('node:assert/strict');
const { readFileSync,writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { createHash } = require('node:crypto');
const { BrepKernel } = require('brepkit-wasm');

const root = resolve(__dirname,'../../../artifacts/p1-11');
const read = (...files)=>readFileSync(resolve(root,...files));
const version = require('./package-lock.json').packages['node_modules/brepkit-wasm'].version;
function close(a,b) {
  return a.length===b.length && a.every((v,i)=>Math.abs(v-b[i])<=.0001);
}
function match(actual,expected) {
  assert.equal(actual.length,expected.length);
  for (const row of actual) {
    const index = expected.findIndex(ref=>close(row,ref));
    assert(index>=0,JSON.stringify(row));
    expected.splice(index,1);
  }
}
// Only the known STORE, no flags, no extras format produced by this app.
function member(zip,name) {
  for (let at=0;zip.readUInt32LE(at)===0x04034b50;) {
    assert.equal(zip.readUInt16LE(at+8),0);
    const start = at+30+zip.readUInt16LE(at+26);
    const end = start+zip.readUInt32LE(at+18);
    if (zip.toString('ascii',at+30,start)===name) return zip.subarray(start,end);
    at = end;
  }
  throw new Error(name);
}
function inspect(folder,ref) {
  const {file,archive} = ref;
  const bytes = archive?member(read(folder,archive),file):read(folder,file);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),ref.sha256);
  const k = new BrepKernel();
  try {
    const ids = k.importStep(new Uint8Array(bytes));
    assert.equal(ids.length,1);
    const [solid] = ids;
    assert.equal(k.validateSolid(solid),0);
    assert(close([...k.boundingBox(solid)],ref.box));
    const volume = k.volume(solid,.0005);
    const error = Math.abs(volume/ref.volume-1);
    assert(error<.001);
    const faces = k.getSolidFaces(solid);
    assert.equal(faces.length,ref.faces);
    const cylinders = [],cones = [];
    for (const face of faces) {
      const type = k.getSurfaceType(face);
      if (type==='plane') continue;
      const p = JSON.parse(k.getAnalyticSurfaceParams(face));
      if (type==='cone') {
        assert(close([Math.abs(p.halfAngle),Math.abs(p.axis[2])],[Math.PI/4,1]));
        cones.push(p.apex);
        continue;
      }
      assert.equal(type,'cylinder');
      const i = p.axis.findIndex(v=>Math.abs(v)>.999999);
      assert(close(p.axis.map(Math.abs),p.axis.map((_,j)=>Number(j===i))));
      cylinders.push([i,...p.origin.filter((_,j)=>i!==j),p.radius]);
    }
    match(cylinders,[...ref.cylinders]);
    match(cones,[...ref.cones]);
    return {file,archive,volume,error};
  } catch (e) {
    console.error(folder,archive,file);
    throw e;
  } finally { k.free(); }
}
for (const folder of ['matrix',...process.argv.slice(2)]) {
  const {results,files} = JSON.parse(read(folder,'native.json'));
  const rows = (results??files).map(r=>inspect(folder,r));
  writeFileSync(resolve(root,folder,'brepkit.json'),JSON.stringify({version,rows},null,2)+'\n');
  console.log(version,folder,rows.length,Math.max(...rows.map(r=>r.error)));
}
