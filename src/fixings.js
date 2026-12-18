import { section, toMM, SCALE } from './reference.js';
import { resolveRail, ticks, minFeature } from './rail.js';
import { createBlock, requested, active, pattern, screws, strap, maxItems } from './fixing-catalog.js';

export const protectedY = toMM(section.outside)/2;
const short = distance => distance < minFeature-1e-9;
const round = value => String(Math.sign(value)*Math.round(Math.abs(value)*SCALE+1e-8)/SCALE);
const point = (id,x,y,angle=0) => ({ id, x:round(x), y:round(y), angle, removed:false });
const replace = (draft,block) => ({...draft,blocks:draft.blocks.map(b=>b.kind===block.kind?block:b)});

function footprint(block,angle) {
  if (block.kind!=='ties') {
    const { diameter, head, headHeight } = screws[block.metric];
    return { radius:diameter/2, head:head/2, headHeight, dx:head/2, dy:head/2 };
  }
  const span = toMM(ticks(block.span)), gap = toMM(ticks(block.gap));
  const [dx,dy] = angle===0 ? [span/2,gap/2] : [gap/2,span/2];
  return { dx, dy };
}

function dimensions(block) {
  if (block.kind!=='ties') return [];
  const issues = [];
  for (const [key,limit] of [['span',strap.width],['gap',strap.thickness]]) {
    const size = ticks(block[key]);
    if (size===null || short(toMM(size)-limit))
      issues.push({ kind:block.kind, field:'ties-'+key, code:size===null?'decimal':'bandSize',
        min:limit+minFeature });
  }
  if (!issues.length && ticks(block.gap)>ticks(block.span))
    issues.push({kind:block.kind,field:'ties-gap',code:'bandOrder'});
  return issues;
}

function readCuts(block) {
  if (dimensions(block).length) return [];
  return active(block).flatMap(item=>{
    const x = ticks(item.x), y = ticks(item.y);
    if (x===null || y===null) return [];
    return [{ kind:block.kind,id:item.id,x:toMM(x),y:toMM(y),...footprint(block,item.angle) }];
  });
}

function margins(spec,p) {
  const edge = Math.min(spec.length/2-Math.abs(p.x)-p.dx,
    p.y-p.dy-spec.base.min,spec.base.max-p.y-p.dy);
  return { edge, profile:Math.abs(p.y)-p.dy-protectedY };
}

// Minimum separation between two disks, two rectangles, or a disk and a rectangle.
export function separation(a,b) {
  const dx = Math.abs(a.x-b.x), dy = Math.abs(a.y-b.y);
  if (a.head && b.head) return Math.hypot(dx,dy)-a.head-b.head;
  if (!a.head && !b.head) return Math.max(dx-a.dx-b.dx,dy-a.dy-b.dy);
  const [disk,rect] = a.head ? [a,b] : [b,a];
  return Math.hypot(Math.max(0,dx-rect.dx),Math.max(0,dy-rect.dy))-disk.head;
}

function fits(spec,p,others) {
  const {edge,profile} = margins(spec,p);
  return !short(edge) && !short(profile) && others.every(q=>!short(separation(p,q)));
}

// Try balanced pairs first, then points on a finer grid and next to obstacles.
// This bounded search may fail even when a manual layout exists.
function* candidates(spec,shape,count,obstacles) {
  const {base,length} = spec;
  const room = length/2-shape.dx-minFeature;
  if (room<0) return;
  const bands = [base.max,-base.min].map((edge,index)=>{
    const start = protectedY+shape.dy+minFeature, end = edge-shape.dy-minFeature;
    if (end<start-1e-9) return [];
    const size = Math.min(count,1+Math.floor((end-start)/(2*shape.dy+minFeature)));
    const rows = [(start+end)/2,start,end];
    if (size>2) for (let i=1;i<size-1;i++) rows.push(start+i*(end-start)/(size-1));
    return [...new Set(rows)].map(value=>index?-value:value);
  });
  const primary = bands.map(rows=>rows[0]).filter(y=>y!==undefined);
  if (!primary.length) return;
  const columns = Math.ceil(count/primary.length);
  const xs = n=>Array.from({ length:n },(_,i)=>length*((i+.5)/n-.5));
  for (const x of xs(columns)) for (const y of primary) yield [x,y];
  // Prefer the middle of each usable band over its boundary, even if the
  // first X column is blocked. Search from the body centre outwards.
  const options = [...xs(2*count+1),...xs(4*count+1)].sort((a,b)=>Math.abs(a)-Math.abs(b));
  for (const x of options) for (const y of primary) yield [x,y];
  options.push(-room,room);
  for (const q of obstacles) for (const sign of [-1,1])
    options.push(q.x+sign*(q.dx+shape.dx+minFeature+.0001));
  for (let i=0;i<count;i++) options.push(-room+i*(2*shape.dx+minFeature+.0001));
  for (const x of options) for (const y of bands.flat()) yield [x,y];
}

function place(spec,block,reserved,count) {
  const shape = footprint(block,block.angle);
  const items = [], used = [...reserved], fallback = [];
  const positions = block.kind==='amps' ? pattern(block.angle) : candidates(spec,shape,count,reserved);
  function tryPoint(x,y,preferInterior) {
    const item = point('p'+(items.length+1),x,y,block.kind==='ties'?block.angle:0);
    const cut = { ...shape,x:Number(item.x),y:Number(item.y) };
    if (!fits(spec,cut,used)) return;
    const {edge,profile} = margins(spec,cut);
    if (preferInterior && Math.min(edge,profile)<.25) {
      fallback.push([x,y]);
      return;
    }
    items.push(item);
    used.push(cut);
  }
  for (const [x,y] of positions) {
    tryPoint(x,y,block.kind!=='amps');
    if (items.length===count) return items;
  }
  for (const [x,y] of fallback) {
    tryPoint(x,y,false);
    if (items.length===count) return items;
  }
  return [];
}

function generate(spec,block,others) {
  const clean = { ...block,mode:'auto',items:[] };
  if (!spec || dimensions(block).length) return clean;
  const reserved = others.flatMap(readCuts);
  return { ...clean, items:place(spec,block,reserved,requested(block)) };
}

// Only a change of support recomputes all automatic groups. Manual anchors
// are always measured from the centre of the body and the profile axis.
export function changeSupport(previous,next) {
  if (!next.blocks?.length) return next;
  const {spec} = resolveRail(next);
  if (!spec) return next;
  const old = resolveRail(previous).spec;
  if (old && old.length===spec.length && old.base.min===spec.base.min && old.base.max===spec.base.max)
    return next;
  const fixed = next.blocks.filter(b=>b.mode==='manual');
  const blocks = next.blocks.map(b=>{
    if (b.mode==='manual') return b;
    const auto = generate(spec,b,fixed);
    fixed.push(auto);
    return auto;
  });
  return { ...next,blocks };
}

export function addBlock(draft,kind) {
  const blocks = draft.blocks || [];
  if (blocks.some(b=>b.kind===kind)) throw new Error('invalidFile');
  return { ...draft,blocks:[...blocks,generate(resolveRail(draft).spec,createBlock(kind),blocks)] };
}
export function removeBlock(draft,kind) {
  const {blocks,...rail} = draft;
  const rest = blocks.filter(b=>b.kind!==kind);
  return rest.length ? {...rail,blocks:rest} : rail;
}
export function changeGeneral(draft,kind,changes) {
  const block = { ...draft.blocks.find(b=>b.kind===kind),...changes };
  if (block.mode==='manual') return replace(draft,block);
  return replace(draft,generate(resolveRail(draft).spec,block,draft.blocks.filter(b=>b.kind!==kind)));
}
export function changeItem(draft,kind,id,changes) {
  const block = draft.blocks.find(b=>b.kind===kind);
  const items = block.items.map(i=>i.id===id?{...i,...changes}:i);
  return replace(draft,{ ...block,mode:'manual',items });
}
export function appendItem(draft,kind) {
  const block = draft.blocks.find(b=>b.kind===kind);
  if (block.items.length>=maxItems) return draft;
  const {spec} = resolveRail(draft);
  // An explicit addition never redistributes the existing items.
  const single = kind==='amps'?{ ...block,kind:'holes' }:block;
  const [suggestion] = spec && !dimensions(block).length
    ? place(spec,single,draft.blocks.flatMap(readCuts),1) : [];
  let n = 1;
  while (block.items.some(i=>i.id==='u'+n)) n++;
  const item = { ...(suggestion || point('',0,0,kind==='ties'?block.angle:0)),id:'u'+n };
  return replace(draft,{ ...block,mode:'manual',items:[...block.items,item] });
}

// Prepare a complete replacement. The caller must confirm before committing.
export function regeneration(draft,kind) {
  const {spec} = resolveRail(draft);
  const block = draft.blocks.find(b=>b.kind===kind);
  const others = draft.blocks.filter(b=>b.kind!==kind);
  if (!spec || dimensions(block).length || others.some(b=>readCuts(b).length!==active(b).length))
    return { error:'checkInputs' };
  const clean = generate(spec,block,others);
  if (!clean.items.length) return { error:'noSpace' };
  return { candidate:replace(draft,clean) };
}

export function resolveProject(draft) {
  const {errors,plan,spec} = resolveRail(draft);
  const warnings = [], cuts = [];
  for (const block of draft.blocks || []) {
    const {kind,items} = block;
    const group = { kind,field:kind+'-regenerate' };
    const limits = dimensions(block);
    errors.push(...limits);
    for (const item of items) for (const axis of ['x','y']) {
      if (ticks(item[axis])===null)
        errors.push({kind,id:item.id,field:kind+'-'+item.id+'-'+axis,code:'decimal'});
    }
    if (block.mode==='auto' && !items.length && !limits.length && spec)
      errors.push({...group,code:'noSpace'});
    if (block.mode==='manual') {
      if (active(block).length!==requested(block))
        errors.push({...group,code:'inventory',min:active(block).length,max:requested(block)});
      if (kind==='amps') warnings.push({...group,code:'customPattern'});
      if (kind==='ties' && active(block).some(i=>i.angle!==block.angle))
        warnings.push({...group,code:'individualAngles'});
    }
    cuts.push(...readCuts(block));
  }
  if (spec) {
    spec.cuts = cuts;
    for (const [index,p] of cuts.entries()) {
      const {kind,id} = p;
      const element = {kind,id,field:kind+'-'+id+'-x'};
      const {edge,profile} = margins(spec,p);
      if (short(edge)) {
        const axis = short(spec.length/2-Math.abs(p.x)-p.dx) ? 'x' : 'y';
        errors.push({...element,field:kind+'-'+id+'-'+axis,code:'edgeConflict'});
      }
      if (short(profile)) errors.push({...element,field:kind+'-'+id+'-y',code:'profileConflict'});
      if (!short(Math.min(edge,profile)) && Math.min(edge,profile)<.25)
        warnings.push({...element,code:'nearEdge'});
      for (let j=0;j<index;j++) {
        const q = cuts[j];
        if (short(separation(p,q)))
          errors.push({...element,code:'collision',other:q.kind,otherId:q.id});
      }
    }
  }
  return {errors,plan,spec,warnings};
}
