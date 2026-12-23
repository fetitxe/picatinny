// Independent surface coupons. These are never inputs to the application.
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import init from 'manifold-3d';
import {encodeSTL} from '../../src/stl.js';

const dir='artifacts/p2-7/coupons';
await mkdir(dir,{recursive:true});
const w=await init();w.setup();
const oc=await createRequire(import.meta.url)('replicad-opencascadejs')({print(){},printErr(){}});
const M=w.Manifold,n=192;
const forms={
  ball:o=>o.sphere(10),
  cup:o=>o.cut(o.cut(o.sphere(13.3),o.sphere(10.3)),o.above()),
  window:o=>o.cut(forms.cup(o),o.cylinder(8.5)),
  stem:o=>o.fuse(forms.ball(o),o.cylinder(3)),
};
const results=[];
function step(make) {
  const owned=[],keep=obj=>{owned.push(obj);return obj};
  const shape=op=>keep(keep(op).Shape());
  const axes=()=>keep(new oc.gp_Ax2(keep(new oc.gp_Pnt(0,0,0)),keep(new oc.gp_Dir(0,0,1))));
  const ops={
    sphere:r=>shape(new oc.BRepPrimAPI_MakeSphere(r)),
    cylinder:r=>shape(new oc.BRepPrimAPI_MakeCylinder(axes(),r,18)),
    above:()=>shape(new oc.BRepPrimAPI_MakeBox(keep(new oc.gp_Pnt(-16,-16,8)),32,32,12)),
    cut:(a,b)=>shape(new oc.BRepAlgoAPI_Cut(a,b,keep(new oc.Message_ProgressRange()))),
    fuse:(a,b)=>shape(new oc.BRepAlgoAPI_Fuse(a,b,keep(new oc.Message_ProgressRange()))),
  };
  try {
    const body=make(ops);
    assert(keep(new oc.BRepCheck_Analyzer(body,true,false,true)).IsValid());
    const writer=keep(new oc.STEPControl_Writer()),ok=oc.IFSelect_ReturnStatus.IFSelect_RetDone;
    assert.equal(writer.Transfer(body,oc.STEPControl_StepModelType.STEPControl_ManifoldSolidBrep,
      true,keep(new oc.Message_ProgressRange())),ok);
    assert.equal(writer.Write('/test.step'),ok);
    const bytes=oc.FS.readFile('/test.step');
    const text=new TextDecoder().decode(bytes);
    assert(text.includes('SPHERICAL_SURFACE')&&!text.includes('FACETED_BREP'));
    return bytes;
  } finally {
    if(oc.FS.readdir('/').includes('test.step'))oc.FS.unlink('/test.step');
    for(const obj of owned.reverse())obj.delete();
  }
}
function mesh(make,part) {
  const owned=[],keep=obj=>{owned.push(obj);return obj};
  try {
    const m=make({
      sphere:r=>keep(M.sphere(r,n)),cylinder:r=>keep(M.cylinder(18,r,r,n)),
      above:()=>keep(keep(M.cube([32,32,12])).translate([-16,-16,8])),
      cut:(a,b)=>keep(a.subtract(b)),fuse:(a,b)=>keep(a.add(b))
    });
    assert.equal(m.status(),'NoError');
    const {vertProperties:positions,triVerts:indices}=m.getMesh();
    return new Uint8Array(encodeSTL({positions,indices,part},{id:part,header:part}));
  } finally {for(const obj of owned.reverse())obj.delete()}
}
for(let round=0;round<3;round++)for(const [part,make] of Object.entries(forms)){
  const start=performance.now(),stl=mesh(make,part),middle=performance.now(),cad=step(make);
  const row={round,part,meshMs:middle-start,stepMs:performance.now()-middle,
    stl:stl.length,step:cad.length,heap:oc.wasmMemory.buffer.byteLength,rss:process.memoryUsage().rss};
  assert(row.meshMs<15000 && row.stepMs<60000 && row.heap<=128*1024**2 && Math.max(row.stl,row.step)<=16*1024**2);
  results.push(row);
  if(!round)for(const [ext,data] of [['stl',stl],['step',cad]])await writeFile(dir+'/'+part+'.'+ext,data);
}
console.table(results);
await writeFile(dir+'/metrics.json',JSON.stringify({results,peakKiB:process.resourceUsage().maxRSS},null,2));
