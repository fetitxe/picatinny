import { axialReport } from './assembly.js';
import { circular,createBlock,faceKinds,maxCount,rotates,screws,usesPattern,variant } from './fixing-catalog.js';
import { offer } from './availability.js';

const families = Object.freeze({fastener:[...circular,'slots'],passage:['ties','straps'],recess:faceKinds});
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

export function describeAxial(t,design) {
  const report = axialReport(design);
  if (!report?.openings.length) return t('checkInputs');
  const {count,openings,mounts,stops} = report;
  const block=design.rail.blocks.find(b=>b.kind==='axial');
  const lines = [t('count')+' · '+count+'  (−X → +X)'];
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
  const label = b=>b.target?t(b.kind)+' · '+t('centerBody'):usesPattern(b) ? (b.kind==='holes'?'':t(b.kind)+' · ')+t('amps') : t(variant(b));
  const same = blocks.filter(b=>label(block)===label(b))
    .sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
  return label(block)+(same.length>1?' #'+(same.indexOf(block)+1):'');
}

export function fixingPicker({project,prefix,el,t,fmt,displayed,node,button,add}) {
  const parent = el('options'), part = prefix?'clamp':'rail';
  const fields = node('div',parent,undefined,'pair');
  const controls = [];
  let spec,proposal,previous,option;
  function select(id,title) {
    const label = node('label',fields);
    const caption = node('span',label);
    const input = node('select',label);
    input.id = prefix+id;
    controls.push({input,caption,title});
    input.onchange = ()=>render(spec);
    return input;
  }
  const family = select('family','family');
  const choice = select('variant','variant');
  const metric = select('new-metric','metric');
  const layout = select('new-pattern','fixLayout');
  const angle = select('new-angle','angle');
  const count = select('new-count','quantity');
  const target = select('new-target','insertTarget');
  const grid = select('new-grid','fixLayout');
  const datum = select('new-datum','axialDatum');
  const sizes = ['span','gap','travel'].map(key=>{
    const label = node('label',fields);
    const caption = node('span',label);
    const wrap = node('span',label,undefined,'input');
    const input = node('input',wrap);
    input.id = prefix+'new-'+key;
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.oninput = ()=>render(spec);
    input.onblur = ()=>{ input.value = displayed(input.value); };
    node('small',wrap,'mm');
    return {key,label,caption,input};
  });
  function options(input,list,initial=list[0]) {
    const value = input.value;
    input.replaceChildren();
    for (const k of list) {
      const text = input===metric||input===count?k:input===angle?k+'°':t(k==='center'?'centerBody':k);
      node('option',input,text).value = k;
    }
    input.value = list.includes(value)?value:initial;
  }
  const reason = node('p',parent,'','hint');
  reason.id = prefix+'fixReason';
  reason.setAttribute('role','status');
  const report = node('p',parent,'','axial-report');
  report.id = prefix+'axialPreview';
  report.setAttribute('aria-live','polite');
  const review = button(parent,'fixField','',()=>document.getElementById(proposal.field).focus());
  const create = button(parent,'addFixing','',()=>add(proposal));
  create.setAttribute('aria-describedby',reason.id+' '+report.id);
  function render(surface) {
    spec = surface;
    const language = document.documentElement.lang;
    const signature = [language,...controls.map(c=>c.input.value)].join('/');
    if (signature!==previous) {
      options(family,Object.keys(families));
      const list = families[family.value];
      options(choice,!prefix && family.value==='fastener'?[...list,'axial']:list);
      const axial = choice.value==='axial';
      options(metric,axial?['M3','M4']:Object.keys(screws),'M4');
      options(target,['sideLane','center']);
      options(grid,['byCountPattern','panel20']);
      grid.parentElement.hidden=!axial;
      options(datum,['floor','crest']);
      datum.parentElement.hidden = !axial;
      options(layout,['byCountPattern','amps']);
      options(angle,['0','90']);
      const panel=axial && grid.value==='panel20';
      options(count,Array.from({length:panel?maxCount-1:axial?2:maxCount},(_,i)=>String(i+(panel?2:1))));
      for (const {caption,title} of controls) caption.textContent = t(title);
      if (family.value==='passage') choice.previousSibling.textContent = t('preset');
      previous = [language,...controls.map(c=>c.input.value)].join('/');
    }
    const kind = choice.value;
    const insert=prefix && kind==='inserts';
    target.parentElement.hidden=!insert;
    target.options[1].disabled=!surface?.tripart?.active;
    const central=insert && target.value==='center';
    const pattern = !central && circular.includes(kind) && layout.value==='amps';
    const b = pattern ? {...createBlock('amps'),kind} : createBlock(kind);
    metric.parentElement.hidden = !b.metric;
    layout.parentElement.hidden = central || !circular.includes(kind);
    if (central) b.target='center';
    angle.parentElement.hidden = !rotates(kind)&&!pattern;
    count.parentElement.hidden = pattern;
    if (option!==kind) {
      count.value = kind==='axial' && grid.value==='panel20'?'2':String(createBlock(kind).count);
      for (const {key,input} of sizes) input.value = displayed(b[key]??'');
      option = kind;
    }
    for (const {key,label,caption,input} of sizes) {
      label.hidden = !(key in b);
      if (label.hidden) continue;
      caption.textContent = t(kind==='tape'?'tapeSpan':key);
      if (document.activeElement!==input) input.value = displayed(input.value);
      b[key] = input.value;
    }
    if (!pattern) b.count = Number(count.value);
    if (b.datum && grid.value==='panel20') b.grid=20;
    if (b.datum) b.datum = datum.value;
    if (b.metric) b.metric = metric.value;
    if ('angle' in b) b.angle = Number(angle.value);
    proposal = offer(project(),part,b,spec);
    const {state,code,field,min} = proposal;
    report.hidden = kind!=='axial' || state!=='ready';
    report.textContent = report.hidden?'':describeAxial(t,{...project(),rail:proposal.candidate});
    parent.dataset.state = state;
    reason.hidden = state==='ready';
    review.hidden = !field;
    if (field) {
      const name = field.startsWith('lug-') ?
        t(field.includes('negative')?'lugNegative':'lugPositive')+' · '+t(field.endsWith('span')?'lugSpan':'lugReach') : t(field);
      reason.textContent = t('minimumFor').replace('{field}',name).replace('{min}',fmt(min));
      review.textContent = t('reviewSize');
    } else reason.textContent = code?t(code).replace('{min}',fmt(min)).replace('{max}',fmt(proposal.max)):'';
    create.textContent = '+ '+t(state==='manual'?'manualAdd':'addFixing');
    create.disabled = !proposal.candidate;
  }
  return render;
}
