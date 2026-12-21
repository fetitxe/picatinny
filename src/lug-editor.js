import { automaticCenters, changeLug, lugSides, regenerateLugs } from './lugs.js';
import { ticks } from './reference.js';

const el = id=>document.getElementById(id);
const label = side=>side==='negative'?'lugNegative':'lugPositive';
const prefix = side=>'lug-'+side+'-';
const mmField = (id,key,n)=>'<label>'+(key?'<span data-text="'+key+'"></span>':'<span>X'+n+'</span>')+
  '<span class="input"><input id="'+id+
  '" inputmode="decimal"><small>mm</small></span></label>';

export function lugEditor({current,length,update,t,displayed}) {
  const panel = el('lugSettings');
  function row(side) { return current().lugs[side]; }
  function incomplete(side) {
    const {span,reach,centers} = row(side);
    return [span,reach,...(centers??[])].some(v=>ticks(v)===null);
  }
  function edit(side,patch,delay=0) { update(changeLug(current(),side,patch),delay); }
  function numeric(field,change) {
    field.oninput = ()=>change(field.value);
    field.onblur = ()=>{ field.value = displayed(field.value); };
  }
  for (const side of lugSides) {
    const id = prefix(side), group = document.createElement('section');
    group.innerHTML = '<div class="heading"><label class="check"><input type="checkbox" id="'+id+
      'enabled"><span data-text="'+label(side)+'"></span></label><span id="'+id+'mode"></span></div>'+
      '<div id="'+id+'body"><div class="pair lug-dims"><label><span data-text="quantity"></span>'+
      '<select id="'+id+'count">'+[1,2,3,4].map(n=>'<option>'+n+'</option>').join('')+'</select></label>'+
      mmField(id+'span','lugSpan')+mmField(id+'reach','lugReach')+'</div>'+
      '<div class="pair lug-centers" id="'+id+'centers"></div>'+
      '<button id="'+id+'reset" data-text="lugRegenerate"></button></div>'+
      '<p class="hint" role="status" id="'+id+'notice"></p>';
    el('lugRows').append(group);
    el(id+'enabled').onchange = e=>{
      if (!e.target.checked && incomplete(side)) {
        e.target.checked = true;
        el(id+'notice').textContent = t('lugIncomplete');
        return;
      }
      edit(side,{enabled:e.target.checked});
    };
    el(id+'count').onchange = e=>edit(side,{count:Number(e.target.value)});
    for (const key of ['span','reach']) numeric(el(id+key),value=>edit(side,{[key]:value},110));
    el(id+'reset').onclick = ()=>{
      const {candidate,error} = regenerateLugs(current(),side,length());
      if (error) { el(id+'notice').textContent = t(error); return; }
      const positions = row(side).centers.map((x,i)=>'X'+(i+1)+' = '+displayed(x)).join(' · ');
      if (confirm(t('lugReset').replace('{side}',t(label(side)))+'\n'+positions)) update(candidate);
    };
  }
  function render() {
    panel.hidden = current().base!=='lugs';
    if (panel.hidden) return;
    for (const side of lugSides) {
      const id = prefix(side), block = row(side), name = t(label(side));
      const centers = block.centers ?? automaticCenters(length(),block);
      const box = el(id+'centers');
      el(id+'enabled').checked = block.enabled;
      el(id+'enabled').removeAttribute('aria-invalid');
      el(id+'body').hidden = !block.enabled;
      el(id+'mode').textContent = block.enabled?t(block.centers?'manual':'auto'):'';
      el(id+'notice').textContent = '';
      if (!block.enabled) continue;
      if (box.childElementCount!==centers.length) {
        box.innerHTML = centers.map((_,i)=>mmField(id+'x'+i,null,i+1)).join('');
        centers.forEach((_,i)=>{
          const field = el(id+'x'+i);
          field.inputMode = 'text';
          numeric(field,value=>{
            const active = row(side);
            const next = [...(active.centers ?? automaticCenters(length(),active))];
            next[i] = value;
            edit(side,{centers:next},110);
          });
        });
      }
      const set = (key,title,value)=>{
        const field = el(id+key);
        field.setAttribute('aria-label',name+' · '+title);
        field.removeAttribute('aria-invalid');
        if (document.activeElement!==field) field.value = displayed(String(value));
      };
      set('count',t('quantity'),block.count);
      set('span',t('lugSpan'),block.span);
      set('reach',t('lugReach'),block.reach);
      centers.forEach((v,i)=>set('x'+i,'X'+(i+1),v));
      el(id+'reset').setAttribute('aria-label',t('lugRegenerate')+' · '+name);
      el(id+'reset').hidden = block.centers===null;
    }
  }
  function canHide() {
    if (current().base!=='lugs') return true;
    const side = lugSides.find(incomplete);
    if (!side) return true;
    el(prefix(side)+'notice').textContent = t('lugIncomplete');
    return false;
  }
  function fieldName({lug,field}) {
    const key = field.slice(prefix(lug).length);
    const title = {span:'lugSpan',reach:'lugReach',count:'quantity'}[key];
    return t('lugs')+' · '+t(label(lug))+(title?' · '+t(title):key[0]==='x'?' · X'+(1+Number(key.slice(1))):'');
  }
  return {render,canHide,fieldName};
}
