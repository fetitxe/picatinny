import { ticks } from './reference.js';
import { screws,seats } from './fixing-catalog.js';

// Nominal straight hardware. Only the clamp seats vary with the hardware.
// Auxiliary stops and the separate tube saddle retain their own M4 datum.
export const closureZ=.75;
const standard=(metric,length,thread,seat,headPocket,nutPocket)=>{
  const {diameter:bore,head,headHeight}=screws[metric];
  const {flats:nutFlats,nutHeight:nutThickness,corners:nutCornersMin}=seats[metric];
  return Object.freeze({metric,diameter:Number(metric.slice(1)),length,thread,seat,
    bore,head,headHeight,nutFlats,nutThickness,nutCornersMin,headPocket,nutPocket,
    band:Math.max(headPocket/2,nutPocket/Math.sqrt(3)),
    z:closureZ,gap:.6,bottom:-5.4,relief:.3});
};
export const m4=standard('M4',30,20,12.7,7.4,7.2);
export const m3=standard('M3',30,30,13.2,5.9,5.7);
export const closureFor=d=>d.bolt==='M3'?m3:m4;

// Lower bolts index individual slots. The optional upper bolt crosses only the body.
export const upperZ=6.5;
export const cover=1;
export function raisedAxis(draft,zones) {
  if (!draft.secondBolt || !zones || draft.control) return;
  const from=ticks(zones.locator.x);
  const distance=p=>Math.abs(ticks(p.x)-from);
  // Pads are sorted by X. Keep the smaller X on a tie, even after manual reordering.
  const pad=zones.pads.reduce((a,b)=>distance(a)>=distance(b)?a:b);
  return {x:pad.x,id:pad.id,z:upperZ};
}
