import {readFileSync} from 'node:fs';
import {parseDesign} from '../../src/project.js';
import {resolveDesign} from '../../src/assembly.js';
import {generateDesign} from '../../src/assembly-geometry.js';
import init from 'manifold-3d';

const example = name=>parseDesign(readFileSync(new URL('../../public/example-'+name+'.json',import.meta.url),'utf8'));
const rail = example('fixings');
rail.rail.blocks = rail.rail.blocks.filter(b=>b.pattern==='amps');
export const designs = {rail,clamp_a:example('project')};

export async function reference() {
  const wasm = await init();
  wasm.setup();
  return Object.fromEntries(Object.entries(designs).map(([id,d])=>{
    const mesh = generateDesign(wasm,d).parts.find(p=>p.part===id);
    const {inventory} = resolveDesign(d);
    return [id,{...mesh.stats,origin:inventory.parts.find(p=>p.id===id).origin}];
  }));
}
