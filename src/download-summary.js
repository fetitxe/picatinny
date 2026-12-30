import {variant,usesPattern} from './fixing-catalog.js';
import {isFace} from './face-catalog.js';
import {faceSide} from './tripart.js';
import {axesOf} from './fastening.js';

// Use the resolved cuts, including the same partition as halfSurface.
// A catalogue point can represent several openings (e.g. pinlock).
export function operationName(b,t) {
  const name=t(b.kind==='axial'?b.style??'counterbore':variant(b));
  const size=b.metric || (b.gap?b.span+' × '+b.gap+' mm':'');
  return [name,size,b.grid?t('panel20'):usesPattern(b)?t('amps'):'',
    b.kind==='axial' && (b.style??'counterbore')==='counterbore'?t(b.datum):'',
    b.travel?b.travel+' mm':''].filter(Boolean).join(' · ');
}

export function operationTarget(b,t) {
  return t(b.kind==='axial'?'axialLine':b.target==='center'?'centerBody':
    isFace(b.kind)?'lowerFace':'sideLane');
}

export function partOperations(part,design,resolution,t,proposal) {
  const {owner,side}=part,rail=owner==='rail';
  const spec=rail?resolution.spec:resolution.clamp;
  const cuts=spec.cuts.filter(c=>rail || faceSide(spec,c.y)===side);
  const names=[];
  for(const b of design[owner].blocks??[]) {
    if(proposal && b!==proposal) continue;
    const n=cuts.filter(c=>c.block===b.id).length;
    if(n) names.push((rail?operationTarget(b,t)+' · ':'')+operationName(b,t)+' × '+n);
  }
  return names;
}

export function downloadSummary(design,resolution,t,proposal) {
  const entries=resolution.inventory.parts;
  const byPart=new Map();
  if (resolution.errors.length) return {total:t('draftOnly'),byPart};
  for (const part of entries) {
    const {id,owner,side,label}=part;
    const d=design[owner], spec=owner==='rail'?resolution.spec:resolution.clamp;
    const details=[t(label)];
    if (['body','half','jaw','center'].includes(part.role)) {
      const rail=owner==='rail';
      const ops=partOperations(part,design,resolution,t,proposal);
      details.push(...ops);
      const count=ops.length;
      if(proposal) {
        if(count) byPart.set(id,details.join(' · '));
        continue;
      }
      if (!count && !(rail && (d.tube?.band || d.tube?.loops?.enabled))) details.push(t('bare')+' × 0');
      if(!rail) {
        const bolts=axesOf(spec).length+Number(!!spec.raised);
        const control=d.control?t(d.control==='knob'?'handKnob':'quickCam'):(d.bolt??'M4');
        details.push(t('shortClosure')+' · '+control+' × '+bolts);
        if(side===-1 && d.hook?.enabled) details.push(t('hookTitle'));
        if(side===-1 && d.bracket?.enabled) details.push(t('wallTitle'));
      } else if(d.tube?.enabled) {
        if(d.tube.band) details.push(t('tubeBand'));
        if(d.tube.loops?.enabled) details.push(t('tubeLoops')+' × '+d.tube.loops.count);
      }
    }
    if(!proposal) byPart.set(id,details.join(' · '));
  }
  return {total:[...byPart.values()].join(' / '),byPart};
}
