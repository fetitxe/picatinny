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
export const classicKinds = ['amps','holes','ties'];
export const kinds = [...classicKinds,'slots','countersink','counterbore','nuts','inserts','straps'];
export const faceKinds = Object.freeze(['tape','magnet','pinlock']);
export const maxBlocks = 12;
export const circular = Object.freeze(['holes','countersink','counterbore','nuts','inserts']);
export const isBand = kind=>kind==='band'||kind==='ties'||kind==='straps';
export const rotates = kind=>isBand(kind)||kind==='slots'||kind==='tape';

// ISO 10642 envelope, ISO 4032 envelope and CNC Kitchen short series.
// Catalog values and editor allowances have separate provenance (docs/CATALOGO.md).
export const seats = Object.freeze({
  M3:{sink:6.72,flats:5.5,corners:6.01,nutHeight:2.4,hole:4,insert:3,wall:1.6},
  M4:{sink:8.96,flats:7,corners:7.66,nutHeight:3.2,hole:5.7,insert:4,wall:2.1},
  M5:{sink:11.2,flats:8,corners:8.79,nutHeight:4.7,hole:6.5,insert:5.8,wall:2.6},
});

export function createBlock(kind) {
  const block = { id:kind, kind, mode:'auto', items:[] };
  switch (kind) {
    case 'tape': return {...block,count:1,angle:0,span:'30'};
    case 'magnet': return {...block,count:2};
    case 'pinlock': return {...block,count:1};
    case 'amps': return { ...block, kind:'holes', metric:'M4', count:4, pattern:'amps', angle:0 };
    case 'axial': return {...block,metric:'M4',count:1,datum:'floor'};
    case 'holes': return { ...block, metric:'M4', count:2 };
    case 'ties': return { ...block, kind:'band', preset:'t50r', count:2, angle:0, span:'5.2', gap:'1.8' };
    case 'straps': return { ...block, kind:'band', preset:'custom', count:2, angle:0, span:'13', gap:'2' };
    case 'slots': return { ...block, metric:'M4', count:2, angle:0, travel:'4' };
    case 'countersink': case 'counterbore': case 'nuts': case 'inserts':
      return { ...block, metric:'M4', count:2 };
    default: throw new Error('invalidFile');
  }
}

export const usesPattern = b=>b.pattern==='amps'||b.kind==='amps';
export const requested = block => usesPattern(block) ? 4 : block.count;
// Presets are creation shortcuts. Neither the type nor the order identifies a group.
export const variant = b =>b.kind==='band' ? (b.preset==='t50r'?'ties':'straps') : b.kind;
export function identify(block,blocks) {
  const ids = new Set(blocks.map(b=>b.id));
  if (blocks.length>=maxBlocks) throw new Error('groupLimit');
  const base = block.id;
  let id = base, n = 1;
  while (ids.has(id)) id = base+'-'+(++n);
  return {...block,id};
}

export function upgradeBlock({kind,...old}) {
  if (kind==='amps' || isBand(kind)) return {...createBlock(kind),...old};
  return {id:kind,kind,...old};
}
export const active = block => block.items.filter(i=>!i.removed);

export function pattern(angle) {
  const [x,y] = angle===0 ? amps : amps.toReversed();
  return [[-x/2,y/2],[x/2,y/2],[-x/2,-y/2],[x/2,-y/2]];
}
