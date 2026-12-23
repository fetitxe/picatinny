// Independent YZ controls. The linear ramp ends 1.2 mm further out at the roof.
import assert from 'node:assert/strict';
import init from 'manifold-3d';
import {writeFile,mkdir} from 'node:fs/promises';
const w=await init();w.setup();
const {Manifold:M}=w;
const rows=[];
for(const [type,gap] of [['two',.6],['three',.3]]) {
  for(const [name,path] of [
    ['flat',[[0,5],[0,12.6]]],
    ['ramp',[[0,5],[0,9],[1.2,10.2],[1.2,12.6]]],
    ['V',[[0,5],[0,9],[1.2,10.2],[0,11.4],[0,12.6]]]
  ]) {
    const a=M.extrude([[[-4,5],...path,[-4,12.6]]],44);
    const b=M.extrude([[[4,5],[4,12.6],...path.map(([y,z])=>[y+gap,z]).reverse()]],44);
    const normal=gap/(name==='flat'?1:Math.SQRT2);
    function overlap(y,z) {
      const t=b.translate([y,z,0]),h=M.intersection(a,t);
      assert.equal(h.status(),'NoError');
      const volume=Math.abs(h.volume()); h.delete();t.delete();return volume;
    }
    for (const t of [-gap,0,.1,.3,1,1.2,3,8]) assert(overlap(t,0)<1e-6);
    assert(overlap(-gap-.01,0)>.1);
    const lift=[-1,1].map(s=>overlap(0,s*(gap+.1))>.01);
    assert.equal(lift.filter(Boolean).length,{flat:0,ramp:1,V:2}[name]);
    assert(Math.abs(a.volume()+b.volume()-44*7.6*(8-gap))<1e-4);
    rows.push({type,name,gap,normal,roofShift:path.at(-1)[0],lift});
    a.delete();b.delete();
  }
}
await mkdir('artifacts/p2-6',{recursive:true});
await writeFile('artifacts/p2-6/joints.json',JSON.stringify(rows,null,2));
console.table(rows);
