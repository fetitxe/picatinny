// Independent Rust B-rep kernel, invoked in a separate process for verification only.
const assert = require('node:assert/strict');
const { readFileSync,writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { createHash } = require('node:crypto');
const { BrepKernel } = require('brepkit-wasm');

const out = resolve(__dirname,'../../../artifacts/p1-1');
const read = file=>readFileSync(resolve(out,file));
const {expected} = JSON.parse(read('native.json'));
const {profiles,limits} = JSON.parse(read('study.json'));
const version = require('./package-lock.json').packages['node_modules/brepkit-wasm'].version;
const inside = {
  plate:[[4,-2,-1],[9,-2,0]],
  rail:[[0,0,-1],[5,0,-4]],
  clamp_a:[[-19.5823,-23,1.8],[-19.5823,-23,5.4],[9.5747,-17.4523,7]],
  tube:[[0,3,6]],
};
const outside = {
  plate:[[4,-2,1]],
  rail:expected.rail.cylinders.map(([,x,y])=>[x,y,-11]).concat([[5,0,-1]]),
  clamp_a:[[-19.5823,-23,3.6],[-5.0038,-17,3.6],[9.5747,-17.4523,10],[-19.5823,-17,3.6]],
  tube:[[0,3,-4],[0,3,9]],
};
const sections = {
  plate:[[0,0,1,0,0,1],2],rail:[[0,0,-11,0,0,1],5],
  clamp_a:[[0,0,10,0,0,1],3],tube:[[2,0,0,1,0,0],2],
};
function close(actual,ref) {
  assert.equal(actual.length,ref.length);
  for (const [i,v] of actual.entries()) assert(Math.abs(v-ref[i])<=limits.mm);
}
function inspect(file,name,sha) {
  const data = read(file);
  assert.equal(createHash('sha256').update(data).digest('hex'),sha);
  assert.match(data.toString('ascii').replace(/\s/g,''),/LENGTH_UNIT\(\)NAMED_UNIT\(\*\)SI_UNIT\(\.MILLI\.,\.METRE\.\)/);
  const k = new BrepKernel();
  try {
    const ids = k.importStep(new Uint8Array(data));
    assert.equal(ids.length,1);
    const [solid] = ids;
    assert.equal(k.validateSolid(solid),0);
    const ref = expected[name];
    const box = [...k.boundingBox(solid)];
    close(box,ref.box);
    const volume = k.volume(solid,limits.meshDeflection);
    assert(Math.abs(volume-ref.volume)<ref.volume*limits.meshRelative);
    const faces = k.getSolidFaces(solid);
    assert.equal(faces.length,ref.faces);
    const cylinders = [];
    for (const face of faces) {
      const type = k.getSurfaceType(face);
      if (type==='plane') continue;
      assert.equal(type,'cylinder');
      const {origin,axis,radius} = JSON.parse(k.getAnalyticSurfaceParams(face));
      const i = axis.findIndex(a=>Math.abs(a)>0.999999);
      close(axis.map(Math.abs),axis.map((_,j)=>Number(j===i)));
      cylinders.push([i,...origin.filter((_,j)=>i!==j),radius]);
    }
    assert.equal(cylinders.length,ref.cylinders.length);
    const targets = ref.cylinders.slice().sort();
    cylinders.sort().forEach((row,i)=>close(row,targets[i]));
    for (const p of inside[name]) assert.equal(k.classifyPoint(solid,...p,1e-6),'inside');
    for (const p of outside[name]) assert.equal(k.classifyPoint(solid,...p,1e-6),'outside');
    const [plane,loops] = sections[name];
    const cut = k.section(solid,...plane);
    assert.equal(cut.length,1);
    assert.equal(k.getFaceWires(cut[0]).length,loops);
    return {name,file,volume,box,faces:faces.length,cylinders,loops};
  } finally { k.free(); }
}
const results = [];
for (const [profile,{rows}] of Object.entries(profiles)) {
  for (const name of Object.keys(expected)) {
    for (const [i,suffix] of [[0,''],[-1,'-warm']]) {
      const file = profile+'/'+name+suffix+'.step';
      results.push(inspect(file,name,rows[name].at(i).sha256));
    }
  }
}
writeFileSync(resolve(out,'brepkit.json'),JSON.stringify({version,results},null,2)+'\n');
console.log({version,files:results.length,maxVolumeError:Math.max(...results.map(
  r=>Math.abs(r.volume-expected[r.name].volume)))});
