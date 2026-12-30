import { axesOf } from './fastening.js';
import { defaultZones,zoneCounts,uniformCenters,regenerateZones,zoneValues } from './zones.js';
import { ticks } from './reference.js';

const el = id=>document.getElementById(id);

function draw(spec,t,fmt) {
  const svg = el('zoneDrawing'), detail = el('zoneDetails');
  const z = spec?.zones;
  svg.replaceChildren();
  svg.toggleAttribute('hidden',!z);
  detail.textContent = '';
  if (!z) return;
  const scale = 296/spec.length, X = x=>160+scale*x;
  const gap = Math.min(...z.gaps.slice(1,-1).map(([a,b])=>b-a));
  detail.textContent = t('zoneDetails').replace('{metric}',spec.closure.metric).replace('{n}',z.locator.id+1)
    .replace('{x}',fmt(z.locator.x)).replace('{gap}',fmt(gap));
  if(spec.axes) detail.textContent='X (mm) · '+spec.axes.map(x=>fmt(x)).join(' / ');
  if (spec.raised) detail.textContent+=' '+t('secondPosition').replace('{metric}',spec.closure.metric)
    .replace('{n}',spec.raised.id+1).replace('{x}',fmt(spec.raised.x)).replace('{z}',fmt(spec.raised.z));
  svg.setAttribute('aria-label',t('zoneDrawing')+' '+detail.textContent);
  svg.innerHTML = '<path fill="#899b72" d="M12 9h296v18H12Z"/>'+
    z.pads.map(p=>'<rect x="'+X(p.lo)+'" y="26" width="'+z.span*scale+'" height="19" fill="'+
      (axesOf(spec).some(x=>x>=p.lo && x<=p.hi)?'#446c81':'#65794e')+'"/><text x="'+X(p.x)+'" y="62">'+(p.id+1)+'</text>').join('')+
    '<path d="M160 4V48" stroke="#384332" stroke-dasharray="3 3"/>'+
    axesOf(spec).map(x=>'<circle cx="'+X(x)+'" cy="31" r="4" fill="white" stroke="#304758" stroke-width="1.5"/>').join('')+
    (spec.raised?'<circle cx="'+X(spec.raised.x)+'" cy="19" r="4" fill="#304758" stroke="white"/>':'');
}

export function zoneEditor({current,update,t,fmt,displayed,measure}) {
  const row = ()=>current().zones;
  const centers = ()=>row().centers??uniformCenters(current().clampLength,row());
  const edit = (patch,delay=0)=>update({...current(),zones:{...(row()??defaultZones()),...patch}},true,delay);
  el('zoneCount').innerHTML = zoneCounts.map(n=>'<option>'+n+'</option>').join('');
  el('zoneFields').insertAdjacentHTML('beforeend',measure('zoneSpan'));
  el('zoneCount').onchange = e=>edit({count:Number(e.target.value)});
  el('zoneSpan').oninput = e=>edit({span:e.target.value},110);
  el('zoneSpan').onblur = e=>{e.target.value=displayed(e.target.value);};
  el('segmented').onchange = ()=>{
    edit({enabled:true});
  };
  el('continuous').onchange = ()=>{
    if (zoneValues(row()).some(v=>ticks(v)===null)) {
      el('segmented').checked = true;
      el('zoneNotice').textContent = t('zoneIncomplete');
      return;
    }
    edit({enabled:false});
  };
  el('zoneClear').onclick = ()=>{
    if (!confirm(t('zoneForget'))) return;
    const {zones,...body} = current();
    update(body);
    el('continuous').focus();
  };
  el('zoneReset').onclick = ()=>{
    const {error,candidate} = regenerateZones(current());
    if (error) {el('zoneNotice').textContent = t(error);return;}
    const summary = centers().map((x,i)=>'X'+(i+1)+' = '+displayed(x)).join(' · ');
    if (confirm(t('zoneReplace')+'\n'+summary)) {
      update(candidate);
      el('zoneCount').focus();
    }
  };

  function render(spec) {
    const z = row();
    el('continuous').checked = !z?.enabled;
    el('segmented').checked = !!z?.enabled;
    el('zoneSettings').hidden = !z?.enabled;
    el('zoneClear').hidden = !z;
    el('zoneNotice').textContent = z && !z.enabled ? t('zoneSaved') : '';
    if (!z?.enabled) return;
    el('zoneMode').textContent = t(z.centers?'manual':'auto');
    el('zoneReset').hidden = !z.centers;
    const xs = centers(), group = el('zoneCenters');
    if (group.childElementCount!==xs.length) {
      group.innerHTML = xs.map((_,i)=>'<label>X'+(i+1)+'<span class="input"><input id="zoneX'+i+
        '" inputmode="text"><small>mm</small></span></label>').join('');
      xs.forEach((_,i)=>{
        const field = el('zoneX'+i);
        field.oninput = ()=>{
          const next = [...centers()];
          next[i] = field.value;
          edit({centers:next},110);
        };
        field.onblur = ()=>{field.value=displayed(field.value);};
      });
    }
    const show = (name,value)=>{
      const input = el(name);
      input.removeAttribute('aria-invalid');
      input.setAttribute('aria-label',title(name));
      if (document.activeElement!==input) input.value = displayed(String(value));
    };
    show('zoneCount',z.count);
    show('zoneSpan',z.span);
    xs.forEach((x,i)=>show('zoneX'+i,x));
    draw(spec,t,fmt);
  }
  function title(field) {
    return field.startsWith('zoneX') ? t('zoneLayout')+' · X'+(1+Number(field.slice(5))) : t(field);
  }
  return {render,title};
}
