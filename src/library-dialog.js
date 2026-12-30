import {taskGuide} from './task-guide.js';
import { examples,p1Examples } from './generated/examples.js';
import { parseDesign, serializeDesign } from './project.js';
import { hasFaces } from './face-catalog.js';
import { nameOf } from './controls.js';
import { libraryLimits, matchesEntry, putEntry, readLibrary, serializeLibrary, supportType } from './library.js';

const el = id=>document.getElementById(id);
function node(type,text,css) {
  const item = document.createElement(type);
  if (text) item.textContent = text;
  if (css) item.className = css;
  return item;
}

export function libraryDialog({t,download,open,current,onShow,tryTask,focusTask}) {
  const dialog = el('libraryDialog'), form = el('entryForm'), title = el('entryTitle'), tags = el('entryTags');
  const search = el('librarySearch'), scope = el('libraryScope'), status = el('libraryStatus');
  let guiding=false;
  const guide=taskGuide(t,(task,candidate)=>{
    if(!tryTask(task,candidate)) return;
    close();
    focusTask();
  });
  let personal = false, entries = [], dirty = false, editing, reading = 0;

  function action(key,caption,run) {
    const button = node('button',t(key));
    button.dataset.action = key;
    button.setAttribute('aria-label',t(key)+' · '+caption);
    button.onclick = run;
    return button;
  }
  function showCopy(text) {
    if (open(parseDesign(text))) close();
  }
  function gallery() {
    const cards = Object.entries({...examples,...p1Examples}).map(([name,text])=>{
      const project = JSON.parse(text), caption = t(name+'Card');
      const card = node('article'), img = node('img'), info = node('div');
      img.alt = '';
      img.src = import.meta.env.BASE_URL+'gallery/'+name+'.jpg';
      img.width = 567;
      img.height = 240;
      const label = t(supportType(project))+' · v'+project.schema;
      info.append(node('p',label,'eyebrow'),node('h3',caption),node('p',t(name+'Summary')),
        action('openEntry',caption,()=>showCopy(text)));
      card.append(img,info);
      return card;
    });
    el('exampleGrid').replaceChildren(...cards);
  }

  let notice=()=>'',entryIssue='';
  function notify(code='',error=false) {
    notice=()=>code?t(code):'';
    status.textContent=notice();
    status.classList.toggle('lib-error',error);
    if (code) status.scrollIntoView({block:'nearest'});
  }
  function mark() {
    el('libraryMark').hidden = !dirty;
    el('libraryMark').textContent = dirty?'•':'';
    el('library').setAttribute('aria-label',t('library')+(dirty?' · '+t('collectionDirty'):''));
    el('collectionHint').textContent = t(dirty?'collectionDirty':'collectionHint');
    el('collectionHint').classList.toggle('lib-dirty',dirty);
    el('entryCount').textContent = entries.length;
    el('saveLibrary').disabled = !entries.length && !dirty;
  }
  function entryCard(entry) {
    const {title,tags,project,id} = entry;
    const card = node('article'), info = node('div'), actions = node('div',null,'lib-row-actions');
    const {rail,clamp,auxiliaries} = project;
    const {tripart,zones,control} = clamp??{}, tube = rail?.tube;
    const label = t(supportType(project))+(rail?.base==='lugs'?' · '+t('lugs'):'')+(hasFaces(project)?' · '+t('faceOptions'):'')+
      (tube?.enabled?' · '+t('tubeEnabled'):'')+(tube?.band?' · '+t('tubeBand'):'')+
      (tripart?.active?' · '+t('tripartite'):'')+(zones?.enabled?' · '+t('segmented'):'')+
      (clamp?.bolt?' · '+t('smallBolt'):control?' · '+t(nameOf(control)):'')+(clamp?.secondBolt?' · '+t('secondBolt'):'')+(auxiliaries?' · '+t('aux'):'');
    card.dataset.id = id;
    info.append(node('p',label+' · v'+project.schema,'eyebrow'),node('h3',title));
    if (tags.length) {
      const list = node('div',null,'lib-tags');
      list.append(...tags.map(tag=>node('span',tag)));
      info.append(list);
    }
    actions.append(action('openEntry',title,()=>showCopy(JSON.stringify(project))),
      action('editEntry',title,()=>begin('editEntry',entry)),
      action('duplicateEntry',title,()=>begin('duplicateEntry',entry)),
      action('removeEntry',title,()=>{
        if (!confirm(t('removeQuestion').replace('{title}',()=>title))) return;
        reading++;
        entries = entries.filter(e=>e.id!==id);
        dirty = true;
        if (!entries.length) clearFilters();
        render();
        notify('entryRemoved');
        el('addEntry').focus();
      }));
    card.append(info,actions);
    return card;
  }
  function list() {
    const shown = entries.filter(e=>matchesEntry(e,search.value,scope.value));
    el('entryList').replaceChildren(...shown.map(entryCard));
    el('libraryFilters').hidden = !entries.length;
    el('libraryEmpty').hidden = !!shown.length;
    el('libraryEmpty').textContent = t(entries.length?'noMatches':'emptyCollection');
  }
  function clearFilters() { search.value = ''; scope.value = ''; }
  function render() {
    mark();
    el('tasksTab').setAttribute('aria-pressed',String(guiding));
    el('taskPane').hidden=!guiding;
    el('examplesTab').setAttribute('aria-pressed',String(!guiding && !personal));
    el('collectionTab').setAttribute('aria-pressed',String(!guiding && personal));
    el('librarySources').hidden = !!editing;
    el('collectionPane').hidden = guiding || !personal || !!editing;
    el('examplePane').hidden = guiding || personal || !!editing;
    form.hidden = !editing;
    if (editing || guiding) return;
    if (personal) list();
    else if (!el('exampleGrid').childElementCount) gallery();
  }
  function select(mine) {
    reading++;
    guiding=false;
    personal = mine;
    notify();
    render();
  }
  function begin(mode,source) {
    reading++;
    notify();
    const update = mode==='editEntry';
    if (!update && entries.length>=libraryLimits.entries) return notify('libraryCount',true);
    let project = source?.project;
    if (!source) {
      try { project = JSON.parse(serializeDesign(current())); }
      catch { return notify('incomplete',true); }
    }
    const prefix = mode==='duplicateEntry'?t('copyTitle'):'';
    title.value = Array.from(prefix+(source?.title||'')).slice(0,libraryLimits.title).join('').trimEnd();
    tags.value = source?.tags.join(', ')||'';
    editing = {mode,id:update?source.id:undefined,project,initialTitle:title.value,initialTags:tags.value};
    el('entryHeading').textContent = t(mode);
    el('applyEntry').textContent = t(update?'updateEntry':'createEntry');
    entryIssue='';
    el('entryError').textContent = '';
    title.removeAttribute('aria-invalid');
    tags.removeAttribute('aria-invalid');
    render();
    title.focus();
    title.select();
  }
  function changedForm() {
    return !!editing && (title.value!==editing.initialTitle || tags.value!==editing.initialTags);
  }
  function finish() {
    editing = null;
    form.reset();
    render();
  }
  function cancel() {
    if (changedForm() && !confirm(t('leaveEntry'))) return false;
    finish();
    el('addEntry').focus();
    return true;
  }
  form.onsubmit = event=>{
    event.preventDefault();
    let next;
    try {
      next = putEntry(entries,{...editing,title:title.value,tags:tags.value});
    } catch (error) {
      entryIssue=error.message;
      el('entryError').textContent = t(entryIssue)||t('libraryEntry');
      const input = error.message==='invalidTags'?tags:title;
      input.setAttribute('aria-invalid','true');
      input.focus();
      return;
    }
    const id = editing.id || next.at(-1).id;
    const notice = editing.id?'entryUpdated':'entryAdded';
    entries = next;
    dirty = true;
    clearFilters();
    finish();
    notify(notice);
    const card = [...el('entryList').children].find(item=>item.dataset.id===id);
    card.querySelector('button').focus();
  };
  form.oninput = e=>{
    e.target.removeAttribute('aria-invalid');
    entryIssue='';
    el('entryError').textContent = '';
  };
  el('cancelEntry').onclick = cancel;
  el('addEntry').onclick = ()=>begin('addEntry');
  search.oninput = scope.onchange = ()=>{ notify(); list(); };
  el('saveLibrary').onclick = ()=>{
    reading++;
    try {
      download(serializeLibrary(entries),'application/json','picatinny_library_v1.json');
    } catch { return notify('libraryDownloadError',true); }
    dirty = false;
    mark();
    notify('librarySaved');
  };
  el('loadLibrary').onclick = ()=>el('libraryFile').click();
  el('libraryFile').onchange = async event=>{
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const request = ++reading;
    notify('libraryReading');
    try {
      const next = await readLibrary(file);
      if (request!==reading) return;
      if (dirty && !confirm(t('replaceLibrary'))) return notify();
      entries = next;
      dirty = false;
      clearFilters();
      render();
      notify('libraryLoaded');
    } catch (error) {
      if (request!==reading) return;
      const {entry,message}=error;
      notice=()=>(entry?t('libraryItem').replace('{n}',entry)+' · ':'')+
        (t(message)||t('readError'))+' '+t('libraryUnchanged');
      status.classList.add('lib-error');
      status.textContent=notice();
      status.scrollIntoView({block:'nearest'});
    }
  };

  function byTask(group) {
    reading++;
    guiding=true;
    notify();
    render();
    guide(group);
    if(!dialog.open) {
      onShow();
      dialog.showModal();
    }
    dialog.scrollTop=0;
    el('taskChoice').focus({preventScroll:true});
  }
  for(const button of el('taskStart').querySelectorAll('button'))
    button.onclick=()=>byTask(button.dataset.task);
  el('guideTasks').onclick=el('tasksTab').onclick=()=>byTask();
  el('examplesTab').onclick = ()=>select(false);
  el('collectionTab').onclick = ()=>select(true);
  el('library').onclick = ()=>{
    onShow();
    select(personal);
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  function close() {
    reading++;
    dialog.close();
    guiding=false;
  }
  el('closeLibrary').onclick = ()=>{ if (!editing || cancel()) close(); };
  dialog.oncancel = e=>{
    e.preventDefault();
    if (editing) cancel();
    else close();
  };
  return {
    hasChanges:()=>dirty || changedForm(),
    translate() {
      el('closeLibrary').setAttribute('aria-label',t('closeLibrary'));
      el('librarySources').setAttribute('aria-label',t('library'));
      el('exampleGrid').replaceChildren();
      el('taskChoices').setAttribute('aria-label',t('taskStart'));
      status.textContent=notice();
      if(editing){
        if(entryIssue) el('entryError').textContent=t(entryIssue)||t('libraryEntry');
        el('entryHeading').textContent=t(editing.mode);
        el('applyEntry').textContent=t(editing.id?'updateEntry':'createEntry');
      }
      if(dialog.open){render(); if(guiding) guide();}
      else mark();
    },
  };
}
