import { defaultBracket,bracketPoint } from './bracket.js';
import { regenerateBracket } from './assembly.js';
import { ticks } from './reference.js';

const el=id=>document.getElementById(id);
const dimensions={wallLength:'length',wallHeight:'height',wallThickness:'thickness'};
const coords={wallX:'x',wallZ:'z'};

export function bracketEditor({current,update,t,displayed,measure}) {
  const row=()=>current().clamp.bracket;
  const edit=(patch,delay=0)=>update({...current().clamp,bracket:{...(row()??defaultBracket()),...patch}},true,delay);
  el('wallFields').innerHTML=Object.keys(dimensions).map(measure).join('');
  el('wallPointFields').innerHTML=Object.keys(coords).map(measure).join('');
  el('wallX').inputMode='text';
  for (const [id,key] of Object.entries({...dimensions,...coords})) {
    const field=el(id);
    field.oninput=()=>edit(id in coords ? {point:{...bracketPoint(row()),[key]:field.value}} : {[key]:field.value},110);
    field.onblur=()=>{field.value=displayed(field.value);};
  }
  for (const [id,key] of [['wallEnabled','enabled'],['wallThrough','through']]) {
    el(id).onchange=e=>{
      const b=row();
      const hidden=[...Object.values(b?.point??{})];
      if (key==='enabled' && b) hidden.push(b.length,b.height,b.thickness);
      if (!e.target.checked && hidden.some(v=>ticks(v)===null)) {
        e.target.checked=true;
        el('wallNotice').textContent=t('wallIncomplete');
        return;
      }
      edit({[key]:e.target.checked});
    };
  }
  el('wallReset').onclick=()=>{
    const candidate=regenerateBracket(current());
    if (!candidate) {el('wallNotice').textContent=t('wallFailed');return;}
    if (confirm(t('wallReplace'))) {
      update(candidate.clamp);
      el('wallX').focus();
    }
  };
  return ()=>{
    const b=row();
    el('wallEnabled').checked=!!b?.enabled;
    el('wallSettings').hidden=!b?.enabled;
    el('wallNotice').textContent=b && (!b.enabled || (!b.through && b.point)) ? t('wallSaved') : '';
    if (!b?.enabled) return;
    el('wallThrough').checked=b.through;
    el('wallPointSettings').hidden=!b.through;
    el('wallMode').textContent=t(b.point?'manual':'auto');
    el('wallReset').hidden=!b.point;
    const show=(id,value)=>{
      const input=el(id);
      input.removeAttribute('aria-invalid');
      input.setAttribute('aria-label',t(id));
      if (document.activeElement!==input) input.value=displayed(value);
    };
    for (const [id,key] of Object.entries(dimensions)) show(id,b[key]);
    if (b.through) {
      const point=bracketPoint(b);
      for (const [id,key] of Object.entries(coords)) show(id,point[key]);
    }
  };
}
