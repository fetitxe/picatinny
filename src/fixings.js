import { axesOf } from './fastening.js';
import { central,centralIssue,centerPositions } from './central.js';
import { guideConflict } from './joint.js';
import { panelCenters,aligned } from './panel.js';
import { cover } from './closure.js';
import { hookConflict } from './hook.js';
import { wallConflict } from './bracket.js';
import { axialIssue } from './axial.js';
import { toMM, SCALE, section } from './reference.js';
import { padMargin, exitEdge } from './lugs.js';
import { faceMargins, facePositions } from './face-layout.js';
import { isFace, faceFloor } from './face-catalog.js';
import { clearPending, faceSide, lipConflict } from './tripart.js';
import { tubeHoles, tubeConflict, bridgeLength } from './tube.js';
import { zoneConflict } from './zones.js';
import { controlCut } from './controls.js';
import { resolveRail, ticks, minFeature } from './rail.js';
import { isBand,createBlock, requested, active, pattern, rotates, maxItems, maxCount, identify, usesPattern, circular } from './fixing-catalog.js';

import { adjustment, corners, footprint, dimensions, hasFinish,
  protectedY, reserve, short, surface } from './operations.js';
export { protectedY };

const round = value => String(Math.sign(value)*Math.round(Math.abs(value)*SCALE+1e-8)/SCALE);
const point = (id,x,y,angle=0) => ({ id, x:round(x), y:round(y), angle, removed:false });
const replace = (draft,block) => ({...draft,blocks:draft.blocks.map(b=>b.id===block.id?block:b)});

function readCuts(block,spec) {
  if (dimensions(block).length) return [];
  return active(block).flatMap(item=>{
    const x = ticks(item.x), y = ticks(item.y);
    if (x===null || y===null) return [];
    return [{ kind:block.kind,block:block.id,id:item.id,pattern:block.pattern,preset:block.preset,x:toMM(x),y:toMM(y),...footprint(block,item.angle,spec?.delta,spec?.onClamp) }];
  });
}

function margins(spec,p) {
  if (p.face) return faceMargins(spec,p);
  const pad = padMargin(spec.base,p);
  const edge = Math.min(pad,spec.length/2-Math.abs(p.x)-p.dx,
    p.y-p.dy-spec.base.min,spec.base.max-p.y-p.dy);
  return { edge, pad, profile:p.kind==='axial'?Infinity:Math.abs(p.y)-p.dy-spec.band };
}

// Minimum separation between two disks, two rectangles, or a disk and a rectangle.
export function separation(a,b) {
  const dx = Math.abs(a.x-b.x), dy = Math.abs(a.y-b.y);
  if (a.head && b.head) return Math.hypot(dx,dy)-a.head-b.head;
  if (!a.head && !b.head) return Math.max(dx-a.dx-b.dx,dy-a.dy-b.dy);
  const [disk,rect] = a.head ? [a,b] : [b,a];
  return Math.hypot(Math.max(0,dx-rect.dx),Math.max(0,dy-rect.dy))-disk.head;
}

function obstructs(spec,p) {
  if (central(p)) return false;
  if (spec.control && controlCut(spec,p)) return true;
  if (spec.raised && short(Math.abs(p.x-spec.raised.x)-p.dx-spec.closureBand)) {
    const top=spec.raised.z+Math.max(spec.closure.headPocket,spec.closure.nutPocket)/2;
    if (!p.face || p.openings.some(t=>spec.roof-t.depth<top+cover-1e-9)) return true;
  }
  if (!spec.onClamp || !axesOf(spec).some(u=>short(Math.abs(p.x-u)-p.dx-spec.closureBand))) return false;
  // The head seat is the highest cut of the shared transverse closure.
  return !p.face || p.openings.some(t=>spec.roof-t.depth<spec.closure.z+spec.closure.headPocket/2+faceFloor-1e-9);
}
function distance(spec,a,b) {
  return separation(reserve(spec,a),reserve(spec,b));
}
// Both the layout search and manual edits inspect exactly the same footprint,
// support, access paths and tool clearance. UI field routing stays outside.
function cutRules(spec,p,report) {
  const {kind}=p;
  if (kind==='axial') {
    const code = axialIssue(spec,p);
    if (code==='axialBase') return;
    if (code) report(code);
  }
  if (lipConflict(spec,p,faceFloor)) report('lipConflict','-y');
  const {edge,profile,pad} = margins(spec,p);
  const zoneIssue = zoneConflict(spec,p,faceFloor);
  if (zoneIssue) report(zoneIssue);
  const blocked = tubeConflict(spec.tube,reserve(spec,p));
  if (blocked) report(blocked,(blocked==='tubeBolt'?'-x':'-y'));
  if (hookConflict(spec.hook,reserve(spec,p))) report('hookFixing');
  if (wallConflict(spec,p)) report('wallFixing');
  const issue=central(p) && centralIssue(spec,p);
  if (issue && issue!=='centerOnly') report(issue,(issue==='centerMargin'?'-y':'-x'));
  if (guideConflict(spec,p)) report('guideConflict','-y');
  if (obstructs(spec,p)) report('closureReserve');
  if (p.flats && exitEdge(spec.base,p)===null) report('lugMouth');
  if (short(pad)) report(p.face?'faceGap':'lugFootprint');
  else if (short(edge)) {
    const axis = short(spec.length/2-Math.abs(p.x)-p.dx) ? 'x' : 'y';
    report('edgeConflict','-'+axis);
  }
  if (!central(p) && short(profile)) report(p.face?'faceSeam':'profileConflict','-y');
  return Math.min(edge,profile);
}
function fits(spec,p,others) {
  if(central(p) && !spec.tripart?.active) return false;
  let clear=true;
  const margin=cutRules(spec,p,()=>{clear=false;});
  return margin!=null && clear && others.every(q=>!short(distance(spec,p,q)));
}

// Axis-dependent reservations for re-evaluating an automatic mounting row.
export function axisClear(spec,x) {
  const test={...spec,axes:[x]};
  return spec.cuts.every(p=>!obstructs(test,p) && !(central(p) && centralIssue(test,p)));
}

// Try balanced pairs first, then points on a finer grid and next to obstacles.
// This bounded search may fail even when a manual layout exists.
function* candidates(spec,shape,count,obstacles) {
  if (shape.kind==='axial') {
    if (!spec.flatAxis) return;
    const xs = count===1 ? spec.centers.toSorted((a,b)=>Math.abs(a)-Math.abs(b)||a-b) : spec.centers;
    for (const x of xs) yield [x,0];
    return;
  }
  if (spec.tube) {
    const {base,length,tube:{r,band,span,x}} = spec;
    const offset = bridgeLength/2+shape.dx+2*minFeature;
    for (const pos of [0,...(band?[x-offset,x+offset]:[]),
      ...Array.from({length:count},(_,i)=>length*((i+.5)/count-.5))])
      for (const inner of band?[r,span]:[r]) for (const sign of [-1,1]) {
        const edge = sign<0 ? -base.min : base.max;
        if (edge-inner>=2*(shape.dy+minFeature)-1e-9) yield [pos,sign*(inner+edge)/2];
      }
  }
  if (central(shape)) {
    yield* centerPositions(spec,shape,count,obstacles);
    return;
  }
  if (shape.face) {
    yield* facePositions(spec,shape,count,obstacles);
    return;
  }
  const {base,length} = spec;
  const room = length/2-shape.dx-minFeature;
  if (room<0) return;
  const bands = [base.max,-base.min].map((edge,index)=>{
    const start = spec.band+shape.dy+minFeature, end = edge-shape.dy-minFeature;
    if (end<start-1e-9) return [];
    const size = Math.min(count,1+Math.floor((end-start)/(2*shape.dy+minFeature)));
    const rows = [(start+end)/2,start,end];
    if (size>2) for (let i=1;i<size-1;i++) rows.push(start+i*(end-start)/(size-1));
    return [...new Set(rows)].map(value=>index?-value:value);
  });
  if (base.pads) {
    // The continuous wing may also take a full reservation between lugs.
    if (base.strip.width>toMM(section.neck)) {
      const strip = {...base.strip,thickness:base.thickness};
      yield* candidates({...spec,base:strip},shape,count,obstacles);
    }
    // Visit each pad before filling a second row. Try paired sides at the
    // same index, then refine within each rectangle around reserved areas.
    const rows = [1,-1].map(side=>base.pads.filter(p=>p.side===side &&
      p.length/2>=shape.dx+minFeature-1e-9 && bands[side<0?1:0].length).sort((a,b)=>a.x-b.x));
    const pads = [];
    for (let i=0;i<Math.max(...rows.map(r=>r.length));i++)
      for (const row of rows) if (row[i]) pads.push(row[i]);
    // A single centre can prevent two otherwise admissible holes on the
    // same lug. Try a complete evenly spaced row before the midpoint.
    if (!pads.length) return;
    const across = Math.ceil(count/pads.length);
    if (across>1) for (const [i,pad] of pads.entries()) {
      const n = i<count%pads.length ? across : Math.floor(count/pads.length);
      if (n<2 || pad.length<n*2*shape.dx+(n+1)*minFeature-1e-9) continue;
      const pitch = Math.min(pad.length/n,(pad.length-2*(shape.dx+minFeature))/(n-1));
      for (let j=0;j<n;j++)
        yield [pad.x+(j-(n-1)/2)*pitch,bands[pad.side<0?1:0][0]];
    }
    for (const pad of pads) {
      const ys = bands[pad.side<0?1:0];
      if (ys.length) yield [pad.x,ys[0]];
    }
    for (const pad of pads) {
      const ys = bands[pad.side<0?1:0];
      const range = pad.length/2-shape.dx-minFeature;
      if (range<0 || !ys.length) continue;
      const x0 = pad.x-range, x1 = pad.x+range;
      const xs = [pad.x,x0,x1];
      for (let i=1;i<count;i++) xs.push(x0+(2*shape.dx+minFeature)*i);
      for (const q of obstacles) for (const sign of [-1,1]) {
        const x = q.x+sign*(q.dx+shape.dx+minFeature+.0001);
        if (x>=x0 && x<=x1) xs.push(x);
      }
      for (const y of ys) for (const x of xs) if (x<=x1) yield [x,y];
    }
    return;
  }
  const primary = bands.map(rows=>rows[0]).filter(y=>y!==undefined);
  if (!primary.length) return;
  if (spec.zones && !isBand(shape.kind)) {
    // Visit every pad and try both sides of each transverse axis.
    const gap = shape.dx+minFeature;
    const {pads,span} = spec.zones;
    if (span<2*gap-1e-9) return;
    const limits = axesOf(spec);
    for (const {x} of pads) for (const y of primary) yield [x,y];
    for (const {lo,hi,x} of pads) {
      const points = [x,lo+gap+.0001,hi-gap-.0001];
      for (let i=0;i<count;i++) points.push(lo+gap+i*(2*shape.dx+minFeature+.0001));
      for (const side of [-1,1]) {
        for (const limit of limits) points.push(limit+side*(spec.closureBand+gap+.0001));
        if (spec.raised) points.push(spec.raised.x+side*(spec.closureBand+gap+.0001));
        for (const q of obstacles) points.push(q.x+side*(q.dx+gap+.0001));
      }
      for (const pos of points) if (pos>=lo+gap-1e-9 && pos<=hi-gap+1e-9)
        for (const y of bands.flat()) yield [pos,y];
    }
    return;
  }
  const columns = Math.ceil(count/primary.length);
  const xs = n=>Array.from({ length:n },(_,i)=>length*((i+.5)/n-.5));
  if (spec.onClamp) {
    const start = spec.closureBand+shape.dx+minFeature;
    const positions = Math.ceil(columns/2);
    for (let i=0;i<positions;i++) for (const sign of [-1,1])
      for (const y of primary) yield [sign*(start+(room-start)*(i+.5)/positions),y];
    for (const sign of [-1,1]) for (const y of primary) yield [sign*(start+.0001),y];
  }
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
  const shape = {kind:block.kind,...footprint(block,block.angle,spec.delta,spec.onClamp)};
  const items = [], used = [...reserved], fallback = [];
  const positions = usesPattern(block) ? pattern(block.angle) : candidates(spec,shape,count,reserved);
  function tryPoint(x,y,preferInterior) {
    const item = point('p'+(items.length+1),x,y,rotates(block.kind)?block.angle:0);
    const cut = { ...shape,x:Number(item.x),y:Number(item.y) };
    if (!fits(spec,cut,used) || spec.excluded?.(cut)) return;
    const {edge,profile} = margins(spec,cut);
    if (preferInterior && Math.min(edge,profile)<.25) {
      fallback.push([x,y]);
      return;
    }
    items.push(item);
    used.push(cut);
  }
  if (block.grid===20 && count>=2) {
    const xs=panelCenters(spec.length,shape.dx,count,x=>{
      const p={...shape,x,y:0};
      return fits(spec,p,reserved) && !spec.excluded?.(p);
    });
    return xs.map((x,i)=>point('p'+(i+1),x,0,0));
  }
  if (block.kind==='axial' && count>2) {
    const choices=spec.centers.filter(x=>{
      const p={...shape,x,y:0};
      return fits(spec,p,reserved) && !spec.excluded?.(p);
    });
    // Widest feasible subsequence. A large countersink may need to
    // skip a slot even if the opening at each individual slot fits.
    if (choices.length>=count) {
      const first=choices[0],last=choices.at(-1), min=2*shape.dx+minFeature;
      const latest=[last];
      while(latest.length<count) {
        const next=choices.findLast(x=>x<=latest[0]-min+1e-9);
        if(next===undefined) return [];
        latest.unshift(next);
      }
      for(let j=0;j<count;j++){
        const goal=first+(last-first)*j/(count-1);
        const possible=choices.filter(x=>x<=latest[j]+1e-9 && (!j || x>=Number(items.at(-1).x)+min-1e-9));
        if(!possible.length) return [];
        tryPoint(possible.reduce((a,b)=>Math.abs(a-goal)<=Math.abs(b-goal)?a:b),0,false);
      }
    }
    return items.length===count?items:[];
  }
  if (block.kind==='axial' && count===2) {
    for (const [x,y] of positions) {
      tryPoint(x,y,false);
      if (items.length) break;
    }
    for (const x of spec.centers.toReversed()) {
      tryPoint(x,0,false);
      if (items.length===2) return items;
    }
    return [];
  }
  for (const [x,y] of positions) {
    tryPoint(x,y,!usesPattern(block));
    if (items.length===count) return items;
  }
  for (const [x,y] of fallback) {
    tryPoint(x,y,false);
    if (items.length===count) return items;
  }
  return [];
}

// Fallback for straight central rows after the preferred slots failed.
// Try the boundaries of available material, tangencies and obstacle edges.
function freeAxis(spec,block,reserved,count) {
  const shape={kind:'axial',...footprint(block,0,spec.delta)};
  const edge=spec.length/2-shape.dx-minFeature, step=2*shape.dx+minFeature;
  if(2*edge<(count-1)*step-1e-9) return [];
  const half=toMM(section.groove)/2;
  const points=[-edge,edge,0,...spec.centers];
  for(const sign of [-1,1]) {
    for(const q of reserved) points.push(q.x+sign*(shape.dx+q.dx+minFeature+.0001));
    for(const x of spec.centers) for(const side of [-1,1]) for(const dir of [-1,1])
      points.push(x+sign*half+side*shape.dx+dir*(minFeature+.0001));
  }
  for(let i=1;i<count-1;i++) points.push((2*i/(count-1)-1)*edge);
  const known=new Map();
  const free=x=>{
    if(!known.has(x)) {
      const p={...shape,x,y:0};
      known.set(x,fits(spec,p,reserved) && !spec.excluded?.(p));
    }
    return known.get(x);
  };
  const xs=[...new Set(points.map(x=>Number(round(x))))].filter(x=>Math.abs(x)<=edge+1e-9)
    .sort(count===1?(a,b)=>Math.abs(a)-Math.abs(b)||a-b:(a,b)=>a-b);
  const items=[];
  for(let i=0;i<count;i++) {
    const min=i?Number(items.at(-1).x)+step:-edge;
    const start=Math.ceil(min*SCALE-1e-7)/SCALE;
    let x=i && free(start)?start:xs.find(v=>v>=min-1e-9 && free(v));
    if(x===undefined) return [];
    if(i>0 && i===count-1) x=xs.findLast(v=>v>=x && free(v))??x;
    items.push(point('p'+(i+1),x,0));
  }
  return items;
}

function generate(spec,block,others) {
  const clean = { ...block,mode:'auto',items:[] };
  if (!spec || dimensions(block,spec).length) return clean;
  const reserved = others.flatMap(b=>readCuts(b,spec));
  let items=place(spec,block,reserved,requested(block));
  if(!items.length && block.kind==='axial' && !block.grid)
    items=freeAxis(spec,block,reserved,requested(block));
  return {...clean,items};
}

// Inspect the actual reservations, including the bridge, tunnels and adjusted
// cuts. Stable groups remain obstacles. Never combine a partial search with
// old points, or discard the last editable layout on a failed search.
export function changeSupport(previous,next,propose,issues) {
  if (previous===next || !next.blocks?.length) return next;
  const spec=surface(next);
  if (!spec) return next;
  const errors=issues??resolveBlocks(next,spec).errors;
  const affected=new Set();
  for (const e of errors) {
    if (!e.block) continue;
    const block=next.blocks.find(b=>b.id===e.block);
    if (block?.mode==='auto') affected.add(e.block);
    else if (e.otherBlock) affected.add(e.otherBlock);
  }
  const eligible=b=>affected.has(b.id) && b.mode==='auto' &&
    !(central(b) && !spec.tripart?.active) && !(b.kind==='axial' && !spec.flatAxis);
  let result=next;
  for (const b of next.blocks.filter(eligible)) {
    const trial=propose ? propose(result,b.id) : regeneration(result,b.id);
    if (trial.candidate) result=trial.candidate;
  }
  return result;
}

// A change of architecture is not a request to re-place existing groups.
// Side A/B keep their correspondence. A central face is a different target.
export function switchLayout(draft,active) {
  if (!!draft.tripart?.active===active) return draft;
  const {tripart,...rest} = draft;
  const pending = [];
  const before = {tripart,seam:toMM(ticks(draft.split))};
  const after = {...before,tripart:{active}};
  for (const block of draft.blocks??[]) {
    const {kind} = block;
    if (block.mode!=='manual' || !isFace(kind)) continue;
    for (const {id,y} of block.items) {
      if (tripart?.pending.some(p=>p.block===block.id && p.id===id)) continue;
      const pos = toMM(ticks(y));
      const side = faceSide(before,pos);
      // On the old split itself there was no valid face to begin with.
      if (active && !side) continue;
      if (!side || side!==faceSide(after,pos)) pending.push({block:block.id,id,side});
    }
  }
  return active || pending.length ? {...rest,tripart:{active,pending}} : rest;
}

export function addBlock(draft,option) {
  const blocks = draft.blocks || [];
  const block = identify(typeof option==='string'?createBlock(option):option,blocks);
  if (block.kind==='axial' && !surface(draft)?.flatAxis) return draft;
  return {...draft,blocks:[...blocks,generate(surface(draft),block,blocks)]};
}
export function moveBlock(draft,key,step) {
  const blocks = [...draft.blocks], i = blocks.findIndex(b=>b.id===key);
  if (i<0 || Math.abs(step)!==1 || !blocks[i+step]) return draft;
  [blocks[i],blocks[i+step]] = [blocks[i+step],blocks[i]];
  return {...draft,blocks};
}
export function removeBlock(draft,key) {
  const {blocks,...rail} = draft;
  const rest = blocks.filter(b=>b.id!==key);
  return clearPending(rest.length ? {...rail,blocks:rest} : rail,key);
}
export function patchBlock(current,changes) {
  if (!current || 'id' in changes || 'items' in changes || 'mode' in changes) throw new Error('invalidFile');
  const block = {...current,...changes};
  if (block.kind!==current.kind && !(circular.includes(current.kind) && circular.includes(block.kind)))
    throw new Error('invalidFile');
  if (changes.target===null || block.kind!=='inserts' || changes.pattern==='amps') delete block.target;
  if (block.target) {
    delete block.pattern;
    delete block.angle;
  }
  if(block.kind==='axial') {
    if(block.style==='slots') block.travel??='4';
    else delete block.travel;
  }
  if (changes.grid===20) block.count=Math.max(2,block.count);
  if (changes.grid===null) {
    delete block.grid;
    // Changing the pitch does not change the requested inventory.
  }
  if (changes.pattern==='amps') {
    if (!circular.includes(block.kind)) throw new Error('invalidFile');
    block.count = 4;
    block.angle ??= 0;
  }
  if (changes.pattern===null) {
    delete block.pattern;
    delete block.angle;
  }
  return block;
}
export function changeGeneral(draft,key,changes,propose) {
  const current = draft.blocks.find(b=>b.id===key);
  const block = patchBlock(current,changes);
  if (block.target && !draft.tripart?.active && !current.target) return draft;
  if (block.mode==='manual' || (central(block) && !draft.tripart?.active)) return replace(draft,block.mode==='auto' && block.count!==current.count && block.items.length?{...block,mode:'manual'}:block);
  if (propose) {
    // Match the empty automatic group used by the picker. No unvalidated
    // local placement is committed when the assembly rejects the trial.
    const pending=replace(draft,{...block,items:[]});
    return propose(pending,key).candidate??pending;
  }
  return replace(draft,generate(surface(draft),block,draft.blocks.filter(b=>b.id!==key)));
}
export function changeItem(draft,key,id,changes) {
  const block = draft.blocks.find(b=>b.id===key);
  if (block?.kind==='axial' && 'y' in changes) throw new Error('invalidFile');
  if ('id' in changes || !block?.items.some(i=>i.id===id)) throw new Error('invalidFile');
  const items = block.items.map(i=>i.id===id?{...i,...changes}:i);
  let next = replace(draft,{ ...block,mode:'manual',items });
  if ('y' in changes) {
    const pos = ticks(changes.y), spec = surface(next);
    const old = next.tripart?.pending.find(p=>p.block===key && p.id===id);
    if (old && spec && pos!==null && old.side!==0 && faceSide(spec,toMM(pos))===old.side) {
      const cut = readCuts(next.blocks.find(b=>b.id===key),spec).find(p=>p.id===id);
      if (cut && !short(faceMargins(spec,cut).profile)) next = clearPending(next,key,id);
    }
  }
  return next;
}
export function appendItem(draft,key) {
  const block = draft.blocks.find(b=>b.id===key);
  if (block.items.length>=maxItems || (block.kind==='axial' && active(block).length>=maxCount)) return draft;
  const spec = surface(draft);
  // An explicit addition never redistributes the existing items.
  const single = {...block,pattern:undefined};
  const [suggestion] = spec && !dimensions(block).length
    ? place(spec,single,draft.blocks.flatMap(b=>readCuts(b,spec)),1) : [];
  let n = 1;
  while (block.items.some(i=>i.id==='u'+n)) n++;
  const item = { ...(suggestion || point('',0,0,rotates(block.kind)?block.angle:0)),id:'u'+n };
  return replace(draft,{ ...block,mode:'manual',items:[...block.items,item] });
}

// Prepare a complete replacement. The caller must confirm before committing.
export function regeneration(draft,key,excluded,axes) {
  const spec = surface(draft);
  const block = draft.blocks.find(b=>b.id===key);
  const others = draft.blocks.filter(b=>b.id!==key);
  if (!spec || !block || dimensions(block,spec).length || others.some(b=>readCuts(b,spec).length!==active(b).length))
    return { error:'checkInputs' };
  const clean = generate({...spec,excluded,...(axes?{axes}:{})},block,others);
  if (!clean.items.length) return { error:'noSpace' };
  return { candidate:clearPending(replace(draft,clean),key) };
}

export function resolveProject(draft) {
  const result = resolveRail(draft);
  return {...result,...resolveBlocks(draft,result.spec ? surface(draft) : null,result.errors)};
}

export function resolveBlocks(draft,spec=surface(draft),errors=[]) {
  const {error} = adjustment(draft);
  if (error) errors.push(error);
  const warnings = [], cuts = [];
  for (const block of draft.blocks || []) {
    const {kind,items,id:key} = block;
    const group = {kind,block:key,field:key+'-regenerate'};
    const limits = dimensions(block,spec).map(issue=>({...issue,block:key,
      field:issue.field.replace(kind+'-',key+'-')}));
    errors.push(...limits);
    for (const item of items) for (const axis of ['x','y']) {
      if (ticks(item[axis])===null)
        errors.push({kind,block:key,id:item.id,field:key+'-'+item.id+'-'+axis,code:'decimal'});
    }
    if (block.mode==='auto' && !items.length && !limits.length && spec)
      errors.push({...group,code:isFace(kind)?'faceSpace':'noSpace'});
    if (block.grid && !aligned(items)) {
      const id=active(block)[0].id;
      errors.push({...group,id,field:key+'-'+id+'-x',code:'panelAlignment'});
    }
    if (kind==='pinlock') warnings.push({...group,code:block.mode==='manual'?'customReceiver':'machineReceiver'});
    if (block.mode==='manual') {
      if (active(block).length!==requested(block))
        errors.push({...group,code:'inventory',min:active(block).length,max:requested(block)});
      if (usesPattern(block)) warnings.push({...group,code:'customPattern'});
      if (rotates(kind) && active(block).some(i=>i.angle!==block.angle))
        warnings.push({...group,code:'individualAngles'});
    }
    cuts.push(...readCuts(block,spec));
  }
  if (spec) {
    spec.cuts = cuts;
    for (const [index,p] of cuts.entries()) {
      const {kind,id,block:key} = p;
      const element = {kind,id,block:key,field:key+'-'+id+'-x'};
      if (draft.tripart?.pending.some(r=>r.block===key && r.id===id))
        errors.push({...element,field:key+'-'+id+'-assign',code:'pendingFace'});
      const margin=cutRules(spec,p,(code,axis='-x')=>
        errors.push({...element,field:key+'-'+id+axis,code}));
      if(margin==null) continue;
      if (!short(margin) && margin<.25) warnings.push({...element,code:'nearEdge'});
      for (let j=0;j<index;j++) {
        const q = cuts[j];
        if (short(distance(spec,p,q)))
          errors.push({...element,code:'collision',other:q.kind,otherBlock:q.block,otherId:q.id});
      }
    }
  }
  if (spec) {
    if (spec.tube?.band) cuts.push(...tubeHoles(spec.tube));
    spec.corners = corners(spec,hasFinish(draft));
    if (spec.corners.length < corners({...spec,cuts:[]},hasFinish(draft)).length)
      warnings.push({field:'adjustment',code:'cornerSkipped'});
  }
  return {errors,spec,warnings};
}
