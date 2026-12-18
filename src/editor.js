import { createRunner } from './runner.js';
import { createViewer } from './viewer.js';
import { encodeSTL } from './stl.js';
import { labels } from './rail-strings.js';
import { blank, editBody, limits } from './rail.js';
import { resolveProject, changeSupport } from './fixings.js';
import { fixingEditor } from './fixing-editor.js';
import { toMM, section } from './reference.js';
import { serialize, readProject, canSerialize } from './project.js';
import { drawLayout } from './diagram.js';

const el = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('[data-view]')];
const langKey = 'picatinny.language';
let lang = 'es', viewer, unavailable = false, dirty = false, draft = blank();
let bodyStart, result = {status:'pending'}, resolution, timer, fileRequest = 0, notice = '';
try { if (localStorage.getItem(langKey)==='en') lang='en'; } catch { /* Optional preference */ }
const t = key => labels[lang][key];
const fmt = (n,decimals=5) => new Intl.NumberFormat(lang,{ maximumFractionDigits:decimals, useGrouping:false }).format(n);
const mm = n => fmt(n)+' mm';
const displayed = value => lang === 'es' ? value.replace('.',',') : value.replace(',','.');
const pressed = name => buttons.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.view===name)));

function measure(key) {
  return '<label><span data-text="'+key+'"></span><span class="input"><input id="'+key+
    '" inputmode="decimal"><small>mm</small></span></label>';
}
const sides = ['left','right'];
el('ends').innerHTML = sides.map(k =>
  '<label><span data-text="'+k+'"></span><select id="'+k+'">'+
  ['none','free','stop'].map(kind=>'<option value="'+kind+'" data-text="'+kind+'"></option>').join('')+
  '</select></label>').join('')+
  ['Length','Rise'].flatMap(suffix => sides.map(k=>measure(k+suffix))).join('');
el('baseFields').innerHTML = ['width','thickness','negative','positive'].map(measure).join('');
const inputs = [...el('setup').querySelectorAll('input[inputmode]')];
const fixings = fixingEditor({ current:()=>draft,update,t,fmt,displayed,
  resetExample:example=>{
    if (!dirty || confirm(t('discard'))) {
      fixings.reset();
      update(example);
      pressed(viewer?.frame('iso'));
    }
  },
});

function presentFields() {
  const { plan } = resolution;
  const values = { ...draft, count:plan.error?'':String(plan.count), length:plan.error?'':String(toMM(plan.length)),
    [draft.driver]:draft.value };
  const minimal = draft.base==='minimal';
  const separate = !minimal && draft.independent;
  if (minimal) values.width = String(toMM(section.neck));
  if (separate) values.width = resolution.spec ? String(resolution.spec.base.width) : '';
  el('width').readOnly = minimal || separate;
  el('independent').checked = draft.independent;
  el('sideOption').hidden = minimal;
  for (const radio of document.querySelectorAll('[name=base]')) radio.checked = radio.value===draft.base;
  for (const key of sides) {
    el(key).value = draft[key];
    el(key+'Length').closest('label').hidden = draft[key]==='none';
    el(key+'Rise').closest('label').hidden = draft[key]!=='stop';
  }
  for (const key of ['negative','positive']) el(key).closest('label').hidden = !separate;
  for (const field of inputs) {
    field.setAttribute('aria-label',t(field.id));
    if (document.activeElement!==field) field.value = displayed(values[field.id]);
    field.removeAttribute('aria-invalid');
    if (field.closest('label').hidden) field.disabled = true;
    else field.disabled = false;
  }
  el('minus').disabled = !!plan.error || plan.count<=1;
  el('plus').disabled = !!plan.error || plan.count>=limits.count;
  el('bodyHint').textContent = t(draft.driver==='count'?'byCount':'byLength');
  const spec = resolution.spec;
  el('extra').textContent = plan.error ? '' : t('extra')+' · '+mm(toMM(plan.extra));
  drawLayout(el('diagram'),spec,fmt);
  fixings.render(resolution);
  el('total').textContent = spec ? mm(spec.total) : '—';
  el('baseWidth').textContent = spec ? mm(spec.base.width) : '—';
  el('height').textContent = spec ? mm(toMM(section.clearance)+spec.base.thickness+Math.max(spec.left.rise,spec.right.rise)) : '—';
}

function showErrors() {
  const list = el('errors');
  list.replaceChildren();
  const canSave = canSerialize(draft);
  el('save').disabled = !canSave;
  const message = ({kind,id,field,code,min,max,other,otherId})=>
    t(kind || field)+(id?' '+id.toUpperCase():'')+' · '+t(code).replace('{min}',fmt(min)).replace('{max}',fmt(max))
      +(other?' '+t(other)+' '+otherId.toUpperCase()+'.':'');
  el('warnings').replaceChildren(...resolution.warnings.map(issue=>{
    const p = document.createElement('p');
    p.textContent = message(issue);
    return p;
  }));
  for (const issue of resolution.errors) {
    const { field } = issue;
    el(field).setAttribute('aria-invalid','true');
    const button = document.createElement('button');
    button.textContent = message(issue);
    button.onclick = () => {
      if (issue.kind) return fixings.focus(issue);
      if (el(field).disabled || el(field).readOnly) {
        const side = sides.find(key=>field.startsWith(key));
        if (side) update({...draft,[side]:field.endsWith('Rise')?'stop':'free'});
        else update({...draft,base:'expanded',independent:field!=='width'});
      }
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
  const good = ['saved','loaded'].includes(code);
  const info = el('fileNotice');
  info.hidden = !code;
  info.classList.toggle('good',good);
  info.textContent = code ? (t(code)||t('readError'))+(good?'':' '+t('unchanged')) : '';
}

function paint() {
  const ok = result.status==='ready' && !unavailable;
  const status = unavailable?'error':result.status;
  const code = unavailable?'webgl':result.code;
  const stats = result.model?.stats;
  el('status').textContent = t(status);
  el('status').dataset.state = status;
  for (const control of [...buttons,el('center'),el('edges'),el('download')]) control.disabled = !ok;
  el('message').hidden = status!=='error';
  el('issue').textContent = status==='error' ? t(code==='dimensions'?'mismatch':code)||t('engine') : '';
  el('remedy').textContent = code==='invalid' ? el('errors').firstChild?.textContent :
    t(unavailable?'restore':'retry');
  el('retry').hidden = code==='invalid'||unavailable;
  el('volume').textContent = stats ? fmt(stats.volume,1)+' mm³':'—';
  el('topology').textContent = stats ? [t('closed'),t('one'),stats.vertices+' '+t('vertices'),
    stats.triangles+' '+t('triangles').toLowerCase(),'Euler = '+stats.euler].join(' · ') : '';
  el('timing').textContent = ok ? [t('revision')+' '+result.id,t('time')+' '+fmt(result.elapsedMs,2)+' ms',
    t('compute')+' '+fmt(result.computeMs,2)+' ms',viewer.memory()+' '+t('geometries')].join(' · ') : '';
}

function translate() {
  document.documentElement.lang = lang;
  el('lang').value = lang;
  for (const item of document.querySelectorAll('[data-text]')) item.textContent = t(item.dataset.text);
  for (const id of ['center','minus','plus']) {
    el(id).title = t(id);
    el(id).setAttribute('aria-label',t(id));
  }
  viewer?.setLabel(t('canvas'));
  presentFields();
  showErrors();
  fileMessage(notice);
  paint();
}

function loseViewer() { unavailable = true; paint(); }
try { viewer = createViewer(el('viewport'),el('axes'),{ onRotate:pressed,onLost:loseViewer }); }
catch { unavailable = true; }
const runner = createRunner(
  () => new Worker(new URL('./geometry.worker.js',import.meta.url),{type:'module'}),
  state => {
    result = state;
    if (state.model && !unavailable) {
      try { viewer.setModel(state.model); } catch { unavailable = true; }
    }
    paint();
  },
);
function update(next, edited=true, delay=0) {
  clearTimeout(timer);
  runner.invalidate();
  el('download').disabled = true;
  fileRequest++;
  fileMessage();
  if (!edited) fixings.reset();
  else fixings.clear();
  draft = next;
  dirty = edited;
  resolution = resolveProject(draft);
  result = resolution.errors.length ? {status:'error',code:'invalid'} : {status:'pending'};
  if (!unavailable) viewer.setModel(null);
  presentFields();
  showErrors();
  paint();
  if (!resolution.errors.length) timer = setTimeout(()=>runner.run(draft),delay);
}

function updateSupport(next,delay=0) {
  update(changeSupport(draft,next),true,delay);
}
for (const field of inputs) {
  const key = field.id;
  const body = key==='length'||key==='count';
  field.addEventListener('focus',()=>{ if (body) bodyStart = draft; });
  field.addEventListener('input',()=>{
    const bodyEdit = body && editBody(bodyStart || draft,key,field.value);
    const next = body ? { ...draft,driver:bodyEdit.driver,value:bodyEdit.value } : { ...draft,[key]:field.value };
    updateSupport(next,110);
  });
  field.addEventListener('blur',()=>{
    bodyStart = undefined;
    presentFields();
    if (body && field.id!==draft.driver && !resolution.plan.error)
      field.value = key==='count'?String(resolution.plan.count):fmt(toMM(resolution.plan.length));
  });
}
for (const key of sides) el(key).onchange = e=>updateSupport({...draft,[key]:e.target.value});
for (const radio of document.querySelectorAll('[name=base]'))
  radio.onchange = ()=>updateSupport({...draft,base:radio.value});
el('independent').onchange = e=>updateSupport({...draft,independent:e.target.checked});
for (const [key,increment] of [['minus',-1],['plus',1]]) el(key).onclick = ()=>{
  updateSupport(editBody(draft,'count',String(resolution.plan.count+increment)));
};
el('retry').onclick = ()=>update(draft,dirty);
el('lang').onchange = e=>{
  lang = e.target.value;
  try { localStorage.setItem(langKey,lang); } catch { /* optional */ }
  translate();
};
buttons.forEach(b=>b.onclick = ()=>pressed(viewer.frame(b.dataset.view)));
el('center').onclick = ()=>pressed(viewer.frame());
el('edges').onchange = e=>viewer.setEdges(e.target.checked);

function download(content,type,extension) {
  const url = URL.createObjectURL(new Blob([content],{type}));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'picatinny_rail_mm.'+extension;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
el('download').onclick = ()=>{
  if (el('download').disabled || runner.current()!==result || result.mode!==draft) return;
  download(encodeSTL(result.model),'model/stl','stl');
};
el('save').onclick = ()=>{
  if (el('save').disabled) return;
  download(serialize(draft),'application/json','json');
  fileMessage('saved');
  dirty = false;
};
el('fresh').onclick = ()=>{
  if (!dirty || confirm(t('discard'))) { update(blank(),false); pressed(viewer?.frame('iso')); }
};
el('load').onclick = ()=>el('file').click();
el('file').onchange = async e=>{
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const request = ++fileRequest;
  try {
    const candidate = await readProject(file);
    if (request!==fileRequest || (dirty && !confirm(t('discard')))) return;
    update(candidate,false);
    pressed(viewer?.frame('iso'));
    fileMessage('loaded');
  } catch (error) {
    if (request===fileRequest) fileMessage(error.message);
  }
};
window.addEventListener('beforeunload',event=>{
  if (dirty) { event.preventDefault(); event.returnValue = true; }
});
window.addEventListener('pagehide',()=>{ clearTimeout(timer); runner.dispose(); viewer?.dispose(); });
window.addEventListener('pageshow',e=>{ if (e.persisted) window.location.reload(); });
update(draft,false);
translate();
