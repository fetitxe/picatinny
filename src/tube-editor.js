import { tubeDefaults, tubeSection, bridgeFloor, autoChord, loopDefaults } from './tube.js';
import { sectionEdges } from './lugs.js';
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
  const local=sectionEdges(spec.base,band?tube.x:0);
  poly(tubeSection(tube,local.min,local.max),'stock');
  draw('circle',{cx:0,cy:-z,r},'control');
  draw('path',{d:'M0 0V'+height},'axis');
  if (band) {
    poly(tubeSection(tube,-span,span,true),'bridge');
    for (const cy of [-y,y]) draw('path',{d:'M'+cy+' '+(-z-r-tube.min)+'V'+height},'bolt');
  }
}

export function tubeEditor({current,update,t,fmt,displayed,measure}) {
  const fields = {tubeDiameter:'diameter',tubeChord:'chord',tubeX:'x'};
  el('tubeFields').innerHTML=measure('tubeDiameter');
  el('tubeManual').insertAdjacentHTML('afterbegin',measure('tubeChord'));
  el('loopFields').innerHTML=measure('tubeSpan')+measure('tubeGap');
  for(let i=1;i<=8;i++) el('tubeCount').add(new Option(i,i));
  const row=()=>current().tube;
  const loops=patch=>edit({loops:{...(row().loops??loopDefaults()),...patch}});
  el('tubeLoops').onchange=e=>loops({enabled:e.target.checked});
  el('tubeCount').onchange=e=>loops({count:Number(e.target.value)});
  for(const [id,key] of [['tubeSpan','span'],['tubeGap','gap']]){
    el(id).oninput=e=>loops({[key]:e.target.value});
    el(id).onblur=e=>{e.target.value=displayed(e.target.value);};
  }
  el('tubeAuto').onchange=e=>edit({automatic:e.target.checked,
    chord:e.target.checked?autoChord(row().diameter):row().chord});
  el('tubePosition').insertAdjacentHTML('afterbegin',measure('tubeX'));
  function edit(changes,delay=0) {
    const rail = current();
    update({...rail,tube:{...(rail.tube??tubeDefaults()),...changes}},delay);
  }
  el('tubeEnabled').onchange = e=>{
    edit({enabled:e.target.checked,...(!row()?{automatic:true}:{})});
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
    input.oninput = ()=>edit({[key]:input.value,...(key==='diameter' && row().automatic?
      {chord:autoChord(input.value)}:{})},110);
    input.onblur = ()=>{ input.value = displayed(input.value); };
  }
  return function render(spec) {
    const v = current().tube;
    el('tubeEnabled').checked = !!v?.enabled;
    el('tubeSettings').hidden = !v;
    for (const id of ['tubeEnabled','tubeBand','tubeSpan','tubeGap','tubeCount',...Object.keys(fields)]) el(id).removeAttribute('aria-invalid');
    if (!v) return;
    for (const [id,key] of Object.entries(fields)) {
      if (document.activeElement!==el(id)) el(id).value = displayed(v[key]);
    }
    el('tubeAuto').checked=!!v.automatic;
    el('tubeManual').hidden=!!v.automatic;
    el('tubeLoops').checked=!!v.loops?.enabled;
    el('loopEditor').hidden=!v.loops?.enabled;
    if(v.loops){
      el('tubeCount').value=v.loops.count;
      if(document.activeElement!==el('tubeSpan')) el('tubeSpan').value=displayed(v.loops.span);
      if(document.activeElement!==el('tubeGap')) el('tubeGap').value=displayed(v.loops.gap);
    }
    el('tubeBand').checked = v.band;
    el('tubePosition').hidden = !v.band && v.x==='0';
    el('tubeCenter').disabled = v.x==='0';
    el('tubeFit').hidden = !v.band;
    diagram(spec,t);
    const s = spec?.tube;
    el('loopDetail').textContent=s?.loops?'X (mm) · '+s.loops.map(h=>fmt(h.x,3)).join(' / '):'';
    el('tubeDetail').textContent = s ? t('tubeDetail').replace('{c}',fmt(s.chord,4)).replace('{s}',fmt(s.sag,4))
      .replace('{h}',fmt(spec.base.thickness,4)) : '';
    el('tubeWidth').textContent = s?.band ? t(s.pads?'tubePads':'tubeWidth').replace('{w}',fmt(s.span*2)).replace('{y}',fmt(s.span)) : '';
    el('tubeBolts').textContent = s?.band ? t('tubeBolts').replace('{y}',fmt(s.y))
      .replace('{d}',fmt(s.min+s.diameter+bridgeFloor)) : '';
  };
}
