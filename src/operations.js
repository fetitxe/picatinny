import { closurePattern } from './fastening.js';
import { closureFor,raisedAxis } from './closure.js';
import { resolveHook } from './hook.js';
import { resolveBracket } from './bracket.js';
import { exitEdge } from './lugs.js';
import { axialSeat } from './axial.js';
import { section, toMM } from './reference.js';
import { ticks, minFeature, resolveRail } from './rail.js';
import { isBand, maxCount, screws, seats, strap } from './fixing-catalog.js';
import { faceShape, faceIssues, isFace } from './face-catalog.js';
import { resolveZones } from './zones.js';

export const protectedY = toMM(section.outside)/2;
export const clampBand = protectedY+.3;
export const bevel = .3;
export const currentSupport = draft=>({...draft,adjustment:draft.adjustment??null});
export const isClamp = d=>'clampLength' in d;
export const hasFinish = d=>d.finish==='auto' || (d.finish!=='plain' && Object.hasOwn(d,'adjustment'));
export const short = distance=>distance<minFeature-1e-9;

export function adjustment(draft) {
  const value = draft.adjustment==null?0:ticks(draft.adjustment);
  if (value==null || value < -2000 || value>4000) return {
    error:{field:'adjustment',code:value==null?'decimal':'range',min:-.2,max:.4},delta:0};
  return {delta:toMM(value)};
}

export function surface(draft) {
  const {delta,error} = adjustment(draft);
  if (error) return;
  if (!isClamp(draft)) {
    const {spec} = resolveRail(draft);
    return spec && {...spec,delta,band:protectedY,flatAxis:!spec.tube};
  }
  const dims = ['clampLength','clampWidth','clampHeight'].map(key=>ticks(draft[key]));
  if (!dims.every(n=>n>0)) return;
  const [length,width,thickness] = dims.map(toMM);
  const zones = resolveZones(draft);
  if (draft.zones?.enabled && !zones) return;
  const closure=closureFor(draft);
  const spec = {length,closure,vJoint:!!draft.vJoint,base:{min:-width/2,max:width/2,width,thickness},delta,band:clampBand,onClamp:true,
    ...(draft.control?{control:draft.control}:{}),
    ...(zones?{zones,raised:raisedAxis(draft,zones)}:{}),
    ...(draft.tripart?{tripart:draft.tripart}:{}),
    seam:draft.tripart?.active?0:toMM(ticks(draft.split)),halfGap:closure.gap/2,closureBand:closure.band,roof:thickness+closure.bottom};
  if(draft.fastening) {
    spec.axisErrors=[];
    spec.axes=closurePattern(draft,length,zones,spec.raised,spec.axisErrors);
  }
  const wall=resolveBracket(draft,spec);
  const hook=resolveHook(draft,spec);
  return {...spec,...(wall?{wall}:{}),...(hook?{hook}:{})};
}

export function footprint(block,angle,delta=0,upper=false) {
  const {kind,metric} = block;
  if (isFace(kind)) return faceShape(block,angle,upper);
  if (isBand(kind)) {
    const span = toMM(ticks(block.span)), gap = toMM(ticks(block.gap));
    const [dx,dy] = angle===0 ? [span/2,gap/2] : [gap/2,span/2];
    return {dx,dy};
  }
  const s = screws[metric], h = seats[metric];
  const radius = (s.diameter+delta)/2;
  const disk = (head,extra={})=>({radius,head,dx:head,dy:head,headHeight:0,...extra});
  switch (kind) {
    case 'axial': {
      // Axial inserts enter from the underside. A captive nut uses the
      // same service channel as a lateral fastening, opening towards +Y.
      if(block.style==='inserts') {
        const radius=h.hole/2;
        return disk(radius+h.wall,{style:block.style,blind:true,radius,depth:h.insert+1,rim:0});
      }
      if(block.style==='nuts') {
        const flats=h.flats+.2;
        return {style:block.style,radius,rim:radius,flats,dx:flats/2,dy:flats/Math.sqrt(3),
          depth:h.nutHeight+.2,headHeight:0,seat:0,exit:1};
      }
      if(block.style==='slots') {
        const travel=toMM(ticks(block.travel));
        return {style:block.style,travel,rim:radius,radius,dx:radius+travel/2,dy:radius,angle:0,headHeight:0,seat:0};
      }
      const seat = axialSeat(s,block.datum,metric,block.style,radius,h.sink);
      return disk(seat.rim,seat);
    }
    case 'slots': {
      const travel = toMM(ticks(block.travel)), r = s.head/2;
      return {radius,travel,angle,dx:r+(angle?0:travel/2),dy:r+(angle?travel/2:0),headHeight:s.headHeight};
    }
    case 'countersink': {
      const rim = (h.sink+.2)/2;
      return disk(rim,{rim,depth:rim-radius});
    }
    case 'counterbore': {
      const rim = (s.head+.4)/2;
      return disk(rim,{rim,depth:s.headHeight+.2});
    }
    case 'nuts': {
      const flats = h.flats+.2;
      return {radius,flats,dx:Math.max(s.head,flats)/2,dy:flats/Math.sqrt(3),
        depth:h.nutHeight+.2,headHeight:s.headHeight};
    }
    case 'inserts': {
      const radius=h.hole/2,depth=h.insert+1;
      const pocket=block.target==='center'?{target:'center',face:true,openings:[{x:0,y:0,radius,depth}]}:{};
      return disk(radius+h.wall,{radius,depth,blind:true,...pocket});
    }
    default: return disk(s.head/2,{headHeight:s.headHeight});
  }
}

function travelIssues({kind,travel},issues) {
  const n=ticks(travel);
  if(n===null || n<100 || n>1000000)
    issues.push({kind,field:kind+'-travel',code:n===null?'decimal':'range',min:.01,max:100});
}
export function dimensions(block,spec) {
  const {kind} = block;
  if (isFace(kind)) return faceIssues(block,spec);
  const issues = [];
  if (block.target && spec) {
    if (!spec.tripart?.active) issues.push({kind,field:kind+'-target',code:'centerOnly'});
    else if (spec.roof<seats[block.metric].insert+2-1e-9)
      issues.push({kind,field:'clampHeight',code:'centerFloor',min:seats[block.metric].insert+2-spec.closure.bottom});
  } else if (kind==='axial') {
    if (!Object.hasOwn(screws,block.metric) || !['floor','crest'].includes(block.datum) ||
        !Number.isInteger(block.count) || block.count<(block.grid?2:1) || block.count>maxCount)
      issues.push({kind,field:'axial-metric',code:'checkInputs'});
    if(block.style==='slots') travelIssues(block,issues);
    if(spec && block.style==='nuts') {
      const min=seats[block.metric].nutHeight+.2+2;
      if(spec.base.thickness<min-1e-9) issues.push({kind,field:'thickness',code:'seatDepth',min});
    }
    if(spec && block.style==='inserts') {
      const min=seats[block.metric].insert+2-toMM(section.clearance-section.depth);
      if(spec.base.thickness<min-1e-9) issues.push({kind,field:'thickness',code:'seatDepth',min});
    }
    if (spec && !spec.flatAxis) issues.push({kind,field:'axial-regenerate',code:'axialBase'});
  } else if (isBand(kind)) {
    const min = block.preset==='t50r' ? [strap.width,strap.thickness] : [0,0];
    for (const [key,index] of [['span',0],['gap',1]]) {
      const size = ticks(block[key]);
      if (size===null || short(toMM(size)-min[index]))
        issues.push({kind,field:kind+'-'+key,code:size===null?'decimal':'bandSize',min:min[index]+minFeature});
    }
    if (!issues.length && ticks(block.gap)>ticks(block.span))
      issues.push({kind,field:kind+'-gap',code:'bandOrder'});
  } else if (kind==='slots') {
    travelIssues(block,issues);
  } else if (spec) {
    const {depth} = footprint(block,0,spec.delta);
    const min = depth+(kind==='nuts'?2:minFeature);
    if (depth && spec.base.thickness<min-1e-9)
      issues.push({kind,field:kind+'-metric',code:'seatDepth',
        min:spec.tube?Math.ceil((min-spec.tube.sag-1e-9)*10000)/10000:min});
  }
  return issues;
}

// The access path is open only at the nearest exterior side. Keep its full
// projected rectangle clear, including the part between the nut and the edge.
export function reserve(spec,cut) {
  if (!cut.flats) return cut;
  const edge = exitEdge(spec.base,cut) ?? (cut.y>0 ? spec.base.max : spec.base.min);
  const tip = cut.y-(cut.exit??Math.sign(cut.y))*cut.dy;
  return {...cut,y:(edge+tip)/2,dy:Math.abs(edge-tip)/2};
}

export function corners(spec,enabled) {
  if (!enabled || spec.base.pads || spec.tube?.pads) return [];
  const {base,length,cuts} = spec;
  const result = [];
  for (const side of [-1,1]) for (const sign of [-1,1]) {
    const y = side<0?base.min:base.max;
    if (!spec.onClamp && short(Math.abs(y)-toMM(section.neck)/2-bevel)) continue;
    const x = sign*length/2;
    const blocked = cuts.some(c=>{
      const r = reserve(spec,c);
      return short(Math.abs(x-r.x)-r.dx-bevel) && short(Math.abs(y-r.y)-r.dy-bevel);
    });
    if (!blocked) result.push({x,y,side,sign});
  }
  return result;
}
