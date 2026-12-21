// Independent study of the proposed shoulders, before object pockets.
import assert from 'node:assert/strict';
import { crossSections, closure as c, defaultClamp, resolveDesign } from '../../src/assembly.js';
import init from 'manifold-3d';
const wasm = await init();
wasm.setup();
const {Manifold:M} = wasm;
for (const [clampLength,clampWidth,clampHeight] of [['24','36','18'],['10','34.6','11'],['250','80','80']]) {
  const {clamp} = resolveDesign({clamp:{...defaultClamp(),clampLength,clampWidth,clampHeight}});
  const z = clamp.top, l = clamp.length;
  const owned = [];
  const keep = obj=>{ owned.push(obj); return obj; };
  const make = pts=>keep(keep(M.extrude([pts],l)).transform([0,1,0,0, 0,0,1,0, 1,0,0,0, -l/2,0,0,1]));
  const ctr = make([[-7.5,0],[7.5,0],[7.5,3.5],[6.3,3.5],[6.3,z],[-6.3,z],[-6.3,3.5],[-7.5,3.5]]);
  const side = make([...crossSections({...clamp,split:7.5})[1].slice(0,-1),[6.6,z],[6.6,3.8],[7.8,3.8]]);
  const tool = keep(keep(keep(M.cylinder(100,c.bore/2,c.bore/2,128,true)).rotate([90,0,0])).translate([0,0,c.z]));
  const a = keep(ctr.subtract(tool)), b = keep(side.subtract(tool));
  assert.deepEqual([a.status(),b.status(),a.genus(),b.genus()],['NoError','NoError',0,1]);
  const check = offset=>keep(M.intersection(keep(a.translate(offset)),b)).volume();
  for (const delta of [0,.2999,.3,.3001]) {
    const vertical = check([0,0,delta]), lateral = check([0,delta,0]);
    if (delta<=.3) assert(Math.max(Math.abs(vertical),Math.abs(lateral))<1e-8);
    else {
      assert(Math.abs(vertical-l*.9*(delta-.3))<1e-6);
      assert(lateral>.0001);
    }
    console.log({l,z,delta,vertical,lateral});
  }
  for (const solid of owned.reverse()) solid.delete();
}
