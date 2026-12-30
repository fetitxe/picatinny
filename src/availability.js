import { panelMinimum } from './panel.js';
import { isBand,maxBlocks, pattern, usesPattern, identify } from './fixing-catalog.js';
import { coreHalf } from './lugs.js';
import { minFeature } from './reference.js';
import { shoulder } from './tripart.js';
import { dimensions, footprint, surface } from './operations.js';
import { regenerateDesignBlock } from './assembly.js';

const disabled = code=>({state:'disabled',code});
const dimension = (field,min)=>({state:'dimension',field,min:Math.ceil((min-1e-9)*10000)/10000});
const less = (a,b)=>a<b-1e-9;

// Only a necessary condition may disable a free layout. A bounded search
// cannot prove that manual placement is impossible.
function clearance(draft,spec,block) {
  if (block.target==='center') {
    if (!spec.tripart?.active) return disabled('centerOnly');
    const min=2*block.count*footprint(block).dx+(block.count+1)*minFeature;
    if (less(spec.length,min)) return dimension('clampLength',min);
    const issue=dimensions(block,spec)[0];
    if (issue) return dimension('clampHeight',issue.min);
    return;
  }
  const {base,band,onClamp,tube,tripart,seam,halfGap} = spec;
  const {dx,dy,face,blind} = footprint(block,block.angle,spec.delta,onClamp);
  const x = dx+minFeature, y = dy+minFeature;
  const fixed = usesPattern(block);
  const [px,py] = fixed ? pattern(block.angle)[0].map(Math.abs) : [0,0];
  const inner = Math.max(face?0:band,tube?(blind&&!face?tube.half:tube.r):0);
  if (draft.base==='minimal' && !base.pads) {
    if (!face) return disabled('needWings');
    if (tube && less(base.max,inner+2*y)) return disabled('needFlat');
    if (less(base.width,2*y)) return disabled('faceWidth');
  }
  if (fixed && less(py,inner+y)) return disabled('patternStrip');
  if (less(spec.length,2*(px+x))) return dimension(onClamp?'clampLength':'length',2*(px+x));
  if (spec.zones && !face && !isBand(block.kind) && less(spec.zones.span,2*x)) return dimension('zoneSpan',2*x);
  if (face && onClamp) {
    const stepped = tripart?.active;
    const inset = stepped ? shoulder.upper : halfGap-Math.abs(seam);
    if ((!stepped || less(shoulder.neck,y)) && less(base.max,inset+2*y))
      return dimension('clampWidth',2*(inset+2*y));
  } else if (face && !tube) {
    if (less(base.width,2*y)) {
      if (base.pads) return disabled('faceWidth');
      return draft.independent ? dimension('positive',2*y+base.min-coreHalf) : dimension('width',2*y);
    }
  } else {
    const need = fixed ? py+y : inner+2*y;
    if (base.pads && (draft.lugs?.expanded || base.stepped)) {
      // The strip can carry a whole reservation, or only part of it.
      // Let the exact corner and opening checks decide X availability.
      const wings = [
        {key:'negative',inner:-base.strip.min,outer:-base.min},
        {key:'positive',inner:base.strip.max,outer:base.max},
      ];
      if (less((fixed?Math.min:Math.max)(...wings.map(w=>w.outer)),need)) {
        if(base.stepped) return disabled('needWings');
        const wing = fixed ? wings.find(w=>less(w.outer,need)) :
          wings.filter(w=>draft.lugs[w.key].enabled).sort((a,b)=>b.outer-a.outer)[0];
        if (draft.lugs[wing.key].enabled) return dimension('lug-'+wing.key+'-reach',need-wing.inner);
        return draft.independent ? dimension(wing.key,need-coreHalf) : dimension('width',2*need);
      }
    } else if (base.pads) {
      const pads = base.pads.filter(p=>!less(p.length,2*x));
      const sides = new Set(base.pads.map(p=>p.side));
      if (fixed && sides.size<2) return disabled('patternSides');
      if (!base.pads.length) return disabled('checkInputs');
      const fit = p=>!less(coreHalf+p.reach,need);
      for (const sign of sides) {
        const side = sign<0?'negative':'positive';
        if (!pads.some(p=>!fixed || p.side===sign)) return dimension('lug-'+side+'-span',2*x);
        if (!pads.some(p=>(!fixed || p.side===sign) && fit(p))) {
          const chosen = fixed ? side : pads[0].side<0?'negative':'positive';
          return dimension('lug-'+chosen+'-reach',need-coreHalf);
        }
      }
    } else if (less((fixed?Math.min:Math.max)(-base.min,base.max),need)) {
      if (!draft.independent) return dimension(onClamp?'clampWidth':'width',2*need);
      const negative = fixed ? -base.min<base.max : -base.min>base.max;
      return dimension(negative?'negative':'positive',need-coreHalf);
    }
  }
  const issue = dimensions(block,spec)[0];
  if (issue) return issue.min==null ? disabled('checkInputs') :
    dimension(onClamp?'clampHeight':'thickness',issue.min);
}

export function operationLimit(draft,spec,block) {
  if (!spec) return disabled('checkInputs');
  const issue = dimensions(block)[0];
  if (issue) return {state:'disabled',...issue,field:null};
  if (block.kind==='axial') {
    if (!spec.flatAxis) return disabled('axialBase');
    const {dx}=footprint(block,0,spec.delta);
    const depth=dimensions(block,spec)[0];
    if(depth) return dimension('thickness',depth.min);
    const span = block.grid ? panelMinimum(dx,block.count) : block.count*(2*dx+minFeature)+minFeature;
    if (less(spec.length,span)) return dimension('length',span);
  }
  if(block.kind!=='axial') return clearance(draft,spec,block);
}

export function offer(design,part,block,spec=surface(design[part])) {
  const draft = design[part], blocks = draft.blocks??[];
  if (blocks.length>=maxBlocks) return disabled('groupLimit');
  const limit=operationLimit(draft,spec,block);
  if (limit) return limit;
  const fresh = identify(block,blocks);
  const next = {...draft,blocks:[...blocks,fresh]};
  const {candidate,error} = regenerateDesignBlock({...design,[part]:next},part,fresh.id);
  if (candidate) return {state:'ready',candidate};
  if (error==='noSpace' && block.grid) return disabled('panelSpace');
  if (error==='noSpace' && !usesPattern(block)) return {state:'manual',candidate:next,code:'manualOffer'};
  return disabled(error==='noSpace'?'patternReserved':error);
}
