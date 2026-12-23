import { defaultHook } from './hook.js';
import { regenerateHook } from './assembly.js';
import { ticks } from './reference.js';

const el=id=>document.getElementById(id);
const fields={hookDiameter:'diameter',hookLength:'length',hookX:'x'};

export function hookEditor({current,update,t,displayed,measure,fmt}) {
  const row=()=>current().clamp.hook;
  const edit=(patch,delay=0)=>update({...current().clamp,hook:{...(row()??defaultHook()),...patch}},true,delay);
  el('hookFields').innerHTML=Object.keys(fields).map(measure).join('');
  el('hookX').inputMode='text';
  for (const [id,key] of Object.entries(fields)) {
    const field=el(id);
    field.oninput=()=>edit({[key]:field.value},110);
    field.onblur=()=>{field.value=displayed(field.value);};
  }
  el('hookCover').onchange=e=>edit({lid:e.target.checked});
  el('hookEnabled').onchange=e=>{
    const b=row();
    if (!e.target.checked && [b.length,b.diameter,b.x??'0'].some(v=>ticks(v)===null)) {
      e.target.checked=true;
      el('hookNotice').textContent=t('hookIncomplete');
      return;
    }
    edit({enabled:e.target.checked});
  };
  el('hookReset').onclick=()=>{
    const candidate=regenerateHook(current());
    if (!candidate) {el('hookNotice').textContent=t('hookFailed');return;}
    if (confirm(t('hookReplace'))) {
      update(candidate.clamp);
      el('hookX').focus();
    }
  };
  return spec=>{
    const b=row();
    el('hookEnabled').checked=!!b?.enabled;
    el('hookSettings').hidden=!b?.enabled;
    el('hookNotice').textContent=b && !b.enabled ? t('hookSaved') : '';
    if (!b?.enabled) return;
    el('hookCover').checked=!!b.lid;
    el('lidInfo').hidden=!b.lid;
    el('hookMode').textContent=t(b.x===null?'auto':'manual');
    el('hookReset').hidden=b.x===null;
    const h=spec?.hook;
    el('hookOpening').textContent=h?t('hookOpening').replace('{gap}',fmt(h.opening))
      .replace('{length}',fmt(h.cable.hi-h.cable.lo)):'';
    for (const [id,key] of Object.entries(fields)) {
      const field=el(id);
      field.removeAttribute('aria-invalid');
      field.setAttribute('aria-label',t(id));
      if (document.activeElement!==field) field.value=displayed(b[key]??'0');
    }
  };
}
