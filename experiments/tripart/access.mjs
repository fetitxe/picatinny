// Nominal transverse access study, independent of the solid generator.
// Show why footprint clearance alone is insufficient on an expanded Rail.
import assert from 'node:assert/strict';
import { newDesign } from '../../src/project.js';
import { defaultClamp,resolveDesign,closure } from '../../src/assembly.js';
import { addBlock,changeGeneral,changeItem,switchLayout } from '../../src/fixings.js';

const clamp = {...defaultClamp(),adjustment:null};
const rail = changeGeneral(addBlock({...newDesign().rail,base:'expanded',width:'64',value:'3'},'ties'),
  'ties',{count:1});
for (const side of [-1,1]) {
  const radius = side<0?closure.head/2:closure.nutFlats/Math.sqrt(3);
  const x = Math.floor((radius+2.6+.01)*10000+1e-8)/10000;
  for (const center of [0,x-.0001,x,x+.0001]) {
    const draft = changeItem(rail,'ties','p1',{x:center.toFixed(4),y:String(side*25)});
    const {spec,mount,errors} = resolveDesign({rail:draft,clamp});
    assert.deepEqual(errors,[]);
    const cut = spec.cuts[0];
    const lateral = Math.abs(cut.y)-cut.dy-Number(clamp.clampWidth)/2;
    const clearance = Math.abs(mount.x-cut.x)-cut.dx-radius;
    assert(lateral>0);
    const result = resolveDesign({rail:draft,clamp:switchLayout(clamp,true)});
    const blocked = clearance<.01-1e-9;
    assert.deepEqual(result.errors.map(e=>e.code),blocked?['mountBlocked']:[]);
    console.log({side,center,lateral,clearance,blocked});
  }
}
