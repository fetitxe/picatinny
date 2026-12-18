import { fromThou, toMM } from './reference.js';

// See docs/FIJACIONES.md for sources and the distinction between cuts and reserves.
export const screws = Object.freeze({
  M3: Object.freeze({ diameter:3.4, head:5.5, headHeight:3 }),
  M4: Object.freeze({ diameter:4.5, head:7, headHeight:4 }),
  M5: Object.freeze({ diameter:5.5, head:8.5, headHeight:5 }),
});
export const strap = Object.freeze({ width:4.6, thickness:1.2 });
export const amps = Object.freeze([1496,1181].map(n=>toMM(fromThou(n))));
export const maxCount = 8, maxItems = 16;
export const kinds = ['amps','holes','ties'];

export function createBlock(kind) {
  const block = { kind, mode:'auto', items:[] };
  switch (kind) {
    case 'amps': return { ...block, metric:'M4', angle:0 };
    case 'holes': return { ...block, metric:'M4', count:2 };
    case 'ties': return { ...block, count:2, angle:0, span:'5.2', gap:'1.8' };
    default: throw new Error('invalidFile');
  }
}

export const requested = block => block.kind==='amps' ? 4 : block.count;
export const active = block => block.items.filter(i=>!i.removed);

export function pattern(angle) {
  const [x,y] = angle===0 ? amps : amps.toReversed();
  return [[-x/2,y/2],[x/2,y/2],[-x/2,-y/2],[x/2,-y/2]];
}
