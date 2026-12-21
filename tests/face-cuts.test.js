import test from 'node:test';
import assert from 'node:assert/strict';
import init from 'manifold-3d';
import { loss, channels, cuttersFor } from '../src/cuts.js';

const wasm = await init();
wasm.setup();
const {Manifold} = wasm;
const close = (x,y)=>assert(Math.abs(x-y)<1e-5, x+' vs '+y);

test('P1-G local blind tools open on one face only with X translated once',()=>{
  const openings = [
    {x:0,y:0,dx:1,dy:1.5,depth:2},
    {x:6,y:0,radius:1,depth:3},
    {x:0,y:6,radius:1.25,depth:4,travel:2,angle:45},
  ];
  const expected = 12+64*Math.sin(Math.PI/64)*(3+4*1.25**2)+4*2*1.25*2;
  for (const onClamp of [false,true]) {
    const spec = {onClamp,base:{thickness:8},corners:[],
      cuts:[{x:3,y:-5,face:true,blind:true,openings}]};
    close(loss(spec),expected);
    assert.equal(channels(spec),0);
    const owned = [], keep = solid=>{owned.push(solid);return solid;};
    try {
      const blank = keep(keep(Manifold.cube([40,40,8])).translate([10,-20,-6]));
      const tools = cuttersFor(Manifold,keep,spec,2,30);
      const result = keep(Manifold.difference([blank,...tools]));
      assert.equal(result.status(),'NoError');
      assert.equal(result.genus(),0);
      close(result.volume(),40*40*8-expected);
      for (const [i,{x,y,depth}] of openings.entries()) {
        const {min,max} = tools[i].boundingBox();
        close((min[0]+max[0])/2,33+x);
        close((min[1]+max[1])/2,-5+y);
        close(min[2],onClamp?2-depth:-7);
        close(max[2],onClamp?3:-6+depth);
      }
    } finally { for (const solid of owned.reverse()) solid.delete(); }
  }
});
