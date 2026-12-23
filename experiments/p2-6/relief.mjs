// P2-G exploratory coupons only. Never the source of a product export.
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import init from 'manifold-3d';
import {generateDesign} from '../../src/assembly-geometry.js';
import {variant} from '../../scripts/metric-cases.mjs';
import {encodeSTL} from '../../src/stl.js';
const w=await init(); w.setup();
const {Manifold:M,Mesh}=w;
const dir='artifacts/p2-6/relief';
await mkdir(dir,{recursive:true});
const rows=[];
for(let i=0;i<4;i++) {
  const {bolt,...draft}=variant(i);
  const design={clamp:{...draft,clampLength:'44'}};
  const {parts}=generateDesign(w,design);
  let before=0,after=0;
  const lowerMargins=[];
  for(const [j,p] of parts.entries()) {
    const m=new M(new Mesh({numProp:3,vertProperties:p.positions,triVerts:p.indices}));
    const side=j===0?-1:j===parts.length-1?1:0;
    const tools=side?[-18,7].map(x=>M.cube([11,4,5]).translate([x,side<0?-19:15,5])):[];
    const b=side?M.difference([m,...tools]):m;
    assert.equal(b.status(),'NoError');
    assert.equal(b.genus(),m.genus());
    assert.equal(b.decompose().length,1);
    assert(Math.abs(m.volume()-b.volume()-330*Math.abs(side))<.001);
    before+=m.volume();after+=b.volume();
    for(const [kind,body] of [['plain',m],['cut',b]]) {
      const mesh=body.getMesh();
      const name=[i,kind,p.part].join('_');
      await writeFile(dir+'/'+name+'.stl',Buffer.from(encodeSTL({part:p.part,positions:mesh.vertProperties,indices:mesh.triVerts},{id:p.part,header:name})));
    }
    // The test stock is continuous above Z = 3.8 on each side.
    // Probe the roof, perimeter, floor behind each window and the service envelope.
    if(side) {
      const filled=(x,y,z,dx,dy,dz)=>{
        const solid=M.cube([dx,dy,dz]).translate([x,y,z]);
        const overlap=M.intersection(b,solid);
        return Math.abs(overlap.volume()-dx*dy*dz)<1e-6;
      };
      const probe=(...args)=>assert(filled(...args));
      for(const x of [-18,7]) {
        probe(x,side<0?-15:14,5,11,1,5);
        probe(x,side<0?-18:15,10,11,3,1);
        const below=depth=>filled(x,side<0?-18:15,5-depth,11,3,depth);
        if(i>=2 && x===-18) {
          // Rejection control. Find where the solid strip first reaches the seat.
          assert(!below(1));
          let lo=0,hi=1;
          for(let k=0;k<16;k++) {
            const mid=(lo+hi)/2;
            if(below(mid)) lo=mid; else hi=mid;
          }
          lowerMargins.push(+lo.toFixed(3));
          console.log(i,p.part,'lower wall',lo);
          assert(Math.abs(lo-(side<0?.55:.65))<.001);
        } else assert(below(1));
        for(const at of [x-1,x+11]) probe(at,side<0?-18:15,5,1,3,5);
      }
      const shaftX=i<2?0:-16;
      const access=M.cylinder(50,7.2/Math.sqrt(3),7.2/Math.sqrt(3),96).rotate([-90,0,0]).translate([shaftX,-25,.75]);
      assert(Math.abs(M.intersection(tools[1],access).volume())<.0001);
      assert(Math.abs(M.intersection(tools[0],access).volume())<.0001);
      // A vertical object hole in a window is a positive control.
      const bad=M.cylinder(16,1.7,1.7,96).translate([12,16*side,0]);
      assert(M.intersection(tools[1],bad).volume()>1);
    }
    // A second shaft of radius 2 mm does cross one of the proposed windows.
    if(side && i>=2) {
      const gauge=M.cylinder(50,2,2,96).rotate([-90,0,0]).translate([16,-25,6.5]);
      assert(M.intersection(gauge,tools[1]).volume()>1);
    }
  }
  rows.push({i,before,after,lowerMargins,passesWall:!lowerMargins.length,percent:100*(before-after)/before});
}
console.table(rows);
await writeFile(dir+'/volume.json',JSON.stringify(rows));
