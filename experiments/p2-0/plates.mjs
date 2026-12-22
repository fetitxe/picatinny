// P2-A. Plate coupons or the same probes on full Rails (--rail). Independent closed forms vs Manifold volume intersections.
import assert from 'node:assert/strict';
import { mkdirSync,writeFileSync } from 'node:fs';
import init from 'manifold-3d';
const wasm=await init();
wasm.setup();
const {Manifold:M}=wasm;
const fullRails=process.argv.includes('--rail');
const out=fullRails?'artifacts/p2-1d':'artifacts/p2-0';
const {generateRail}=fullRails?await import('../../src/rail-geometry.js'):{};
const {stripRail}=fullRails?await import('../../scripts/strip-cases.mjs'):{};
const z=fullRails?-11:0;
mkdirSync(out,{recursive:true});
const owned=[];
const own=m=>{owned.push(m);return m;};
const box=(x,y,w,h)=>own(own(M.cube([w,h,1])).translate([x,y,z]));
const disc=(x,y,r)=>own(own(M.cylinder(1,r,r,512)).translate([x,y,z]));
const measure=(p,q)=>own(M.intersection(p,q)).volume();
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const length=60.0456, cx=15.0114, step=cx-9, r=3.5, m=.01;
const plates=[],probes=[],channels=[],boundaries=[];
function make(key,minus,plus,left=16,right=16) {
  let p;
  if (fullRails) {
    const rail=stripRail(String(minus+plus),{finish:'plain'});
    if (!left && !right) rail.base='expanded';
    if (minus===plus && minus===7.8359) delete rail.lugs.expanded;
    if (minus!==plus) Object.assign(rail,{independent:true,
      negative:(minus-7.8359).toFixed(4),positive:(plus-7.8359).toFixed(4)});
    for (const [side,reach] of [['negative',left],['positive',right]])
      Object.assign(rail.lugs[side],{enabled:!!reach,reach:String(reach||16)});
    generateRail(wasm,rail,solid=>{p=own(solid.translate([0,0,0]));});
  } else {
    const parts=[box(-length/2,-minus,length,minus+plus)];
    for(const x of [-cx,cx]) for(const [y,h] of [[-minus-left,left],[plus,right]])
      if(h) parts.push(box(x-9,y,18,h));
    p=own(M.union(parts));
  }
  const area=length*(minus+plus)+36*(left+right);
  assert.equal(p.status(),'NoError');
  assert.equal(p.genus(),0);
  const observed=fullRails?measure(p,box(-40,-80,80,160)):p.volume();
  near(observed,area);
  plates.push({key,minus,plus,left,right,area,observed});
  return {key,p,minus,plus,left,right};
}
function covered(plate,x,y,radius,expected,description) {
  const d=disc(x,y,radius);
  const fraction=measure(plate.p,d)/d.volume();
  near(fraction,expected,2e-5);
  probes.push({plate:plate.key,description,x,y,radius,expected,fraction});
}
function channel(plate,sign,x,expected) {
  const edge=sign<0?plate.minus:plate.plus;
  const reach=sign<0?plate.left:plate.right;
  const w=7.2;
  const strip=box(x-w/2,sign<0?-edge-reach:edge,w,reach||1);
  const actual=reach?measure(plate.p,strip):0;
  const state=actual<1e-7?'plain':Math.abs(actual-w*reach)<1e-7?'lug':'stepped';
  near(actual,expected);
  // A corner strictly inside the channel indicates two different exit lengths.
  const crossing=reach>0 && Math.abs(Math.abs(x)-step)<w/2-1e-9;
  assert.equal(state==='stepped',crossing);
  channels.push({plate:plate.key,sign,x,expected,actual,state});
}
try {
  for(const width of [15.6718,26,36,50]) {
    const p=make('w'+width,width/2,width/2);
    const v=(width/2-17.2202)/r;
    const fraction=v<=-1?0:v>=1?1:.5+(Math.asin(v)+v*Math.sqrt(1-v*v))/Math.PI;
    for(const sign of [-1,1]) {
      covered(p,0,sign*17.2202,r,fraction,'midpoint');
      for(const side of [-1,1]) covered(p,side*cx,sign*17.2202,r,1,'under pad or continuous material');
    }
  }
  for(const width of [41.4603,41.4604,41.4605]) {
    const p=make('limit'+width,width/2,width/2);
    for(const sign of [-1,1]) {
      const probe=box(-.5,sign<0?-17.2202-r-m:17.2202+r+m-.1,1,.1);
      const lost=probe.volume()-measure(p.p,probe);
      near(lost,Math.max(0,20.7302-width/2));
      assert.equal(lost>1e-8,width<41.4604);
      boundaries.push({width,sign,lost,valid:lost<1e-8});
    }
  }
  for(const p of [make('asym',19,25,11,16),make('onlyMinus',25,17,6,0),
    make('onlyPlus',17,25,0,6),make('sym',25,25)]) {
    for(const sign of [-1,1]) {
      const e=sign<0?p.minus:p.plus, reach=sign<0?p.left:p.right;
      covered(p,cx,sign*(e+1),r,reach?1:.5-(Math.asin(1/r)+Math.sqrt(1-1/r**2)/r)/Math.PI,'root');
      channel(p,sign,0,0);
      for(const s of [-1,1]) {
        channel(p,sign,s*step,3.6*reach);
        channel(p,sign,s*cx,7.2*reach);
        channel(p,sign,s*(step-3.6-.01),0);
        channel(p,sign,s*(step-3.6+.01),.01*reach);
        channel(p,sign,s*(step+3.6-.01),7.19*reach);
        channel(p,sign,s*(step+3.6+.01),7.2*reach);
        // The circular footprint centred just inside the pad reaches the reentrant
        // corner. A bounding square would wrongly reject the first case.
        if (reach) for(const [dx,dy,ok] of [[2.6,2.6,true],[2.3,2.3,false]]) {
          const disk=disc(s*(step+dx),sign*(e-dy),r+m);
          const missing=disk.volume()-measure(p.p,disk);
          assert.equal(missing<1e-7,ok);
          assert.equal(Math.hypot(dx,dy)>=r+m,ok);
          boundaries.push({plate:p.key,sign,s,dx,dy,missing,valid:ok});
        }
      }
    }
  }
  const combo=make('fixture',13,13,6,6), plain=make('flat',13,13,0,0);
  const narrow=make('neck',7.8359,7.8359,16,16);
  const full=make('wide',18.5087,18.5087,0,0);
  const support=box(-length/2,-13,length,26);
  const check=[];
  for(const p of [combo,plain,narrow,full]) {
    const lost=support.volume()-measure(p.p,support);
    const obstacle=measure(p.p,box(-5,13,10,15))+measure(p.p,box(-5,-28,10,15));
    let holes=0;
    for(const x of [-18.9992,18.9992]) for(const y of [-14.9987,14.9987]) {
      const d=disc(x,y,r+m);
      if(Math.abs(measure(p.p,d)-d.volume())<1e-7) holes++;
    }
    const admissible=lost<1e-7&&obstacle<1e-7&&holes===4;
    assert.equal(admissible,p===combo);
    check.push({key:p.key,lost,obstacle,holes,admissible});
  }
  assert.equal(channels.filter(c=>c.state==='stepped').length,36);
  writeFileSync(out+'/plates.json',JSON.stringify({plates,probes,channels,boundaries,check},null,2)+'\n');
  console.log({plates:plates.length,discs:probes.length,channels:channels.length,
    stepped:channels.filter(c=>c.state==='stepped').length,boundaries:boundaries.length,check});
} finally { for(const p of owned.reverse()) p.delete(); }
