import {editNavigation,goTo,describeDownload} from './edit-navigation.js';
import { fasteningEditor } from './fastening-editor.js';
import { axesOf } from './fastening.js';
import { sheetDialog } from './sheet-dialog.js';
import { downloadSummary } from './download-summary.js';
import { groupName } from './fixing-picker.js';
import { languageFor,localizePage,languageNavigation } from './site.js';
import { version } from '../package.json';
import { createRunner } from './runner.js';
import { createViewer } from './viewer.js';
import { exportInventory } from './exports.js';
import { checkModel, selectParts } from './inventory.js';
import { stepPanel } from './step-panel.js';
import { partsPanel } from './parts-panel.js';
import { inspectionTools } from './inspection.js';
import { libraryDialog } from './library-dialog.js';
import { labels } from './rail-strings.js';
import { endRules } from './ends.js';
import { blank, editBody, limits } from './rail.js';
import { switchLayout } from './fixings.js';
import { changeDesignSupport, defaultClamp, resolveDesign, splitLimit, clampSections } from './assembly.js';
import { bodiesFor } from './inventory.js';
import { fixingEditor } from './fixing-editor.js';
import { ticks, toMM, section } from './reference.js';
import { currentSupport, hasFinish } from './operations.js';
import { serializeDesign, readDesign, canSaveDesign, newDesign, duplicateDesign, restoreDefaults } from './project.js';
import { drawLayout } from './diagram.js';
import { metrics } from './metrics.js';
import { sides, withStop } from './auxiliary.js';
import { defaultLugs } from './lugs.js';
import { lugEditor } from './lug-editor.js';
import { tubeEditor } from './tube-editor.js';
import { activeAttachment,chooseAttachment } from './appendage.js';
import { hookEditor } from './hook-editor.js';
import { bracketEditor } from './bracket-editor.js';
import { zoneEditor } from './zone-editor.js';
import { selectControl,nameOf } from './controls.js';

const el = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('[data-view]')];
el('release').textContent = version;
const langKey = 'picatinny.language';
let lang = languageFor(location.pathname), viewer, unavailable = false, dirty = false, design = newDesign(), original, context = 'rail';
let proposal, taskSession;
let bodyStart, result = {status:'pending'}, resolution, timer, fileRequest = 0, notice = '';
const t = key => labels[lang][key];
const telemetry = metrics(()=>lang);
const projectName = ()=>resolution.inventory.scope;
const fmt = (n,decimals=5) => new Intl.NumberFormat(lang,{ maximumFractionDigits:decimals, useGrouping:false }).format(n);
const mm = n => fmt(n)+' mm';
const displayed = value => lang === 'es' ? value.replace('.',',') : value.replace(',','.');
const pressed = name => buttons.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.view===name)));

function measure(key) {
  return '<label><span data-text="'+key+'"></span><span class="input"><input id="'+key+
    '" inputmode="decimal"><small>mm</small></span></label>';
}
el('ends').innerHTML = sides.map(k =>
  '<label><span data-text="'+k+'"></span><select id="'+k+'">'+
  ['none','free','stop'].map(kind=>'<option value="'+kind+'" data-text="'+kind+'"></option>').join('')+
  '</select></label>').join('')+
  sides.map(k=>'<label><span data-text="'+k+'Profile"></span><select id="'+k+'Profile">'+
    '<option value="smooth" data-text="smooth"></option><option value="straight" data-text="straight"></option></select></label>').join('')+
  ['Length','Rise'].flatMap(suffix => sides.map(k=>measure(k+suffix))).join('');
el('baseFields').innerHTML = ['width','thickness','negative','positive'].map(measure).join('');
const inputs = [...el('railPanel').querySelectorAll('input[inputmode]')];
const presentTube = tubeEditor({current:()=>design.rail,update:updateSupport,t,fmt,displayed,measure});
const parts = partsPanel({viewer:()=>viewer,download:downloadScope,t});
const showSheet=sheetDialog({t,fmt,version});
const step = stepPanel({t,parts,download,current:()=>({design,plan:resolution.inventory,
  ok:!proposal && !unavailable && result.status==='ready' && result.mode===design && runner.current()===result})});
const inspection = inspectionTools({viewer:()=>viewer,t,format:n=>fmt(n,4),showAll:parts.showAll});
const library = libraryDialog({t,download,open:openProject,current:()=>design,onShow:()=>{ fileRequest++; },
  tryTask,focusTask:()=>goTo(el('taskSession'))});
const changeRail = (rail,edited=true,delay=0)=>update({...design,rail},edited,delay);
const lugs = lugEditor({current:()=>design.rail,length:()=>resolution.plan.length,update:updateSupport,t,displayed});
const fixings = fixingEditor({ editSupport, preview:previewGroup, project:()=>design,current:()=>design.rail,update:changeRail,t,fmt,displayed,
  resetExample:example=>{
    if (!dirty || confirm(t('discard'))) {
      fixings.reset();
      changeRail(hasFinish(design.rail)?currentSupport(example):example);
      pressed(viewer?.frame('iso'));
    }
  },
});

const changeClamp = (clamp,edited=true,delay=0)=>update({...design,clamp},edited,delay);
const renderFastening=fasteningEditor({project:()=>design,change:changeClamp,fmt,t,displayed});
const renderHook = hookEditor({current:()=>design,update:changeClamp,t,displayed,measure,fmt});
const renderBracket = bracketEditor({current:()=>design,update:changeClamp,t,displayed,measure});
const zones = zoneEditor({current:()=>design.clamp,update:changeClamp,t,fmt,displayed,measure});
const objectFixings = fixingEditor({ editSupport, preview:previewGroup, project:()=>design,current:()=>design.clamp,update:changeClamp,t,fmt,displayed,prefix:'obj-' });

function presentRail() {
  const draft = design.rail;
  const { plan } = resolution;
  const values = { ...draft, count:plan.error?'':String(plan.count), length:plan.error?'':String(toMM(plan.length)),
    [draft.driver]:draft.value };
  const minimal = draft.base==='minimal';
  const lugged = draft.base==='lugs';
  const extended = lugged && draft.lugs.expanded;
  const separate = (draft.base==='expanded' || extended) && draft.independent;
  const base = resolution.spec?.base;
  if (minimal) values.width = String(toMM(section.neck));
  if (separate || (lugged && !extended)) values.width = base ? String(separate && base.strip?base.strip.width:base.width) : '';
  el('width').readOnly = minimal || separate || (lugged && !extended);
  el('width').closest('label').firstChild.textContent = t(extended?'lugContinuous':'width');
  el('lugStripOption').hidden = !lugged;
  el('lugStrip').value = extended?'expanded':'minimal';
  el('lugWidths').textContent = base?.strip ?
    t('lugContinuous')+' · '+mm(base.strip.width)+'\n'+t('lugTotal')+' · '+mm(base.width) : '';
  el('independent').checked = draft.independent;
  el('sideOption').hidden = minimal || (lugged && !extended);
  el('baseHint').hidden = lugged;
  lugs.render();
  presentTube(resolution.spec);
  for (const radio of document.querySelectorAll('[name=base]')) radio.checked = radio.value===draft.base;
  for (const key of sides) {
    el(key).value = draft[key];
    el(key+'Profile').value = draft[key+'Profile']??'straight';
    el(key+'Profile').closest('label').hidden = draft[key]==='none';
    el(key+'Length').closest('label').hidden = draft[key]==='none';
    el(key+'Rise').closest('label').hidden = draft[key]!=='stop';
  }
  for (const key of ['negative','positive']) el(key).closest('label').hidden = !separate;
  for (const field of inputs) {
    field.setAttribute('aria-label',t(extended && field.id==='width'?'lugContinuous':field.id));
    if (document.activeElement!==field) field.value = displayed(values[field.id]);
    field.removeAttribute('aria-invalid');
    if (field.closest('label').hidden) field.disabled = true;
    else field.disabled = false;
  }
  el('minus').disabled = !!plan.error || plan.count<=1;
  el('plus').disabled = !!plan.error || plan.count>=limits.count;
  el('bodyHint').textContent = t(draft.driver==='count'?'byCount':'byLength');
  const spec = resolution.spec;
  const report = sides.filter(k=>draft[k]!=='none' && draft[k+'Profile']==='smooth').map(k=>
    t(k)+' · '+(draft[k]==='stop'?t('stopShape'):t('freeShape').replace('{land}',mm(endRules.land))));
  el('endReport').hidden = !report.length;
  el('endReport').textContent = report.join('\n');
  el('extra').textContent = plan.error ? '' : t('extra')+' · '+mm(toMM(plan.extra));
  drawLayout(el('diagram'),spec,fmt,resolution.mount,resolution.clamp,resolution.auxiliaries);
  el('stopKey').hidden = !resolution.auxiliaries.length;
  el('mountKey').hidden = !resolution.mount;
  fixings.render({...resolution,errors:resolution.errors.filter(e=>!e.component)});
}

const clampKeys = ['clampLength','clampWidth','clampHeight','split'];
el('clampFields').innerHTML = clampKeys.slice(0,3).map(measure).join('');
el('splitFields').innerHTML = measure('split')+'<button id="resetSplit" data-text="resetSplit"></button>';
for (const key of clampKeys) {
  const field = el(key);
  if (key==='split') field.inputMode = 'text';
  field.oninput = ()=>changeClamp(editSupport('clamp',{...design.clamp,[key]:field.value}),true,110);
  field.onblur = ()=>{ field.value = displayed(field.value); };
}
el('resetSplit').onclick = ()=>changeClamp(changeDesignSupport(design,'clamp',{...design.clamp,split:'0'}));
el('bipartite').onchange = ()=>changeClamp(switchLayout(design.clamp,false));
el('tripartite').onchange = ()=>{
  if (resolution.errors.some(issue=>issue.field==='split')) {
    el('bipartite').checked = true;
    el('split').focus();
    return;
  }
  changeClamp(switchLayout(design.clamp,true));
};
el('vJoint').onchange = e=>{
  const {vJoint,...body}=design.clamp;
  changeClamp(e.target.checked?{...body,vJoint:true}:body);
};
el('secondBolt').onchange = e=>{
  const {secondBolt,...body}=design.clamp;
  changeClamp(e.target.checked?{...body,secondBolt:true}:body);
};
el('control').onchange = e=>{
  const key = e.target.value;
  changeClamp(selectControl(design.clamp,key));
};
function travel() {
  const range = el('controlTravel'), enabled = el('showControl').checked;
  range.disabled = !enabled;
  el('controlAngle').textContent = range.value+'°';
  range.setAttribute('aria-valuetext',range.value+'°');
  viewer?.travel(enabled,Number(range.value));
}
el('showControl').onchange = travel;
function lidPosition() {
  const hasLid=!!resolution.clamp?.hook?.lid, range=el('cableTravel'), out=el('lidPosition');
  const percent=Number(range.value);
  out.hidden=!hasLid;
  range.setAttribute('aria-label',t(hasLid?'lidTravel':'hookTravel'));
  if (!hasLid) return range.removeAttribute('aria-valuetext');
  const label=percent<=50?t('lidHeight').replace('{h}',fmt(percent*.3)):
    t('lidCable').replace('{n}',String(2*percent-100));
  out.textContent=label;
  range.setAttribute('aria-valuetext',label);
}
function moveCable() {
  lidPosition();
  const enabled=el('showCable').checked;
  el('cableTravel').disabled=!enabled;
  viewer?.travel(enabled,Number(el('cableTravel').value));
}
el('showCable').onchange=moveCable;
el('cableTravel').oninput=moveCable;
el('showPost').onchange = e=>viewer?.travel(e.target.checked,0);
el('controlTravel').oninput = travel;
function presentControl(active) {
  const {clamp} = design, {drive} = resolution.clamp??{};
  const key = clamp.bolt==='M3'?'m3':clamp.control??'standard', cam = key==='cam';
  const select = el('control');
  select.value = key;
  select.removeAttribute('aria-invalid');
  const limits = [];
  for (const other of ['knob','cam']) {
    const option = select.querySelector('[value='+other+']');
    option.disabled = false;
    if (other===key || !resolution.clamp) continue;
    const alternative = resolveDesign({...design,clamp:selectControl(clamp,other)});
    const reason = alternative.errors.find(e=>e.field==='control' || e.code==='boltLength' ||
      (['closureReserve','stopClamp'].includes(e.code) &&
       !resolution.errors.some(a=>a.code===e.code && a.field===e.field)));
    if (!reason) continue;
    option.disabled = true;
    limits.push(t(nameOf(other))+' · '+t(reason.code));
  }
  const second=el('secondBolt'), raised=resolution.clamp?.raised;
  second.checked=!!clamp.secondBolt;
  second.disabled=!second.checked && (!clamp.zones?.enabled || !!clamp.control);
  second.removeAttribute('aria-invalid');
  el('secondHelp').textContent=raised ? t('secondPosition').replace('{n}',raised.id+1)
    .replace('{x}',fmt(raised.x)).replace('{z}',fmt(raised.z)).replace('{metric}',clamp.bolt??'M4') : t('secondGuide');
  el('controlLimits').textContent = limits.join(' ');
  el('controlHardware').textContent = key==='m3'?t('smallBolt'):!clamp.control?t('bolt'):!drive?t('controlUnavailable'):
    t('controlInfo').replace('{n}',drive.length).replace('{depth}',fmt(drive.depth));
  el('controlReach').textContent = drive?t('controlReach').replace('{closed}',fmt(drive.closed))
    .replace('{open}',fmt(drive.open)).replace('{min}',fmt(drive.minOverlap)):'';
  el('controlNote').hidden = !clamp.control;
  el('boltHint').textContent = (key==='m3'?t('smallBoltInfo'):t(clamp.control?(cam?'camInfo':'knobInfo'):(active?'tripartBolt':'boltHint')))+
    (clamp.zones?.enabled?' '+t('zoneBolt').replace('{metric}',clamp.bolt??'M4'):'');
  if (raised) {
    el('controlHardware').textContent=t('secondOrder').replace('{metric}',clamp.bolt??'M4');
    el('boltHint').textContent=key==='m3'?t('smallBoltInfo'):t('secondGuide');
  }
  el('controlTravel').setAttribute('aria-label',t('controlTravel'));
  el('controlTravel').max = cam?90:360;
  el('travelEnd').textContent = t(cam?'raised':'loose');
}
el('appendage').onchange=e=>{
  const {next,incomplete}=chooseAttachment(design.clamp,e.target.value);
  if (next) return changeClamp(next);
  e.target.value=activeAttachment(design.clamp);
  const prefix=incomplete==='hook'?'hook':'wall';
  el(prefix+'Notice').textContent=t(prefix+'Incomplete');
};
function presentClamp() {
  el('appendage').value=activeAttachment(design.clamp);
  el('appendage').removeAttribute('aria-invalid');
  const active = !!design.clamp.tripart?.active;
  el('vJoint').checked=!!design.clamp.vJoint;
  el('tripartite').checked = active;
  el('bipartite').checked = !active;
  el('splitFields').hidden = active;
  zones.render(resolution.clamp);
  presentControl(active);
  renderFastening(resolution);
  if(design.clamp.fastening?.count>1) {
    if(design.clamp.secondBolt) {
      el('controlHardware').textContent=(design.clamp.fastening.count+1)+' × '+t(design.clamp.bolt==='M3'?'smallBolt':'bolt');
    } else el('controlHardware').prepend(design.clamp.fastening.count+' × ');
    el('boltHint').textContent=t('boltSeries');
  }
  renderBracket();
  renderHook(resolution.clamp);
  lidPosition();
  for (const key of clampKeys) {
    const field = el(key);
    field.removeAttribute('aria-invalid');
    field.setAttribute('aria-label',t(key));
    if (document.activeElement!==field) field.value = displayed(design.clamp[key]);
  }
  el('splitHint').textContent = active ? t('tripartHint').replace('{split}',displayed(design.clamp.split)) :
    t('splitHint').replace('{min}',fmt(-splitLimit)).replace('{max}',fmt(splitLimit));
  const svg = el('splitDiagram');
  svg.replaceChildren();
  svg.setAttribute('aria-label',t(active?'tripartDiagram':'splitDiagram'));
  const c = resolution.clamp;
  objectFixings.render({spec:c?.cuts?c:null,errors:resolution.errors.filter(e=>e.component==='clamp')});
  if (!c) return;
  const scale = Math.min(290/c.width,126/c.height);
  const X = y=>160+y*scale, Y = z=>79+((c.top+c.bottom)/2-z)*scale;
  const entries = bodiesFor(c);
  svg.innerHTML = clampSections(c).map((points,i)=>
    '<polygon stroke="#475345" stroke-width="1" fill="#'+entries[i].color.toString(16)+'" points="'+
    points.map(([y,z])=>X(y)+','+Y(z)).join(' ')+'"/>'+
    '<text x="'+X(entries[i].side*c.width*.36)+'" y="'+(Y(c.top)+14)+'">'+
    (entries[i].side<0?'A':entries[i].side?'B':'C')+'</text>').join('')+
    (active?'':'<path d="M160 4V154" stroke="#516448" stroke-dasharray="3 3"/>');
}
el('stopOptions').innerHTML = sides.map(side=>{
  const id = 'stop_'+side;
  return '<section><h3 data-text="'+id+'"></h3><button id="'+id+'" aria-describedby="'+id+
    '_info"></button><p class="hint" id="'+id+'_info"></p></section>';
}).join('');
for (const side of sides) el('stop_'+side).onclick = ()=>{
  const add = !resolution.auxiliaries.some(p=>p.side===side);
  update(withStop(design,side,add));
};
function presentStops() {
  for (const side of sides) {
    const request = resolution.auxiliaries.find(p=>p.side===side);
    const id = 'stop_'+side, button = el(id);
    const reason = !design.rail?'stopNeedsRail':design.rail[side]!=='none'?'stopEnd':null;
    button.disabled = !!reason && !request;
    button.removeAttribute('aria-invalid');
    button.setAttribute('aria-pressed',String(!!request));
    button.textContent = t(request?'removeStop':'addStop');
    button.setAttribute('aria-label',button.textContent+' · '+t(id));
    const spec = resolution.spec;
    const index = side==='left'?0:(spec?.centers.length??0)-1;
    const message = request?.code || reason || (!spec?'stopPending':null);
    el(id+'_info').textContent = message ? t(message) :
      t('stopSlot').replace('{n}',index+1).replace('{x}',fmt(spec.centers[index]));
  }
}
function setContext(next) {
  context = next;
  for (const button of document.querySelectorAll('[data-context]')) {
    const key = button.dataset.context;
    button.setAttribute('aria-pressed',String(key===context));
    button.classList.toggle('present',!!design[key==='aux'?'auxiliaries':key]);
    el(key+'Panel').hidden = key!==context || (key!=='aux' && !design[key]);
    if (key!=='aux') el(key+'Empty').hidden = key!==context || !!design[key];
  }
  editNavigation(context,design,t);
  el('removeRail').hidden = el('removeClamp').hidden = !(design.rail && design.clamp);
}
for (const button of document.querySelectorAll('[data-context]'))
  button.onclick = ()=>{
    setContext(button.dataset.context);
    if(matchMedia('(max-width:840px)').matches) goTo(el('setup'));
  };
el('goEdit').onclick=()=>proposal?cancelPreview():goTo(el('setup'));
el('addRail').onclick = ()=>changeRail(hasFinish(design.clamp)?newDesign().rail:{...blank(),leftProfile:'smooth',rightProfile:'smooth'});
el('addClamp').onclick = ()=>changeClamp(hasFinish(design.rail)?currentSupport(defaultClamp()):defaultClamp());
const railRemoval = key=>confirm(t(key)+(design.auxiliaries?' '+t('stopLoseRail'):'')+
  (design.rail?.tube?' '+t('tubeLost'):''));
el('onlyClamp').onclick = ()=>{
  if (!railRemoval('replaceRail')) return;
  const {rail,...rest} = design;
  fixings.reset();
  update({...rest,clamp:hasFinish(rail)?currentSupport(defaultClamp()):defaultClamp()});
};
el('removeRail').onclick = ()=>{
  if (!railRemoval('confirmRail')) return;
  fixings.reset();
  context = 'clamp';
  const {rail,...rest} = design;
  update(rest);
};
el('removeClamp').onclick = ()=>{
  if (!confirm(t('confirmClamp'))) return;
  context = 'rail';
  objectFixings.reset();
  const {clamp,...rest} = design;
  update(rest);
};
function presentFields() {
  setContext(context);
  el('taskSession').hidden=!taskSession;
  el('taskCurrent').textContent=taskSession?t('taskActive')+' · '+taskSession.task[lang][0]:'';
  el('duplicate').hidden = !!original;
  el('copyNote').hidden = el('original').hidden = !original;
  const both = design.rail && design.clamp;
  el('contexts').setAttribute('aria-label',t('contexts'));
  const count = resolution.auxiliaries.length;
  el('projectTitle').textContent = t(count ? (count===1?'withStop':'withStops') : projectName());
  el('widthTitle').textContent = t(design.clamp||count?'overallWidth':'baseWidth');
  el('railDiagram').hidden = !design.rail;
  if (design.rail) presentRail();
  if (design.clamp) presentClamp();
  presentStops();
  editNavigation(context,design,t);
  describeDownload(design,resolution,t);
  const {mount,spec} = resolution;
  const locator = resolution.clamp?.zones?.locator;
  if (design.clamp?.fastening && resolution.clamp?.axes && (!both||mount)) {
    const row=resolution.clamp.axes;
    const slots=mount?row.map(x=>1+mount.index+Math.round((x-row[0])/toMM(section.pitch))):[];
    el('mountInfo').textContent=(slots.length?t('boltSlots')+' '+slots.join(', ')+' · ':'')+
      'X (mm) · '+row.map(x=>fmt(x+(mount?.x??0))).join(' / ');
    return;
  }
  el('mountInfo').textContent = !resolution.clamp || (both && !spec) ? '' :
    !both ? (locator?t('zoneVirtual').replace('{metric}',resolution.clamp.closure.metric).replace('{x}',fmt(locator.x)):t('virtual')) :
    mount ? t(resolution.clamp.zones?'zoneMount':'position').replace('{metric}',resolution.clamp.closure.metric).replace('{n}',mount.index+1).replace('{count}',spec.centers.length)
      .replace('{x}',fmt(mount.x)).replace('{slot}',fmt(mount.slot??mount.x)) :
      t(resolution.errors.some(e=>e.code==='mountBlocked')?'mountBlocked':'noMount');
}

// Correct the stored decimal without turning a dormant option back on.
function reviewInactive(field,source) {
  const box=el('inactiveMeasure'), value=el('storedValue'), error=el('storedError');
  const draft=design.rail;
  el('inactiveTitle').textContent=t(field);
  el('inactiveLabel').textContent=t(field);
  value.value=displayed(draft[field]);
  value.removeAttribute('aria-invalid');
  error.textContent='';
  el('cancelStored').onclick=()=>box.close();
  box.querySelector('form').onsubmit=event=>{
    event.preventDefault();
    if(ticks(value.value)===null) {
      value.setAttribute('aria-invalid','true');
      error.textContent=t('decimal');
      value.focus();
      return;
    }
    box.close();
    if(draft!==design.rail) return;
    changeRail({...draft,[field]:value.value});
    const side=sides.find(k=>field.startsWith(k));
    const target=side?el(side):document.querySelector('[name=base]:checked');
    (el('errors').querySelector('button')??target).focus();
  };
  source.focus({preventScroll:true});
  box.showModal();
  value.select();
}
function issueMessage({kind,block,id,field,code,min,max,other,otherBlock,otherId,component,lug,zone}){
  return (kind||field.endsWith('adjustment')?t(component||'rail')+' · ':'')+
    (zone?zones.title(field):lug?lugs.fieldName({lug,field}):block?groupName(t,design[component||'rail'].blocks,block):(/^boltX/.test(field)?'X'+(1+Number(field.slice(5))):t(kind || field.replace(/^obj-/,''))))+(id?' '+id.toUpperCase():'')+' · '+t(code).replace('{min}',fmt(min)).replace('{max}',fmt(max))
      +(other?' '+(otherBlock?groupName(t,design[component||'rail'].blocks,otherBlock):t(other))+' '+otherId.toUpperCase()+'.':'');
}
function showErrors() {
  const list = el('errors');
  list.replaceChildren();
  for(const node of document.querySelectorAll('.field-issue')) node.remove();
  for(const input of document.querySelectorAll('[aria-errormessage]')) {
    const remaining=(input.getAttribute('aria-describedby')??'').split(' ')
      .filter(id=>id && id!==input.getAttribute('aria-errormessage'));
    if(remaining.length) input.setAttribute('aria-describedby',remaining.join(' '));
    else input.removeAttribute('aria-describedby');
    input.removeAttribute('aria-errormessage');
    input.removeAttribute('aria-invalid');
  }
  const canSave = canSaveDesign(design);
  el('save').disabled = !!proposal || !canSave;
  el('warnings').replaceChildren(...resolution.warnings.map(issue=>{
    const p = document.createElement('p');
    p.textContent = issueMessage(issue);
    return p;
  }));
  for (const issue of resolution.errors) {
    const field = issue.code==='secondHeight'?'clampHeight':['wallEnabled','hookEnabled'].includes(issue.field)?'appendage':issue.field;
    el(field).setAttribute('aria-invalid','true');
    const button = document.createElement('button');
    button.textContent = issueMessage(issue);
    const input=el(field), label=input.closest('label');
    if(label && !input.hasAttribute('aria-errormessage')) {
      const note=document.createElement('span');
      note.className='field-issue';
      note.id='issue-'+field;
      note.textContent=button.textContent;
      label.append(note);
      input.setAttribute('aria-errormessage',note.id);
      input.setAttribute('aria-describedby',[input.getAttribute('aria-describedby'),note.id].filter(Boolean).join(' '));
    }
    button.onclick = () => {
      setContext(issue.component || (input.closest('#clampPanel')?'clamp':'rail'));
      if (field==='clampHeight'||field==='thickness') return el(field).focus();
      if (issue.kind || field.endsWith('adjustment')) return (issue.component?objectFixings:fixings).focus(issue);
      if ((input.disabled || input.readOnly) && inputs.includes(input) && issue.code==='decimal')
        return reviewInactive(field,button);
      el(field).focus();
    };
    list.append(button);
  }
  if (resolution.errors.length || !canSave) {
    const p = document.createElement('p');
    p.textContent = t(canSave?'draft':'incomplete');
    list.append(p);
  }
}
function fileMessage(code='') {
  notice = code;
  const good = ['saved','loaded','openedCopy'].includes(code);
  const info = el('fileNotice');
  info.hidden = !code;
  info.classList.toggle('good',good);
  info.textContent = code ? (t(code)||t('readError'))+(good?'':' '+t('unchanged')) : '';
}

function paint() {
  const ok = result.status==='ready' && !unavailable;
  const status = unavailable?'error':result.status;
  const code = unavailable?'webgl':result.code;
  if(proposal) {
    const {part,design:trial,resolution:trialResolution}=proposal;
    const block=trial[part].blocks.at(-1);
    const summary=downloadSummary(trial,trialResolution,t,block);
    el('trialSummary').textContent=t('trialView')+' · '+summary.total;
    el('downloadContents').textContent=t('previewOnly');
  }
  el('commitPreview').disabled = !proposal || !ok || result.mode!==proposal.design;
  if (ok && !proposal) telemetry.ready(projectName(),design);
  if (status==='error') telemetry.error(projectName(),unavailable?'viewer':code==='invalid'?'validation':'engine');
  const stats = result.model?.stats;
  const count = result.model?.parts.length;
  step.refresh();
  inspection.present(ok,result.model);
  const extent = axis=>stats ? mm(Math.round((stats.max[axis]-stats.min[axis])*1e4)/1e4) : '—';
  const rail = !design.clamp && !design.auxiliaries && !design.rail?.tube?.band && resolution.spec;
  el('total').textContent = rail ? mm(rail.total) : extent(0);
  el('baseWidth').textContent = rail ? mm(rail.base.width) : extent(1);
  el('height').textContent = rail ? mm(toMM(section.clearance)+rail.base.thickness+
    Math.max(rail.left.rise,rail.right.rise)) : extent(2);
  el('status').textContent = t(status);
  el('status').dataset.state = status;
  for (const control of [...buttons,el('viewUpper'),el('center'),el('edgesOnly')]) control.disabled = !ok;
  el('edges').disabled = !ok || el('edgesOnly').checked;
  el('message').hidden = status!=='error';
  el('issue').textContent = status==='error' ? t(code==='dimensions'?'mismatch':code)||t('engine') : '';
  el('remedy').textContent = code==='invalid' ? el('errors').firstChild?.textContent :
    t(unavailable?'restore':'retry');
  showSheet(design,resolution,code==='invalid'?'':el('issue').textContent,issueMessage,
    !!proposal || status==='pending' || (ok && result.mode!==design));
  el('retry').hidden = code==='invalid'||unavailable||!!proposal;
  el('volume').textContent = stats ? fmt(stats.volume,1)+' mm³':'—';
  el('topology').textContent = stats ? [t('closed'),count===1?t('one'):count+' '+t('solids'),stats.vertices+' '+t('vertices'),
    stats.triangles+' '+t('triangles').toLowerCase(),'Euler = '+stats.euler].join(' · ') : '';
  showTiming();
}
function showTiming() {
  const ok = result.status==='ready' && !unavailable;
  const text = ok ? [t('revision')+' '+result.id,t('time')+' '+fmt(result.elapsedMs,2)+' ms',
    t('compute')+' '+fmt(result.computeMs,2)+' ms',viewer.memory()+' '+t('geometries')].join(' · ') : '';
  if (el('timing').textContent!==text) el('timing').textContent = text;
}

function translate() {
  localizePage(lang);
  el('lang').value = lang;
  el('analyticsState').textContent = t(telemetry.active()?'trackingOn':'trackingOff');
  for (const item of document.querySelectorAll('[data-text]')) item.textContent = t(item.dataset.text);
  for (const id of ['center','minus','plus']) {
    el(id).title = t(id);
    el(id).setAttribute('aria-label',t(id));
  }
  viewer?.setLabel(t('canvas'));
  library.translate();
  presentFields();
  showErrors();
  fileMessage(notice);
  paint();
}

function loseViewer() { step.reset(); unavailable = true; el('controlPreview').hidden = el('postPreview').hidden = el('cablePreview').hidden = true; paint(); }
function displayModel(model) {
  parts.setModel(model);
  const {clamp,mount} = proposal?.resolution??resolution;
  if (clamp?.hook) return viewer.setGuide(clamp.hook,mount?.x??0,el('showCable').checked,Number(el('cableTravel').value));
  if (clamp?.wall?.hole) return viewer.setGuide(clamp.wall,mount?.x??0,el('showPost').checked,0);
  if (!clamp?.drive) return;
  const axis = axesOf(clamp).map(x=>x+(mount?.x??0));
  viewer.setGuide(clamp.drive,axis,el('showControl').checked,Number(el('controlTravel').value));
  travel();
}
function restoreViewer() {
  unavailable = false;
  try {
    if (result.model) displayModel(result.model);
  } catch { unavailable = true; }
  paint();
}
try { viewer = createViewer(el('viewport'),el('axes'),{ onRotate:pressed,onLost:loseViewer,onPick:parts.pick,
  onRestore:restoreViewer,onMount:inspection.mount,
  onGuide:(available,kind)=>{
    el('controlPreview').hidden = !available || !!kind;
    el('postPreview').hidden = !available || kind!=='post';
    el('cablePreview').hidden = !available || kind!=='cable';
  },
  onVisibility:state=>{ inspection.visibility(state); showTiming(); } }); }
catch { unavailable = true; }
const runner = createRunner(
  () => new Worker(new URL('./geometry.worker.js',import.meta.url),{type:'module'}),
  state => {
    result = state;
    if (state.model && !unavailable) {
      try { displayModel(state.model); } catch { unavailable = true; }
    }
    paint();
  },
);
// A trial uses the same worker and viewer but never replaces the editable
// document. Every transition invalidates the outstanding CAD revision.
function previewGroup(candidate,apply,source) {
  const resolved=resolveDesign(candidate);
  if(resolved.errors.length || unavailable || proposal) return;
  clearTimeout(timer);
  step.reset();
  runner.invalidate();
  proposal={design:candidate,resolution:resolved,apply,source,part:candidate.rail!==design.rail?'rail':'clamp'};
  el('setup').inert=true;
  el('save').disabled=true;
  el('proposalBar').hidden=false;
  viewer.setModel(null);
  runner.run(candidate,model=>checkModel(resolved.inventory,model));
  goTo(document.querySelector('.preview'));
  el('cancelPreview').focus({preventScroll:true});
}
function exitPreview() {
  proposal=undefined;
  el('proposalBar').hidden=true;
  el('setup').inert=false;
  describeDownload(design,resolution,t);
}
function cancelPreview() {
  if(!proposal) return;
  const {source}=proposal;
  exitPreview();
  runner.invalidate();
  if(!unavailable) viewer.setModel(null);
  el('save').disabled=!canSaveDesign(design);
  if(resolution.errors.length) {
    result={status:'error',code:'invalid'};
    paint();
  } else runner.run(design,model=>checkModel(resolution.inventory,model));
  source.focus();
  source.scrollIntoView({block:'center'});
}
el('cancelPreview').onclick=cancelPreview;
el('commitPreview').onclick=()=>{
  if(!proposal || el('commitPreview').disabled) return;
  const {apply}=proposal;
  exitPreview();
  apply();
};
document.addEventListener('keydown',event=>{
  if(proposal && event.key==='Escape' && !document.querySelector('dialog[open]')) cancelPreview();
});
function update(next, edited=true, delay=0) {
  if(proposal) exitPreview();
  clearTimeout(timer);
  step.reset();
  runner.invalidate();
  el('download').disabled = true;
  fileRequest++;
  fileMessage();
  for (const editor of [fixings,objectFixings]) {
    if (!edited) editor.reset();
    else editor.clear();
  }
  if (!edited || design.clamp?.control!==next.clamp?.control ||
      design.clamp?.hook?.lid!==next.clamp?.hook?.lid || design.clamp?.hook?.enabled!==next.clamp?.hook?.enabled) {
    el('controlTravel').value = 0;
    el('showControl').checked = el('showPost').checked = el('showCable').checked = true;
    el('cableTravel').value='0';
    el('cableTravel').disabled=false;
  }
  design = next;
  if (!edited) context = design.rail?'rail':'clamp';
  dirty = edited;
  resolution = resolveDesign(design);
  const plan = resolution.inventory;
  parts.sync(plan,!edited);
  result = resolution.errors.length ? {status:'error',code:'invalid'} : {status:'pending'};
  if (!unavailable) viewer.setModel(null);
  presentFields();
  showErrors();
  paint();
  if (!resolution.errors.length) timer = setTimeout(()=>runner.run(design,model=>checkModel(plan,model)),delay);
}

// Treat consecutive keystrokes as one edit. An intermediate valid diameter
// can already move a row. Always test the final value against the points at
// focus, and forget the snapshot on blur or any unrelated revision.
let editStart;
document.addEventListener('focusout',()=>{ editStart=undefined; });
function editSupport(part,next) {
  const field=document.activeElement;
  const typing=field?.tagName==='INPUT' && field.type==='text';
  if (!typing || editStart?.field!==field || editStart?.last!==design[part])
    editStart={field,initial:design[part]};
  const {initial}=editStart;
  const source=initial.blocks ? {...next,blocks:initial.blocks} : next;
  const result=changeDesignSupport({...design,[part]:initial},part,source);
  editStart.last=typing?result:undefined;
  return result;
}
function updateSupport(next,delay=0) {
  changeRail(editSupport('rail',next),true,delay);
}
for (const field of inputs) {
  const key = field.id;
  const body = key==='length'||key==='count';
  field.addEventListener('focus',()=>{ if (body) bodyStart = design.rail; });
  field.addEventListener('input',()=>{
    const draft = design.rail;
    const bodyEdit = body && editBody(bodyStart || draft,key,field.value);
    const next = body ? { ...draft,driver:bodyEdit.driver,value:bodyEdit.value } : { ...draft,[key]:field.value };
    updateSupport(next,110);
  });
  field.addEventListener('blur',()=>{
    bodyStart = undefined;
    // The input event already rendered all other fields. Replacing button
    // text here can cancel the click that moved focus in WebKit.
    if (body && field.id!==design.rail.driver && !resolution.plan.error)
      field.value = key==='count'?String(resolution.plan.count):fmt(toMM(resolution.plan.length));
    else field.value = displayed(field.value);
  });
}
for (const key of sides) {
  el(key).onchange = e=>updateSupport({...design.rail,[key]:e.target.value});
  el(key+'Profile').onchange = e=>{
    const next = {...design.rail};
    if (e.target.value==='smooth') next[key+'Profile']='smooth';
    else delete next[key+'Profile'];
    updateSupport(next);
  };
}
for (const radio of document.querySelectorAll('[name=base]')) radio.onchange = ()=>{
  const base = radio.value;
  const first = base==='lugs' && !design.rail.lugs;
  if (!lugs.canHide()) {
    document.querySelector('[name=base][value="'+design.rail.base+'"]').checked = true;
    return;
  }
  updateSupport({...design.rail,base,...(first?{lugs:defaultLugs()}:{})});
};
el('lugStrip').onchange = e=>{
  const {expanded,...rows} = design.rail.lugs;
  updateSupport({...design.rail,lugs:e.target.value==='expanded'?{...rows,expanded:true}:rows});
};
el('independent').onchange = e=>updateSupport({...design.rail,independent:e.target.checked});
for (const [key,increment] of [['minus',-1],['plus',1]]) el(key).onclick = ()=>{
  updateSupport(editBody(design.rail,'count',String(resolution.plan.count+increment)));
};
el('retry').onclick = ()=>update(design,dirty);
languageNavigation(next=>{
  lang = next;
  try { localStorage.setItem(langKey,lang); } catch { /* optional */ }
  translate();
});
buttons.forEach(b=>b.onclick = ()=>pressed(viewer.frame(b.dataset.view)));
el('viewUpper').onclick = ()=>pressed(viewer.frame('top'));
el('center').onclick = ()=>pressed(viewer.frame());
el('edgesOnly').onchange = e=>{
  el('edges').disabled=e.target.checked;
  viewer.setEdgesOnly(e.target.checked);
};
el('edges').onchange = e=>viewer.setEdges(e.target.checked);

function download(content,type,name) {
  const url = URL.createObjectURL(new Blob([content],{type}));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
function downloadScope(scope) {
  if (el('download').disabled || runner.current()!==result || result.mode!==design) return;
  try {
    const plan = resolution.inventory;
    if (el('cadFormat').value!=='stl') return step.start(scope);
    const file = exportInventory(plan,result.model,scope);
    download(file.data,file.type,file.name);
    const owner = scope==='assembly' ? scope : selectParts(plan,scope)[0].owner;
    telemetry.download(owner,file.type==='application/zip'?'zip':'stl');
  } catch (error) { telemetry.error(projectName(),'export'); fileMessage(error.message==='capacity'?'capacity':'archive'); }
}
el('download').onclick = ()=>downloadScope(projectName());
el('save').onclick = ()=>{
  if (el('save').disabled) return;
  download(serializeDesign(design),'application/json','picatinny_'+projectName()+'_mm.json');
  telemetry.download(projectName(),'json');
  fileMessage('saved');
  dirty = false;
};
// Keep one return point for all guide examples. A user's duplicate and
// its original stay together, even if the draft cannot be serialised yet.
function tryTask(task,candidate) {
  if(taskSession) {
    if((dirty || original) && !confirm(t('taskSwitch'))) return false;
  } else {
    if((dirty || original || resolution.errors.length) && !confirm(t('taskPause'))) return false;
    taskSession={design,original,dirty,context};
  }
  taskSession.task=task;
  original=null;
  update(candidate,false);
  if(task.group==='object' && candidate.clamp) setContext('clamp');
  pressed(viewer?.frame('iso'));
  return true;
}
el('taskReturn').onclick=()=>{
  if(!taskSession || ((dirty || original) && !confirm(t('taskLeave')))) return;
  const previous=taskSession;
  taskSession=undefined;
  original=previous.original;
  update(previous.design,false);
  dirty=previous.dirty;
  setContext(previous.context);
  pressed(viewer?.frame('iso'));
  goTo(el('setup'));
};
function replaceProject() {
  if(taskSession) {
    if(!confirm(t('taskReplace'))) return false;
  } else if((dirty || original) && !confirm(t(original?'discardCopy':'discard'))) return false;
  original=null;
  taskSession=undefined;
  return true;
}
el('fresh').onclick = ()=>{
  if (replaceProject()) {
    update(newDesign(),false);
    pressed(viewer?.frame('iso'));
  }
};
el('duplicate').onclick = ()=>{
  original = {design,dirty,context};
  update(duplicateDesign(design));
};
el('original').onclick = ()=>{
  if (dirty && !confirm(t('backConfirm'))) return;
  const previous = original;
  original = null;
  context = previous.context;
  update(previous.design,previous.dirty);
  setContext(previous.context);
};
el('defaults').onclick = ()=>{
  if (!confirm(t('defaultsConfirm'))) return;
  update(restoreDefaults(design),false);
  dirty = true;
  pressed(viewer?.frame('iso'));
};
function openProject(candidate,notice='openedCopy') {
  if (!replaceProject()) return false;
  update(candidate,false);
  pressed(viewer?.frame('iso'));
  fileMessage(notice);
  return true;
}
el('load').onclick = ()=>el('file').click();
el('file').onchange = async e=>{
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const request = ++fileRequest;
  fileMessage();
  try {
    const candidate = await readDesign(file);
    if (request===fileRequest) openProject(candidate,'loaded');
  } catch (error) {
    if (request===fileRequest) {
      telemetry.error(projectName(),'import');
      fileMessage(error.message);
    }
  }
};
window.addEventListener('beforeunload',event=>{
  if (dirty || original?.dirty || taskSession?.dirty || taskSession?.original?.dirty || library.hasChanges()) { event.preventDefault(); event.returnValue = true; }
});
window.addEventListener('pagehide',()=>{ clearTimeout(timer); runner.dispose(); step.reset(); viewer?.dispose(); });
window.addEventListener('pageshow',e=>{ if (e.persisted) window.location.reload(); });
document.documentElement.classList.add('editor-ready');
update(design,false);
translate();
