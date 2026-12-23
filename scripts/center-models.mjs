import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import init from 'manifold-3d';
import {centerCases} from './center-cases.mjs';
import {generateDesign} from '../src/assembly-geometry.js';
import {resolveDesign} from '../src/assembly.js';
import {parseDesign,serializeDesign} from '../src/project.js';
import {encodeSTL} from '../src/stl.js';

const w=await init(); w.setup();
const {Manifold:M,Mesh}=w;
const dir='artifacts/p2-6/models';
await mkdir(dir,{recursive:true});
let count=0,samples=0,slides=0,checks=0;
for(const [key,d] of centerCases()) {
  const owned=[];
  const keep=b=>{owned.push(b);return b;};
  const move=(b,...v)=>keep(b.translate(v));
  const box=(x,y,z,a,b,c)=>move(keep(M.cube([a,b,c])),x,y,z);
  const post=(x,z,r,h)=>move(keep(M.cylinder(h,r,r,96)),x,0,z);
  const hit=(a,b)=>{
    const common=keep(M.intersection(a,b));
    assert.equal(common.status(),'NoError');
    return Math.abs(common.volume());
  };
  const clear=(a,b)=>{assert(hit(a,b)<.0001,key);checks++;};
  try {
    const json=serializeDesign(d),project=parseDesign(json);
    if(key==='center-plate') assert.deepEqual(JSON.parse(json),JSON.parse(await readFile('docs/ejemplo-p2-6.json')));
    await writeFile(dir+'/'+key+'.json',json);
    const {parts}=generateDesign(w,project);
    const {inventory,clamp,mount}=resolveDesign(project);
    const bodies={};
    for(const [i,p] of parts.entries()) {
      bodies[p.part]=keep(new M(new Mesh({numProp:3,vertProperties:p.positions,triVerts:p.indices})));
      await writeFile(dir+'/'+key+'_'+p.part+'.stl',Buffer.from(encodeSTL(p,inventory.parts[i])));
      count++;
    }
    const {rail,clamp_center:c}=bodies;
    const a=bodies.clamp_left??bodies.clamp_a,b=bodies.clamp_right??bodies.clamp_b;
    const fixed=[c,rail].filter(Boolean);
    if (key.startsWith('center-') && c) {
      // Only C changes. Rebuild without the insert group and measure actual loss.
      const {blocks,...plain}=project.clamp;
      const base=generateDesign(w,{...project,clamp:plain}).parts;
      const metric=blocks[0].metric;
      const [radius,depth]={M3:[2,4],M4:[2.85,5],M5:[3.25,6.8]}[metric];
      for(const [i,p] of parts.entries()){
        if(p.part!=='clamp_center') {
          assert.deepEqual(p.indices,base[i].indices);
          assert.deepEqual(p.positions,base[i].positions);
        } else {
          const expected=blocks[0].count*64*Math.sin(Math.PI/64)*radius**2*depth;
          assert(Math.abs(base[i].stats.volume-p.stats.volume-expected)<.01,key);
        }
      }
    }
    if(key==='center-plate'||key==='center-flat') {
      const x=mount.x,z=clamp.top;
      const slab=box(x-16,-6,z,32,12,3);
      const holes=[x-10,x+10].map(u=>post(u,z-1,1.7,5));
      const plate=keep(M.difference([slab,...holes]));
      clear(plate,c);
      assert(hit(move(plate,0,0,-.1),c)>25);
      fixed.push(plate);
      for(const u of [x-10,x+10]) {
        const path=post(u,z-3,1.5,50);
        clear(path,c); clear(path,plate);
        const sleeve=post(u,z-3,1.98,45);
        clear(sleeve,c);
        assert(hit(move(sleeve,0,0,-1.2),c)>1);
        fixed.push(path);
      }
      // A through tip over a crest runs into the Rail in both layouts.
      const tip=post((mount.slot??mount.x)+5.0038,-1,1.5,z+2);
      assert(hit(tip,rail)>6);
      // A wider device shifted down is a positive control for lateral removal.
      assert(hit(box(x-10,-12,z-.3,20,24,3),a)>1);
    }
    // Slide outward after releasing the fasteners, reverse for assembly.
    for(const [body,side,other] of [[a,-1,b],[b,1,a]]) {
      for(const delta of [0,.01,.3,.6,1.2,2,6,12,24,45]) {
        const pos=move(body,0,side*delta,0);
        for(const target of [...fixed,other]) clear(pos,target);
        slides++;
      }
    }
    samples++;
  } finally {for(const body of owned.reverse())body.delete();}
}
assert.equal(count,179);
console.log({samples,count,slides,checks});
