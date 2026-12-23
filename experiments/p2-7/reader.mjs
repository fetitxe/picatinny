import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(new URL('../step/reader/package.json',import.meta.url));
const {BrepKernel}=require('brepkit-wasm');
const dir='artifacts/p2-7/coupons/';
const close=(a,b)=>assert(a.length===b.length && a.every((v,i)=>Math.abs(v-b[i])<=.0001));
const rows=[];
for(const ref of JSON.parse(readFileSync(dir+'native.json'))){
  const k=new BrepKernel();
  try{
    const bytes=readFileSync(dir+ref.name+'.step');
    assert.equal(createHash('sha256').update(bytes).digest('hex'),ref.sha256);
    const ids=k.importStep(new Uint8Array(bytes));
    assert.equal(ids.length,1);
    const [id]=ids;
    assert.equal(k.validateSolid(id),0);
    close([...k.boundingBox(id)],ref.box);
    const error=Math.abs(k.volume(id,.0005)/ref.volume-1);
    assert(error<.001);
    const spheres=[],cylinders=[],planes=[];
    for(const f of k.getSolidFaces(id)){
      const type=k.getSurfaceType(f),p=JSON.parse(k.getAnalyticSurfaceParams(f));
      if(type==='sphere'){close(p.center,[0,0,0]);spheres.push(p.radius)}
      else if(type==='cylinder'){
        close(p.origin.slice(0,2),[0,0]);close(p.axis.map(Math.abs),[0,0,1]);cylinders.push(p.radius);
      }else{
        assert.equal(type,'plane');close(p.normal.map(Math.abs),[0,0,1]);planes.push(Math.abs(p.d));
      }
    }
    // A re-imported full sphere can be split into hemispheres at the seam.
    close([...new Set(spheres)].sort((a,b)=>a-b),ref.radii);
    close(cylinders,ref.bore?[ref.bore]:[]);
    close(planes,ref.name==='ball'?[]:[ref.box[5]]);
    rows.push({name:ref.name,error,spheres,cylinders,planes});
  }finally{k.free()}
}
assert.equal(rows.length,4);
console.table(rows);
writeFileSync(dir+'brepkit.json',JSON.stringify({rows,peakKiB:process.resourceUsage().maxRSS},null,2));
