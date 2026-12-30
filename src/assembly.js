import { alternateRow,axesOf,anchorOf,bodyMinimum,projections } from './fastening.js';
import { guidedSections,jointHeight } from './joint.js';
import { resolveHook,hookSupport,hookConflict } from './hook.js';
import { resolveBracket,wallPath } from './bracket.js';
import { endRules } from './ends.js';
import { blocksPin, touchesGroove } from './axial.js';
import { section, toMM, topWidth, SCALE } from './reference.js';
import { ticks, minFeature } from './rail.js';
import { axisClear,resolveProject, resolveBlocks, regeneration, changeSupport, changeGeneral } from './fixings.js';
import { surface, bevel } from './operations.js';
import { m4 as closure,closureFor,upperZ,cover } from './closure.js';
import { resolveStops, blocksStop, sides, withStop } from './auxiliary.js';
import { projectInventory } from './inventory.js';
import { checkTripart, steppedSections } from './tripart.js';
import { resolveZones, zoneRules, bodyLengthRange } from './zones.js';
import { resolveControl, controlObstacle, washerFlight, hexHead } from './controls.js';

export { closure };
const c = closure;
export const splitLimit = (toMM(topWidth)-c.gap)/2-1;
export const bounds = Object.freeze({
  clampLength:bodyLengthRange,clampWidth:[0,80],clampHeight:[0,80],split:[-splitLimit,splitLimit],
});
export const defaultClamp = ()=>({clampLength:'24',clampWidth:'36',clampHeight:'18',split:'0'});
const outside = toMM(section.outside)/2, top = toMM(topWidth)/2;
const low = toMM(section.lower)-(outside-toMM(section.gauge)/2);
const high = outside-top;

// Profile of each half in the YZ plane, counterclockwise. The top plane
// and part of each lower flank are the only intended contact surfaces.
export function crossSections({width,top:roof,bottom,split}) {
  return [-1,1].map(side=>{
    const edge = split+side*c.gap/2;
    const points = [[edge,0],[side*(top+c.relief),0],[side*(outside+c.relief),-high],
      [side*(outside+c.relief),-low],[side*(outside-c.relief),-low-c.relief],
      [side*(outside+low+bottom),bottom],[side*width/2,bottom],[side*width/2,roof],[edge,roof]];
    return side===1 ? points : points.reverse();
  });
}

export function clampSections(spec) {
  const halves = crossSections(spec);
  return guidedSections(spec,spec.tripart?.active ? steppedSections(spec,halves) : halves);
}

// With a single centered shaft there is no pitch constraint on another slot.
// Test the section below the top plane, including radial travel in the bore.
export function slotCheck(width,depth,shape='flat',c=closure) {
  if (!(width>0 && depth>0 && Number.isFinite(width+depth)) ||
      !['flat','round'].includes(shape) || (shape==='round' && Math.abs(2*depth-width)>1e-8))
    throw new Error('dimensions');
  const radius = c.bore/2;
  const halfChord = Math.sqrt(radius**2-c.z**2);
  // A semicircle centered on Z=0 has its worst radial clearance at the rim.
  const side = width/2-halfChord;
  const floor = depth-(radius-c.z);
  const engagement = c.diameter/2-c.z-(c.bore-c.diameter)/2;
  return {side,floor,engagement,fits:Math.min(side,floor,engagement)>=minFeature};
}

export function checkClosure(spec) {
  const c=spec.closure??closure;
  const seat = spec.drive?.seat??c.seat;
  const fits = spec.drive ?
    spec.drive.minOverlap>0 && spec.drive.depth>=hexHead.depth-1e-9 &&
      c.nutPocket>hexHead.flats && c.nutPocket<hexHead.cornersMin :
    c.length-c.thread<=2*seat && c.length>=2*seat+c.nutThickness &&
      spec.width/2-seat>=minFeature-1e-9 &&
      c.headPocket>c.head && c.nutPocket>c.nutFlats && c.nutPocket<c.nutCornersMin;
  return (!spec.tripart?.active || checkTripart(spec,c)) &&
    fits &&
    seat>outside+c.relief && spec.bottom>-toMM(section.clearance) &&
    c.z+Math.max(c.headPocket,c.nutPocket)/2<spec.top &&
    c.z-Math.max(c.headPocket,c.nutPocket)/2>spec.bottom &&
    Math.max(c.headPocket/2,c.nutPocket/Math.sqrt(3))<(spec.zones?.span??spec.length)/2 &&
    slotCheck(toMM(section.groove),toMM(section.depth),'flat',c).fits;
}

function readClamp(input,errors) {
  const values = {};
  const minimum=bodyMinimum(input);
  const activeBounds={...bounds,clampWidth:[minimum.width,bounds.clampWidth[1]],clampHeight:[minimum.height,bounds.clampHeight[1]]};
  for (const [field,[min,max]] of Object.entries(activeBounds)) {
    if (field==='split' && input.tripart?.active) {
      values.split = 0;
      continue;
    }
    const n = ticks(input[field]);
    if (n===null) errors.push({field,code:'decimal'});
    else if (n<Math.round(min*SCALE) || n>Math.round(max*SCALE))
      errors.push({field,code:'range',min,max});
    else values[field] = toMM(n);
  }
  const zones = resolveZones(input,errors);
  if (Object.keys(values).length!==4 || (input.zones?.enabled && !zones)) return;
  const {clampLength:length,clampWidth:width,clampHeight:height,split} = values;
  if (Object.hasOwn(input,'bolt') && (input.bolt!=='M3' || Object.hasOwn(input,'control'))) {
    errors.push({field:'control',code:'closureConflict'});
    return;
  }
  const hardware=closureFor(input);
  const result = {length,width,height,split,closure:hardware,bottom:hardware.bottom,top:height+hardware.bottom};
  if (input.vJoint && height<jointHeight-1e-9) errors.push({component:'clamp',field:'clampHeight',code:'jointHeight',min:jointHeight});
  if (input.secondBolt) {
    const issue={field:'secondBolt',component:'clamp'};
    if (!zones) errors.push({...issue,code:'secondZones'});
    if (input.control) errors.push({...issue,code:'secondControl'});
    const top=upperZ+Math.max(hardware.headPocket,hardware.nutPocket)/2+cover;
    if (result.top<top-1e-9) errors.push({...issue,code:'secondHeight',min:top-hardware.bottom});
  }
  if (zones) result.zones = zones;
  if (input.tripart) result.tripart = input.tripart;
  if (Object.hasOwn(input,'control')) {
    result.drive = resolveControl(input.control,width);
    if (!result.drive) errors.push({field:'clampWidth',code:'boltLength'});
  }
  if (!checkClosure(result)) errors.push({field:'clampWidth',code:'closureConflict'});
  return result;
}

// Clearance from a lateral base fastening to the footprint of the clamp.
// A strap reserves a vertical passage. For a screw use its head height only.
function blocksMount(cut,x,clamp) {
  const c=clamp.closure;
  if (cut.kind==='axial') return axesOf(clamp).some(u=>blocksPin(cut,x+u,c));
  if (clamp.drive && axesOf(clamp).some(u=>controlObstacle(clamp.drive,cut,x+u,c.z))) return true;
  const dy = Math.abs(cut.y)-clamp.width/2;
  let dx = Math.abs(cut.x-x)-clamp.length/2;
  // A vertical band outside the clamp may still cross a nut's service path.
  if (cut.headHeight===undefined) {
    if (hookConflict(clamp.hook,cut,x) || wallPath(clamp.wall,cut,x,clamp.top)) return true;
    if (!clamp.drive) {
      const radius = cut.y<0 ? c.head/2 : c.nutFlats/Math.sqrt(3);
      if (clamp.raised && Math.abs(cut.x-x-clamp.raised.x)-cut.dx-radius<minFeature-1e-9) return true;
      if (axesOf(clamp).some(u=>Math.abs(cut.x-x-u)-cut.dx-radius<minFeature-1e-9)) return true;
    }
    if (clamp.cuts?.some(p=>blocksApproach(p,cut,x))) return true;
  } else {
    const height = cut.headHeight-toMM(section.clearance);
    if (height<=clamp.bottom-minFeature) return false;
    if (clamp.zones && height<=zoneRules.relief-minFeature)
      dx = Math.min(...clamp.zones.pads.map(p=>Math.abs(cut.x-x-p.x)-clamp.zones.span/2));
  }
  if (!cut.head) return Math.max(dx-cut.dx,dy-cut.dy)<minFeature-1e-9;
  return Math.hypot(Math.max(dx,0),Math.max(dy,0))<cut.head+minFeature-1e-9;
}

function blocksExit(p,band,x) {
  return Math.sign(p.y)===Math.sign(band.y) &&
    Math.abs(x+p.x-band.x)-p.dx-band.dx<minFeature-1e-9 &&
    Math.abs(band.y)+band.dy>Math.abs(p.y)-p.dy-minFeature;
}

// Straps on the Rail need a clear vertical passage, including above the two
// upper faces. Other rail hardware stays below the clamp when admitted.
function blocksApproach(p,band,x) {
  if (p.flats) return blocksExit(p,band,x);
  return p.face && Math.abs(x+p.x-band.x)-p.dx-band.dx<minFeature-1e-9 &&
    Math.abs(p.y-band.y)-p.dy-band.dy<minFeature-1e-9;
}

function mountClearance(rail,clamp) {
  const extent = end=>rail.length/2+(end.kind==='free' ? end.length : end.kind==='stop' ? -minFeature : 0);
  const left = extent(rail.left),right = extent(rail.right);
  const pads = clamp.zones?.pads ?? [{lo:-clamp.length/2,hi:clamp.length/2}];
  const supported = (end,overhang)=>!end.smooth || end.kind!=='free' ||
    overhang<=rail.length/2+endRules.land+1e-9;
  return x=>clamp.length/2-x<=left+1e-9 && x+clamp.length/2<=right+1e-9 &&
    pads.every(p=>supported(rail.left,-x-p.lo) && supported(rail.right,x+p.hi)) &&
    !rail.cuts.some(p=>blocksMount(p,x,clamp));
}

function positions(rail,clamp) {
  const clear=mountClearance(rail,clamp);
  // The anchor fixes the phase. Every other lower axis must meet an actual slot.
  const choices = rail.centers.map((slot,index)=>clamp.zones || clamp.axes ?
    {x:Math.round((slot-anchorOf(clamp))*SCALE)/SCALE,index,slot} : {x:slot,index})
    .sort((a,b)=>Math.abs(a.x)-Math.abs(b.x)||a.x-b.x);
  return choices.filter(({x})=>clear(x) && axesOf(clamp).every(u=>rail.centers.some(v=>Math.abs(v-u-x)<1e-8)));
}

export function locate(rail,clamp) {
  return positions(rail,clamp)[0];
}

// A trial may retain unrelated diagnostics, never create new ones. Compare
// identities, including both ends of a collision (ids repeat across parts).
function issueKey(e) {
  return JSON.stringify([e.component,e.code,e.field,e.kind,e.block,e.id,e.otherBlock,e.otherId,e.min,e.max]);
}
function remainingIssue(before,after,related) {
  const prior=new Set(before.errors.map(issueKey));
  return after.errors.find(e=>related(e) || !prior.has(issueKey(e)));
}
const mounting=new Set(['noMount','mountBlocked','axialMount','stopClamp','handleAccess','armBlocked',
  'boltAccess','hookAccess','wallAccess']);
const axisCut=e=>e.code==='closureReserve' || (e.code==='centerFloor' && e.id!=null);
const axisIssue=e=>mounting.has(e.code) || axisCut(e) || ['closureConflict','boltLength',
  'boltPad','boltSpace','boltPitch','boltMotion','boltMismatch','secondZones','secondControl',
  'secondHeight'].includes(e.code) || e.field?.startsWith('boltX');

export function regenerateFastening(design) {
  const {clamp}=design;
  if (!clamp?.fastening?.centers) return {error:'checkInputs'};
  const candidate={...clamp,fastening:{...clamp.fastening,centers:null}};
  const next=resolveDesign({...design,clamp:candidate});
  if (!next.clamp?.cuts || (design.rail && !next.spec)) return {error:'checkInputs'};
  const issue=remainingIssue(resolveDesign(design),next,axisIssue);
  if (issue) return {error:mounting.has(issue.code) ? issue.code :
    axisCut(issue) ? 'repairCuts' : issue.code==='boltSpace' ? 'boltSpace' : 'boltFailed'};
  return {candidate};
}

// Check the complete assembly after the local search. In particular a
// different nominal mount can introduce a stop or a handle interference.
export function regenerateDesignBlock(design,part,key) {
  const draft=design[part];
  if (!draft?.blocks?.some(b=>b.id===key)) return {error:'checkInputs'};
  const related=e=>(e.component??'rail')===part && (e.block===key || e.otherBlock===key);
  const trial=layout(design,part,key);
  if (!trial.candidate) return trial;
  const next={...design,[part]:trial.candidate};
  const issue=remainingIssue(resolveDesign(design),resolveDesign(next),related);
  if (issue) return {error:mounting.has(issue.code)?'mountBlocked':'noSpace'};
  return trial;
}

export function changeDesignBlock(design,part,key,changes) {
  return changeGeneral(design[part],key,changes,(draft,id)=>
    regenerateDesignBlock({...design,[part]:draft},part,id));
}

export function changeDesignSupport(design,part,next) {
  // A viable alternate row can already have cleared the default row's cuts.
  const issues=part==='clamp' && next.blocks?.length ?
    resolveDesign({...design,clamp:next}).errors.filter(e=>e.component==='clamp') : undefined;
  return changeSupport(design[part],next,(draft,key)=>
    regenerateDesignBlock({...design,[part]:draft},part,key),issues);
}

// Search without the target block, preserving every other reservation.
function layout(design,part,key) {
  const draft = design[part];
  const rest = {...draft,blocks:draft.blocks.filter(b=>b.id!==key)};
  const {spec,clamp,auxiliaries} = resolveDesign({...design,[part]:rest});
  if ((design.rail && !spec) || (design.clamp && !clamp?.cuts)) return {error:'checkInputs'};
  const blocked = cut=>part==='rail' && auxiliaries.some(p=>blocksStop(cut,p));
  const local=(exclude)=>regeneration(draft,key,exclude,part==='clamp'?clamp?.axes:undefined);
  if (!spec || !clamp) return local(blocked);
  const central = part==='rail' && draft.blocks.find(b=>b.id===key)?.kind==='axial';
  const mounts = positions(spec,clamp).filter(mount=>!central ||
    !resolveStops(design,{spec,mount,clamp}).some(p=>p.code==='stopClamp'));
  const alternate=()=>{
    if(!central || !(clamp.axes?.length>1) || design.clamp.fastening?.centers!==null) return;
    const trial=regeneration(draft,key,blocked);
    if(trial.candidate && resolveDesign({...design,[part]:trial.candidate}).mount) return trial;
  };
  // An invalid manual pitch cannot supply a mount. Search with a temporary
  // automatic row, then validate the unchanged manual row in the caller.
  // The witness must itself admit the replacement, including control sweeps.
  if (!mounts.length && part==='rail' && clamp.axisErrors?.length && design.clamp.fastening?.centers) {
    const witness={...design,clamp:{...design.clamp,fastening:{...design.clamp.fastening,centers:null}}};
    const proposed=regenerateDesignBlock(witness,part,key);
    if (!proposed.candidate) return {error:'repairAxes'};
    const check=resolveDesign({...witness,rail:proposed.candidate});
    return check.mount && !check.errors.some(axisIssue) ? proposed : {error:'repairAxes'};
  }
  if (!mounts.length) return alternate()??{error:'mountBlocked'};
  // Prefer the best fastening layout, even when a different admissible
  // locator is needed. A manual group is replaced only on confirmation.
  let best,score = Infinity,left = Infinity;
  for (const {x} of mounts) {
    const proposal = local(cut=>part==='rail' ? blocked(cut) || blocksMount(cut,x,clamp) :
      spec.cuts.some(p=>p.headHeight===undefined && blocksApproach(cut,p,x)));
    if (proposal.error==='noSpace') continue;
    if (!central || !proposal.candidate) return proposal;
    const points = proposal.candidate.blocks.find(b=>b.id===key).items;
    const a=Number(points[0].x),b=Number(points.at(-1).x);
    const distance = points.length===1 ? Math.abs(a) : a-b;
    if (distance<score || (distance===score && a<left)) {
      left = a;
      best = proposal;
      score = distance;
    }
  }
  return best??alternate()??{error:'noSpace'};
}

export function regenerateHook(design) {
  const b=design.clamp?.hook;
  if (!b?.enabled || b.x===null) return;
  const candidate={...design,clamp:{...design.clamp,hook:{...b,x:null}}};
  if (attachmentRepair(design,candidate,'hook')) return candidate;
}

function attachmentRepair(design,candidate,prefix) {
  const next=resolveDesign(candidate);
  return next.clamp?.cuts && (!design.rail || next.mount) &&
    !remainingIssue(resolveDesign(design),next,e=>e.code.startsWith(prefix) ||
      e.field?.startsWith(prefix) || mounting.has(e.code));
}

export function regenerateBracket(design) {
  const b=design.clamp?.bracket;
  if (!b?.enabled || !b.through || !b.point) return;
  const candidate={...design,clamp:{...design.clamp,bracket:{...b,point:null}}};
  if (attachmentRepair(design,candidate,'wall')) return candidate;
}

export function resolveDesign(design) {
  const {rail,clamp} = design;
  if (!rail && !clamp) throw new Error('invalidFile');
  const resolved = rail ? resolveProject(rail) : {errors:[],warnings:[]};
  if (clamp) {
    resolved.clamp = readClamp(clamp,resolved.errors);
    let obj = resolveBlocks(clamp,resolved.clamp ? surface(clamp) : null);
    const local=obj.spec, stock=resolved.spec;
    if(local && clamp.fastening?.count>1 && clamp.fastening.centers===null &&
       (obj.errors.some(axisCut) || (stock && !locate(stock,{...resolved.clamp,...local})))) {
      const probe={...resolved.clamp,...local,axes:[]};
      const clear=stock?mountClearance(stock,probe):()=>true;
      const axes=alternateRow(clamp,local,stock,x=>axisClear(local,x),(origin,x)=>{
        probe.axes=[x];
        return clear(origin);
      });
      if(axes) {
        const alternative=resolveBlocks(clamp,{...local,axes});
        if(!remainingIssue(obj,alternative,axisCut)) obj=alternative;
      }
    }
    for (const key of ['errors','warnings']) resolved[key].push(...obj[key].map(issue=>
      ({...issue,component:'clamp',field:issue.field==='clampHeight'?issue.field:'obj-'+issue.field})));
    if (resolved.clamp && obj.spec) Object.assign(resolved.clamp,obj.spec);
    if(obj.spec?.axisErrors) resolved.errors.push(...obj.spec.axisErrors);
    if(resolved.clamp && !clamp.control) {
      const [min,max]=projections(resolved.clamp);
      if(min||max) resolved.warnings.push({field:'clampWidth',component:'clamp',code:'exposedHardware',min,max});
    }
    if (clamp.hook?.enabled) {
      const h=resolveHook(clamp,obj.spec,resolved.errors);
      if (h && !hookSupport(h,obj.spec,bevel))
        resolved.errors.push({component:'clamp',field:clamp.hook.x===null?'hookLength':'hookX',code:'hookSupport'});
    }
    if (clamp.bracket?.enabled) {
      resolveBracket(clamp,obj.spec,resolved.errors);
      const wall=obj.spec?.wall;
      if (wall && obj.spec.corners.some(c=>c.side<0) &&
          (obj.spec.length-wall.length)/2<bevel+minFeature-1e-9)
        resolved.errors.push({component:'clamp',field:'wallLength',code:'wallSupport'});
    }
    if (resolved.clamp?.drive?.key==='cam') {
      const over = washerFlight(resolved.clamp,c.z,bevel);
      if (over>0) resolved.warnings.push({field:'control',code:'washerOver',min:over});
    }
    if (resolved.spec && resolved.clamp) {
      resolved.mount = locate(resolved.spec,resolved.clamp);
      if (!resolved.mount) {
        const blocked = locate({...resolved.spec,cuts:[]},resolved.clamp);
        const drive = resolved.clamp.drive;
        const axial = blocked && locate({...resolved.spec,cuts:resolved.spec.cuts.filter(p=>p.kind!=='axial')},resolved.clamp);
        const offender=axial && resolved.spec.cuts.find(p=>p.kind==='axial' && blocksMount(p,axial.x,resolved.clamp));
        const cause = blocked && drive && axesOf(resolved.clamp).flatMap(u=>resolved.spec.cuts.map(p=>
          controlObstacle(drive,p,blocked.x+u,c.z))).find(Boolean);
        const hookBlocked=resolved.clamp.hook && locate(resolved.spec,{...resolved.clamp,hook:null});
        const wallBlocked=resolved.clamp.wall && locate(resolved.spec,{...resolved.clamp,wall:null});
        resolved.errors.push(hookBlocked ? {component:'clamp',field:'hookEnabled',code:'hookAccess'} :
          wallBlocked ? {component:'clamp',field:'wallEnabled',code:'wallAccess'} : offender ? {kind:'axial',block:offender.block,field:offender.block+'-datum',code:'axialMount'} : cause ? {component:'clamp',field:'control',code:cause} :
          blocked ? {field:'clampWidth',code:'mountBlocked'} :
          {field:'clampLength',code:'noMount'});
      }
    }
  }
  resolved.auxiliaries = resolveStops(design,resolved);
  for (const {id,code} of resolved.auxiliaries) {
    if (code) resolved.errors.push({component:'aux',field:id,code});
  }
  resolved.inventory = projectInventory(design,resolved.mount?.x);
  return resolved;
}

// The displayed indices are one-based. Evaluate each candidate against
// requested stops without moving the actual clamp or silently dropping a stop.
export function axialReport(design,resolved=resolveDesign(design),key) {
  const {spec,clamp} = resolved;
  if (!spec?.flatAxis || (design.clamp && !clamp)) return;
  const slots = test=>spec.centers.flatMap((x,i)=>test(x)?[i+1]:[]);
  const openings = spec.cuts.filter(p=>p.kind==='axial' && (!key||p.block===key)).map(p=>({
    id:p.id,touched:slots(x=>touchesGroove(p,x)),blocked:slots(x=>blocksPin(p,x,clamp?.closure??c)),
  }));
  const mounts = clamp && positions(spec,clamp).filter(mount=>
    !resolveStops(design,{spec,mount,clamp}).some(p=>p.code==='stopClamp'))
    .map(p=>p.index+1).sort((a,b)=>a-b);
  const stops = sides.map(side=>{
    const p = resolveStops(withStop(design,side,true),resolved).find(p=>p.side===side);
    return p.code ? [] : [p.index+1];
  });
  return {count:spec.centers.length,openings,mounts,stops};
}
