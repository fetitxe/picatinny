import {operationForm,explainLimit} from './operation-form.js';
import {patchBlock} from './fixings.js';
import { axialReport,resolveDesign } from './assembly.js';
import { alternatives,families,familyOf } from './proposal-options.js';
import {operationName,operationTarget} from './download-summary.js';
import { createBlock,faceKinds,usesPattern,variant,requested } from './fixing-catalog.js';
import { offer } from './availability.js';


// Compress adjacent one-based slot numbers for long Rails and small screens.
function numbers(list) {
  const ranges = [];
  for (let i=0;i<list.length;i++) {
    const start = list[i];
    while (list[i+1]===list[i]+1) i++;
    ranges.push(start===list[i]?start:start+'–'+list[i]);
  }
  return ranges.join(', ') || '—';
}

export function describeAxial(t,design,key) {
  const report = axialReport(design,undefined,key);
  if (!report?.openings.length) return t('checkInputs');
  const {count,openings,mounts,stops} = report;
  const block=design.rail.blocks.find(b=>b.kind==='axial' && (!key||b.id===key));
  const lines = [t(block.style??'counterbore')+' · '+block.metric+' · '+t('count')+' · '+count+'  (−X → +X)'];
  if (['holes','slots','nuts'].includes(block.style)) lines.push(t('boredOnly'));
  if(block.style==='nuts') lines.push(t('axisNut'));
  if(block.style==='inserts') lines.push(t('axisInsert'));
  if (block?.grid) lines.push(t('panel20')+' · X (mm) '+block.items.filter(i=>!i.removed).map(i=>i.x).join(' / '));
  for (const p of openings) lines.push(p.id.toUpperCase()+' · '+t('axialTouches')+' '+numbers(p.touched)+
    ' · '+t('axialBlocks').replace('{metric}',design.clamp?.bolt??'M4')+' '+numbers(p.blocked));
  if (mounts) lines.push(t('axialClamp')+' ('+mounts.length+') · '+numbers(mounts));
  lines.push(t('axialStops')+' · −X  '+numbers(stops[0])+'  /  +X  '+numbers(stops[1]));
  return lines.join('\n');
}

export function groupName(t,blocks,key) {
  const block = blocks?.find(b=>b.id===key);
  if (!block) return '';
  const label = b=>b.kind==='axial'?t('axialLine')+' · '+t(b.style??'counterbore'):b.target?t(b.kind)+' · '+t('centerBody'):usesPattern(b) ? (b.kind==='holes'?'':t(b.kind)+' · ')+t('amps') : t(variant(b));
  const same = blocks.filter(b=>label(block)===label(b))
    .sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
  return label(block)+(same.length>1?' #'+(same.indexOf(block)+1):'');
}

export function fixingPicker({project,prefix,el,t,fmt,displayed,node,button,add,preview}) {
  const parent=el('options'), part=prefix?'clamp':'rail';
  const notice=node('p',parent,'','proposal');
  notice.id=prefix+'proposalLabel';
  const fields=node('div',parent,undefined,'pair');
  let spec,proposal,previous,block,freeCount;
  function select(id) {
    const label=node('label',fields);
    node('span',label);
    const input=node('select',label);
    input.id=prefix+id;
    input.onchange=()=>render(spec);
    return input;
  }
  const family=select('family'), choice=select('variant');
  const form=operationForm({parent:fields,node,t,displayed,prefix,key:'new',
    onChange:changes=>{
      // AMPS fixes the proposal at four points. Preserve the user's free count
      // when leaving that pattern, including a direct switch to the centre.
      const fixed=usesPattern(block);
      if(!fixed) freeCount=block.count;
      block=patchBlock(block,changes);
      if(fixed && !usesPattern(block)) block.count=freeCount;
      render(spec);
    }});
  const reason=node('p',parent,'','hint');
  reason.id=prefix+'fixReason';
  reason.setAttribute('role','status');
  const report=node('p',parent,'','axial-report');
  report.id=prefix+'axialPreview';
  report.setAttribute('aria-live','polite');
  const review=button(parent,'fixField','',()=>document.getElementById(proposal.field)?.focus());
  const compare=button(parent,'alternatives','',showAlternatives);
  const list=node('div',parent,undefined,'fix-alternatives');
  list.id=prefix+'otherOptions';
  compare.setAttribute('aria-controls',list.id);
  const restore=button(parent,'restoreProposal','',()=>choose(saved.block,saved.freeCount,true));
  let saved;
  function choose(next,count,back=false) {
    saved=back?null:(saved??{block,freeCount});
    block=next;
    freeCount=count;
    family.value=familyOf(variant(next));
    render(spec,variant(next));
    choice.focus();
  }
  function description(b) {
    const target=prefix?(b.target?t('centerBody'):t(faceKinds.includes(b.kind)?'upperFace':'sideLane')):operationTarget(b,t);
    return target+' · '+operationName(b,t)+' × '+requested(b);
  }
  function showAlternatives() {
    list.hidden=!list.hidden;
    compare.setAttribute('aria-expanded',String(!list.hidden));
    if(list.hidden) return;
    const matches=alternatives(project(),part,block);
    list.replaceChildren();
    node('p',list,t(matches.length?'compareHint':'noneReady'),'hint').setAttribute('role','status');
    matches.forEach((b,i)=>{
      const change=button(list,'option-'+i,description(b),()=>choose(b,b.count));
      change.setAttribute('aria-label',t('otherChoice')+' · '+change.textContent);
    });
    if(!matches.length) {
      list.tabIndex=-1;
      list.focus();
    }
  }
  const actions=node('div',parent,undefined,'fix-actions');
  const inspect=button(actions,'previewFixing','',()=>{
    const selected=proposal;
    preview({...project(),[part]:selected.candidate},()=>{ saved=undefined; add(selected); },inspect);
  });
  const create=button(actions,'addFixing','',()=>{ saved=undefined; add(proposal); });
  for(const control of [inspect,create]) control.setAttribute('aria-describedby',notice.id+' '+reason.id+' '+report.id);
  function render(surface,selected) {
    spec=surface;
    list.hidden=true;
    list.replaceChildren();
    compare.setAttribute('aria-expanded','false');
    const language=document.documentElement.lang;
    const group=family.value||'fastener';
    if(previous!==language+group) {
      family.previousSibling.textContent=t('family');
      family.replaceChildren();
      for(const k of Object.keys(families)) node('option',family,t(k)).value=k;
      family.value=group;
      const before=choice.value;
      choice.previousSibling.textContent=t(group==='passage'?'preset':'variant');
      choice.replaceChildren();
      let side=choice;
      if(!prefix && group==='fastener') {
        const axis=node('optgroup',choice);
        axis.label=t('axialLine');
        node('option',axis,t('axial')).value='axial';
        side=node('optgroup',choice);
        side.label=t('axialSide');
      }
      for(const k of families[group]) node('option',side,t(k)).value=k;
      if(Array.from(choice.options).some(o=>o.value===before)) choice.value=before;
      else if(side!==choice && (project().rail.base!=='minimal'||project().rail.tube?.enabled)) choice.value=families[group][0];
      previous=language+group;
    }
    if(selected) choice.value=selected;
    const kind=choice.value;
    if(!block || variant(block)!==kind) {
      const fresh=createBlock(kind);
      if(fresh.metric && block?.metric) fresh.metric=block.metric;
      block=fresh;
    }
    notice.textContent=t('pendingGroup')+' '+description(block);
    form(block,spec);
    proposal=offer(project(),part,usesPattern(block)?{...block,id:'amps'}:block,spec);
    const {state,field,candidate}=proposal;
    const trial=candidate && {...project(),[part]:candidate};
    const resolved=state==='ready'?resolveDesign(trial):null;
    const conflict=!!resolved?.errors.length;
    report.hidden=kind!=='axial'||state!=='ready';
    report.textContent=report.hidden?'':describeAxial(t,trial,candidate.blocks.at(-1).id);
    parent.dataset.state=state;
    reason.hidden=state==='ready' && !conflict;
    review.hidden=!field;
    reason.textContent=conflict?t('trialConflict'):explainLimit(proposal,t,fmt);
    review.textContent=t('reviewSize');
    compare.textContent=t('alternatives');
    compare.hidden=!spec || state==='ready' || proposal.code==='groupLimit' || !!resolveDesign(project()).errors.length;
    restore.hidden=!saved;
    restore.textContent=saved?t('restoreChoice')+' · '+description(saved.block):'';
    inspect.textContent=t('previewFixing');
    inspect.disabled=state!=='ready'||conflict;
    create.textContent='+ '+t(state==='manual'?'manualAdd':'addFixing');
    create.disabled=!candidate;
  }
  return {render,reset:()=>{ saved=undefined; }};
}
