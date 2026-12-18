import { inventory } from './exports.js';

const el = id=>document.getElementById(id);
export function partsPanel({viewer,download,t}) {
  let ids = [],selected = null,hidden = [],enabled = false;

  function buttons() {
    el('showAll').disabled = !enabled;
    el('partActions').hidden = ids.length!==3;
    el('isolateClamp').disabled = el('clampZip').disabled = !enabled;
    for (const id of ids) {
      const shown = !hidden.includes(id);
      const select = el('select-'+id);
      select.setAttribute('aria-pressed',String(selected===id));
      select.textContent = t(id);
      const toggle = el('toggle-'+id);
      toggle.setAttribute('aria-pressed',String(shown));
      toggle.textContent = t(shown?'hidePiece':'showPiece');
      const isolate = el('isolate-'+id);
      isolate.textContent = t('isolate');
      const save = el('stl-'+id);
      for (const control of [toggle,isolate,save]) {
        control.setAttribute('aria-label',control.textContent+' · '+t(id));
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
  function row(id) {
    const line = document.createElement('div');
    line.className = 'part-row '+id;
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
    add('stl',()=>download(id)).textContent = 'STL ↓';
    return line;
  }
  el('showAll').onclick = ()=>{ hidden = []; selected = null; display(true); };
  el('isolateClamp').onclick = ()=>{ selected = null; hidden = ['rail']; display(true); };
  el('clampZip').onclick = ()=>download('clamp');
  return {
    pick,
    sync(design,reset) {
      const next = inventory(design);
      const changed = next.join()!==ids.join();
      if (changed || reset) { hidden = []; selected = null; }
      if (changed) {
        ids = next;
        el('parts').replaceChildren(...ids.map(row));
      }
    },
    present(ready) { enabled = ready; buttons(); },
    setModel(model) { viewer()?.setModel(model,hidden,selected); },
  };
}
