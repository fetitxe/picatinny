import {partOperations,operationName} from './download-summary.js';
import {isBand} from './fixing-catalog.js';
import {axesOf} from './fastening.js';
import {bridgeFloor} from './tube.js';
import {ticks,toMM} from './reference.js';
import {m4} from './closure.js';
import {stepPlan} from './step-file.js';

// Count each resolved installation once, irrespective of how many solids it crosses.
// A project with incomplete dimensions can still list the requested physical parts.
export function assemblySheet(design,r,t,fmt) {
  const {inventory,spec,clamp,mount}=r;
  const draft=r.errors.length>0;
  const files=draft?[]:stepPlan(inventory,inventory.scope,'step').parts;
  const groups=[];
  for(const [i,p] of inventory.parts.entries()){
    let group=groups.find(g=>g.owner===p.owner);
    if(!group) groups.push(group={owner:p.owner,parts:[]});
    const details=[t(p.label)];
    if(!draft && ['body','half','jaw','center'].includes(p.role))
      details.push(...partOperations(p,design,r,t));
    if(!draft && p.role==='body'){
      details.push(t('total')+' '+fmt(spec.total)+' mm',t('count')+' × '+spec.centers.length);
      if(spec.tube) details.push(t('tubeEnabled'));
    }
    if(!draft && p.owner==='clamp' && p.role!=='lid'){
      if(p.side===-1){
        if(clamp.wall) details.push(t('wallTitle'));
        if(clamp.hook) details.push(t('hookTitle'));
      }
      if(group.parts.length===0) group.size=t('clampBody')+' · X × Y × Z · '+
        [clamp.length,clamp.width,clamp.height].map(n=>fmt(n)).join(' × ')+' mm';
    }
    group.parts.push({id:p.id,name:details.join(' · '),
      files:draft?[]:[p.filename,files[i].filename]});
  }
  const supplies=[],references=[],steps=[],checks=new Set();
  const sheet={groups,draft,count:inventory.parts.length,supplies,references,steps,checks};
  if(draft) return sheet;

  const add=(owner,count,text)=>supplies.push({owner,count,text});
  const mm=n=>fmt(n)+' mm';
  const position=x=>'X = '+mm(x);
  const pair=c=>t('kitScrew')+' '+c.metric+' × '+c.length+' + '+t('kitNut')+' '+c.metric;
  let prepare=false;
  for(const owner of ['rail','clamp']){
    for(const b of design[owner]?.blocks??[]){
      const cuts=(owner==='rail'?spec:clamp).cuts.filter(c=>c.block===b.id);
      if(!cuts.length) continue;
      const kind=b.kind==='axial'?b.style??'counterbore':b.kind;
      if(kind==='inserts'||kind==='nuts') prepare=true;
      if(kind==='pinlock'){
        steps.push(t(owner==='rail'?'lowerFace':'upperFace')+' · '+cuts.length+' × '+t('pinlock')+' · '+
          t(b.mode==='manual'?'customReceiver':'machineReceiver'));
        checks.add(t('kitThread'));
      }else if(kind==='magnet'||kind==='tape'){
        add(owner,cuts.length,t(kind)+' '+(kind==='magnet'?'Ø10 × 3 mm':'12 × '+mm(toMM(ticks(b.span)))));
        checks.add(t(kind==='magnet'?'magnetHint':'tapeHint'));
      }else if(isBand(kind)){
        // Two passages can also take a single strap. Count openings, not straps.
        add(owner,cuts.length,t('kitPass')+' · '+operationName(b,t));
        checks.add(t('kitReturn'));
      }else{
        const extra=kind==='inserts'?' + '+t('kitInsert')+' '+b.metric:
          kind==='nuts'?' + '+t('kitNut')+' '+b.metric:'';
        add(owner,cuts.length,t('kitScrew')+' '+b.metric+extra+' · '+operationName(b,t));
        checks.add(t('kitLength'));
        if(kind==='inserts') checks.add(t(b.kind==='axial'?'kitUnder':'kitAbove'));
        if(kind==='nuts') checks.add(t(b.kind==='axial'?'kitY':'kitSide'));
      }
    }
  }
  if(prepare) steps.push(t('kitPrepare'));
  if(spec){
    const tube=spec.tube;
    if(tube){
      references.push(t('tubeDiameter')+' · '+mm(tube.diameter)+' · X');
      if(tube.loops?.length){
        add('rail',tube.loops.length,t('ties')+' · '+t('tubeSpan')+' '+mm(2*tube.loops[0].dx)+' · '+
          t('tubeGap')+' '+mm(2*tube.loops[0].dz));
        steps.push(t('loopGuide'));
      }
      if(tube.band){
        add('rail',2,t('kitScrew')+' M4 + '+t('kitNut')+' M4 · '+t('tubeBridge'));
        steps.push(t('tubeBridge')+' · '+position(tube.x)+' · '+t('tubeBolts').replace('{y}',fmt(tube.y))
          .replace('{d}',fmt(tube.min+tube.diameter+bridgeFloor))+' '+t('kitBridge'));
        checks.add(t('kitLength'));
      }
    }
    if(design.rail.blocks?.some(b=>spec.cuts.some(c=>c.block===b.id))) steps.push(t('kitBase'));
    if(!tube && !design.rail.blocks?.length) steps.push(t('kitRail'));
  }
  if(clamp){
    const {closure,drive,raised,wall,hook}=clamp;
    const axes=axesOf(clamp).map(x=>x+(mount?.x??0));
    const slots=spec?axes.map(x=>spec.centers.findIndex(v=>Math.abs(v-x)<1e-8)+1):[];
    const n=axes.length+Number(!!raised);
    const kit=drive?'M4 × '+drive.length+' DIN 933 + '+(drive.key==='cam'?
      'GN 927-44-M4-A-B + '+t('kitWasher')+' '+fmt(4.3)+' × 16 × '+fmt(1.5)+' mm':'DIN 466 M4'):pair(closure);
    add('clamp',n,kit+' · '+t('shortClosure'));
    steps.push((clamp.tripart?.active?t('kitThree'):t('kitTwo'))+' '+
      (mount?t('kitCentre')+' '+position(mount.x)+'. ':t('kitAlone')+' ')+
      (slots.length?t('boltSlots')+' '+slots.join(', ')+' · ':'')+'X = '+axes.map(x=>fmt(x)).join(' / ')+' mm.');
    if(raised) steps.push(t('kitHigh')+' · '+position(raised.x+(mount?.x??0))+' · Z = '+mm(raised.z));
    steps.push(drive?t('kitDrive')+' '+t(drive.key==='cam'?'camInfo':'knobInfo'):t('kitStandard'));
    if(drive) references.push(t(drive.key==='cam'?'quickCam':'handKnob')+' · '+t('kitTravel'));
    if(wall?.hole){
      add('clamp',1,t('kitScrew')+' M4 · '+t('wallTitle'));
      checks.add(t('kitLength'));
      references.push(t('kitPost'));
    }
    if(hook) references.push(t('kitCable')+' Ø'+mm(hook.diameter)+' · X');
  }
  if(r.auxiliaries.length){
    add('aux',r.auxiliaries.length,pair(m4)+' · '+t('slidingStop'));
    steps.push(r.auxiliaries.map(a=>t(a.id)+' · '+t('stopSlot').replace('{n}',a.index+1)
      .replace('{x}',fmt(a.x))).join(' / ')+'. '+t('stopInstructions'));
  }
  if(design.clamp?.blocks?.some(b=>clamp.cuts.some(c=>c.block===b.id))) steps.push(t('kitObject'));
  if(clamp?.wall?.hole) steps.push(t('wallGuide'));
  if(clamp?.hook){
    steps.push(t('hookGuide'));
    if(design.clamp.hook.lid) steps.push(t('lidInfo'));
  }
  return sheet;
}
