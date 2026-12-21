import { tubeDefaults, tubeSection, bridgeFloor } from './tube.js';
import { profile } from './reference.js';

const el = id=>document.getElementById(id);
function diagram(spec,t) {
  const svg = el('tubeSection'), tube = spec?.tube;
  svg.replaceChildren();
  svg.toggleAttribute('hidden',!tube);
  if (!tube) return;
  const {z,r,band,span,y} = tube;
  const extent = Math.max(r,-spec.base.min,spec.base.max,11);
  const height = -z+r+(band?bridgeFloor:0);
  svg.setAttribute('viewBox',[-extent-3,-3,2*extent+6,height+6].join(' '));
  svg.setAttribute('aria-label',t('tubeSection'));
  function draw(tag,attrs,cls) {
    const node = document.createElementNS(svg.namespaceURI,tag);
    node.setAttribute('class',cls);
    for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
    svg.append(node);
  }
  const poly = (points,cls)=>draw('polygon',{points:points.map(([u,v])=>u+','+(-v)).join(' ')},cls);
  poly(profile,'stock');
  poly(tubeSection(tube,spec.base.min,spec.base.max),'stock');
  draw('circle',{cx:0,cy:-z,r},'control');
  draw('path',{d:'M0 0V'+height},'axis');
  if (band) {
    poly(tubeSection(tube,-span,span,true),'bridge');
    for (const cy of [-y,y]) draw('path',{d:'M'+cy+' '+(-z-r-tube.min)+'V'+height},'bolt');
  }
}

export function tubeEditor({current,update,startCopy,t,fmt,displayed,measure}) {
  const fields = {tubeDiameter:'diameter',tubeChord:'chord',tubeX:'x'};
  el('tubeFields').innerHTML = measure('tubeDiameter')+measure('tubeChord');
  el('tubePosition').insertAdjacentHTML('afterbegin',measure('tubeX'));
  function edit(changes,delay=0) {
    const rail = current();
    update({...rail,tube:{...(rail.tube??tubeDefaults()),...changes}},delay);
  }
  el('tubeEnabled').onchange = e=>{
    if (!current().tube && !startCopy('tube')) {
      e.target.checked = false;
      return;
    }
    edit({enabled:e.target.checked});
  };
  el('tubeBand').onchange = e=>edit({band:e.target.checked});
  el('tubeCenter').onclick = ()=>edit({x:'0'});
  el('tubeClear').onclick = ()=>{
    if (!confirm(t('tubeForget'))) return;
    const {tube,...rail} = current();
    update(rail);
  };
  for (const [id,key] of Object.entries(fields)) {
    const input = el(id);
    if (key==='x') input.inputMode = 'text';
    input.oninput = ()=>edit({[key]:input.value},110);
    input.onblur = ()=>{ input.value = displayed(input.value); };
  }
  return function render(spec) {
    const v = current().tube;
    el('tubeEnabled').checked = !!v?.enabled;
    el('tubeSettings').hidden = !v;
    for (const id of ['tubeEnabled','tubeBand',...Object.keys(fields)]) el(id).removeAttribute('aria-invalid');
    if (!v) return;
    for (const [id,key] of Object.entries(fields)) {
      if (document.activeElement!==el(id)) el(id).value = displayed(v[key]);
    }
    el('tubeBand').checked = v.band;
    el('tubePosition').hidden = !v.band && v.x==='0';
    el('tubeCenter').disabled = v.x==='0';
    el('tubeFit').hidden = !v.band;
    diagram(spec,t);
    const s = spec?.tube;
    el('tubeDetail').textContent = s ? t('tubeDetail').replace('{s}',fmt(s.sag,4))
      .replace('{h}',fmt(spec.base.thickness,4)) : '';
    el('tubeWidth').textContent = s ? t('tubeWidth').replace('{w}',fmt(s.span*2)).replace('{y}',fmt(s.span)) : '';
    el('tubeBolts').textContent = s?.band ? t('tubeBolts').replace('{y}',fmt(s.y))
      .replace('{d}',fmt(s.min+s.diameter+bridgeFloor)) : '';
  };
}
