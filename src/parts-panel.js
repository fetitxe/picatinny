const el = id=>document.getElementById(id);
export function partsPanel({viewer,download,t}) {
  let entries = [],ids = [],selected = null,hidden = [],enabled = false;

  function buttons() {
    el('showAll').disabled = !enabled;
    el('partActions').hidden = !entries.some(p=>p.owner==='clamp') || entries.every(p=>p.owner==='clamp');
    el('isolateClamp').disabled = el('clampZip').disabled = !enabled;
    for (const {id,label} of entries) {
      const shown = !hidden.includes(id);
      const select = el('select-'+id);
      select.setAttribute('aria-pressed',String(selected===id));
      select.textContent = t(label);
      const toggle = el('toggle-'+id);
      toggle.setAttribute('aria-pressed',String(shown));
      toggle.textContent = t(shown?'hidePiece':'showPiece');
      const isolate = el('isolate-'+id);
      isolate.textContent = t('isolate');
      const save = el('stl-'+id);
      for (const control of [toggle,isolate,save]) {
        control.setAttribute('aria-label',control.textContent+' · '+t(label));
        control.disabled = !enabled;
      }
      select.disabled = !enabled;
    }
  }
  function display(frame=false) {
    viewer()?.display(hidden,selected);
    if (frame) viewer()?.frame();
    buttons();
  }
  function pick(id) {
    if (!enabled || !ids.includes(id)) return;
    selected = selected===id ? null : id;
    hidden = hidden.filter(p=>p!==id);
    display();
  }
  function row({id,color}) {
    const line = document.createElement('div');
    line.className = 'part-row '+id;
    line.style.setProperty('--part-color','#'+color.toString(16).padStart(6,'0'));
    const add = (prefix,fn)=>{
      const control = document.createElement('button');
      control.id = prefix+'-'+id;
      control.onclick = fn;
      line.append(control);
      return control;
    };
    add('select',()=>pick(id));
    add('toggle',()=>{
      hidden = hidden.includes(id) ? hidden.filter(p=>p!==id) : [...hidden,id];
      display();
    });
    add('isolate',()=>{
      selected = id;
      hidden = ids.filter(p=>p!==id);
      display(true);
    });
    add('stl',()=>download('part:'+id)).textContent = 'STL ↓';
    return line;
  }
  function showAll() { hidden = []; selected = null; display(true); }
  el('showAll').onclick = showAll;
  el('isolateClamp').onclick = ()=>{
    selected = null;
    hidden = entries.filter(p=>p.owner!=='clamp').map(p=>p.id);
    display(true);
  };
  el('clampZip').onclick = ()=>download('clamp');
  return {
    pick,showAll,
    sync(plan,reset) {
      entries = plan.parts;
      const next = entries.map(p=>p.id);
      const changed = next.join()!==ids.join();
      if (changed || reset) { hidden = []; selected = null; }
      if (changed) {
        ids = next;
        el('parts').replaceChildren(...entries.map(row));
      }
    },
    present(ready) { enabled = ready; buttons(); },
    setModel(model) { viewer()?.setModel(model,hidden,selected,entries); },
  };
}
