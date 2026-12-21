// Standalone feasibility study. Planar material on a 1 mm thick coupon only.
// This is not a selectable Rail variant and makes no manufacturing claims.
import assert from 'node:assert/strict';
import init from 'manifold-3d';
import { section, toMM } from '../../src/reference.js';
import { screws, seats } from '../../src/fixing-catalog.js';

const wasm = await init();
wasm.setup();
const {Manifold} = wasm;
const length = 6*toMM(section.pitch), center = length/4, span = 18, reach = 16;
const y = 17.2202, radius = screws.M4.head/2, channelWidth = seats.M4.flats+.2;
const close = (actual,target)=>assert(Math.abs(actual-target)<.0001,actual+' vs '+target);
const rows = [];
for (const width of [toMM(section.neck),26,36,50]) {
  const owned = [], keep = m=>{owned.push(m); return m;};
  const box = (x0,y0,dx,dy)=>keep(keep(Manifold.cube([dx,dy,1])).translate([x0,y0,0]));
  const half = width/2;
  try {
    const parts = [box(-length/2,-half,length,width)];
    for (const x of [-center,center]) for (const edge of [-half-reach,half])
      parts.push(box(x-span/2,edge,span,reach));
    const plate = keep(Manifold.union(parts));
    assert.equal(plate.status(),'NoError');
    assert.equal(plate.genus(),0);
    close(plate.volume(),width*length+4*span*reach);
    const measure = tool=>keep(Manifold.intersection(plate,tool)).volume();
    const disk = keep(Manifold.cylinder(1,radius,radius,128));
    const inGap = measure(keep(disk.translate([0,y,0])))/disk.volume();
    const onLug = measure(keep(disk.translate([center,y,0])))/disk.volume();
    close(onLug,1);
    if (width<=26) close(inGap,0);
    if (width===36) assert(inGap>0 && inGap<1);
    if (width===50) close(inGap,1);
    rows.push({width,outside:width+2*reach,area:plate.volume().toFixed(4),
      gapPercent:(100*inGap).toFixed(2),lugPercent:(100*onLug).toFixed(2)});
    if (width!==50) continue;
    // The part of a nut path beyond the original edge depends on its X strip.
    const extra = [0,center-span/2,center].map(x=>
      measure(box(x-channelWidth/2,half,channelWidth,reach))/channelWidth);
    extra.forEach((v,i)=>close(v,[0,8,16][i]));
    console.log('Extra occupied area / channel width (mm)',extra);
  } finally {
    for (const m of owned.reverse()) m.delete();
  }
}
console.table(rows);
