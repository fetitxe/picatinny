// Comparison only. Two low axes are tested against the documented digital Rail.
import assert from 'node:assert/strict';
import init from 'manifold-3d';
import { mkdir,writeFile } from 'node:fs/promises';
import { newDesign } from '../../src/project.js';
import { generateDesign } from '../../src/assembly-geometry.js';
import { resolveDesign } from '../../src/assembly.js';
import { variant } from '../../scripts/metric-cases.mjs';
import { selectControl } from '../../src/controls.js';
import { section,toMM } from '../../src/reference.js';

const wasm=await init();
wasm.setup();
const {Manifold:M,Mesh}=wasm;
const rail={...newDesign().rail,value:'9'};
const [p]=generateDesign(wasm,{rail}).parts;
const bar=new M(new Mesh({numProp:3,vertProperties:p.positions,triVerts:p.indices}));
const rows=[];
const pitch=toMM(section.pitch);
try {
  for(const size of ['M3','M4']) for(const i of [2,3]) for(const exact of [false,true]) {
    const original=selectControl(variant(i),size==='M3'?'m3':'standard');
    const clamp=exact?{...original,clampLength:'34.0152',zones:{...original.zones,span:'12'}}:original;
    const r=resolveDesign({rail,clamp});
    assert.deepEqual(r.errors,[]);
    const {zones,closure}=r.clamp;
    const a=r.mount.slot,b=r.mount.x+zones.pads[1].x;
    const error=b-a-(exact?2:1)*pitch;
    const overlap=(x,z)=>{
      const radius=closure.bore/2;
      const tool=M.cylinder(100,radius,radius,128);
      const turn=tool.rotate([-90,0,0]);
      const shifted=turn.translate([x,-50,z]);
      const hit=M.intersection(bar,shifted);
      try {
        assert.equal(hit.status(),'NoError');
        return Math.abs(hit.volume());
      } finally {for(const body of [hit,shifted,turn,tool]) body.delete();}
    };
    const primary=overlap(a,.75),secondary=overlap(b,.75),high=overlap(b,6.5);
    assert(primary<1e-6 && high<1e-6);
    assert(Math.abs(error-(exact?0:1.9924))<1e-8);
    assert(exact?secondary<1e-6:secondary>1);
    rows.push({size,tripart:i===3,exact,primary,secondary,high,error});
  }
} finally {bar.delete();}
await mkdir('artifacts/p2-5b',{recursive:true});
await writeFile('artifacts/p2-5b/locator.json',JSON.stringify(rows,null,2));
console.table(rows);
