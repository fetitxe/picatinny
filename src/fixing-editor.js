import { kinds, screws, maxItems, maxCount, active, requested } from './fixing-catalog.js';
import { addBlock, removeBlock, appendItem, changeGeneral, changeItem, regeneration, protectedY } from './fixings.js';
import { blank } from './rail.js';

const el = id=>document.getElementById(id);
const node = (tag,parent,text,cls) => {
  const part = document.createElement(tag);
  if (text!==undefined) part.textContent = text;
  if (cls) part.className = cls;
  parent.append(part);
  return part;
};
function button(parent,id,label,action) {
  const control = node('button',parent,label);
  control.id = id;
  control.type = 'button';
  control.onclick = action;
  return control;
}

function drawMap(spec,errors,t) {
  const svg = el('map');
  el('layout').hidden = !spec;
  svg.replaceChildren();
  if (!spec) return;
  svg.setAttribute('aria-label',t('mapHint'));
  const {base,length,cuts} = spec;
  const scale = Math.min(290/length,136/Math.max(2*protectedY,base.width));
  const X = n=>160+n*scale, Y = n=>78+((base.max+base.min)/2-n)*scale;
  const shape = (tag,attrs,cls)=>{
    const part = document.createElementNS(svg.namespaceURI,tag);
    part.setAttribute('class',cls);
    for (const [k,v] of Object.entries(attrs)) part.setAttribute(k,v);
    svg.append(part);
    return part;
  };
  shape('rect',{x:X(-length/2),y:Y(base.max),width:length*scale,height:base.width*scale},'base');
  shape('rect',{x:X(-length/2),y:Y(protectedY),width:length*scale,height:2*protectedY*scale},'strip');
  shape('path',{d:'M8 '+Y(0)+'H312 M160 4V152'},'datum');
  for (const c of cuts) {
    const bad = errors.some(e=>e.kind===c.kind && e.id===c.id || e.other===c.kind && e.otherId===c.id);
    const cls = bad?'bad':c.kind;
    if (c.head) shape('circle',{cx:X(c.x),cy:Y(c.y),r:c.head*scale},'reserve '+cls);
    const mark = c.radius ? shape('circle',{cx:X(c.x),cy:Y(c.y),r:c.radius*scale},cls)
      : shape('rect',{x:X(c.x-c.dx),y:Y(c.y+c.dy),width:2*c.dx*scale,height:2*c.dy*scale},cls);
    const title = document.createElementNS(svg.namespaceURI,'title');
    title.textContent = t(c.kind)+' · '+c.id.toUpperCase();
    mark.append(title);
  }
}

export function fixingEditor({ current, update, t, fmt, displayed, resetExample }) {
  const open = new Set();
  let action, signature;

  function report(kind,code) {
    action = code ? {kind,code} : null;
    for (const notice of el('groups').querySelectorAll('.fix-failure')) {
      notice.textContent = notice.id===kind+'-failure' ? t(kind)+' · '+t(code) : '';
    }
  }
  function change(next,delay=0) {
    report();
    update(next,true,delay);
  }
  function build(block) {
    const {kind,items} = block;
    const root = node('section',el('groups'),undefined,'fix-group');
    const heading = node('div',root,undefined,'heading');
    node('h3',heading,t(kind));
    node('span',heading).id = kind+'-mode';
    const settings = node('div',root,undefined,'pair');
    const general = changes=>change(changeGeneral(current(),kind,changes));
    const select = (parent,id,title,choices,set)=>{
      const label = node('label',parent);
      node('span',label,title);
      const input = node('select',label);
      input.id = id;
      for (const v of choices) node('option',input,String(v)+(id.endsWith('angle')?'°':'')).value = v;
      input.onchange = ()=>set(id.endsWith('metric')?input.value:Number(input.value));
    };
    const number = (parent,id,title,set,unit=false)=>{
      const label = node('label',parent);
      node('span',label,title);
      const wrap = node('span',label,undefined,'input');
      const input = node('input',wrap);
      input.id = id;
      input.inputMode = unit?'decimal':'text';
      input.autocomplete = 'off';
      input.oninput = ()=>change(set(input.value),110);
      input.onblur = ()=>{ input.value = displayed(input.value); };
      if (unit) node('small',wrap,'mm');
    };
    if (kind!=='ties') select(settings,kind+'-metric',t('metric'),Object.keys(screws),metric=>general({metric}));
    if (kind!=='amps') select(settings,kind+'-count',t('quantity'),
      Array.from({length:maxCount},(_,i)=>i+1),count=>general({count}));
    if (kind!=='holes') select(settings,kind+'-angle',t('angle'),[0,90],angle=>general({angle}));
    if (kind==='ties') for (const key of ['span','gap'])
      number(settings,kind+'-'+key,t(key),value=>changeGeneral(current(),kind,{[key]:value}),true);
    else node('p',root,'','detail').id = kind+'-sizes';
    if (kind!=='holes') node('p',root,t(kind==='amps'?'ampsHint':'bandHint'),'hint');
    node('p',root,t('manualHint'),'hint').id = kind+'-manual';
    const actions = node('div',root,undefined,'fix-actions');
    const edit = button(actions,kind+'-edit','',()=>{
      if (open.has(kind)) open.delete(kind); else open.add(kind);
      showPoints(kind);
    });
    edit.setAttribute('aria-controls',kind+'-points');
    button(actions,kind+'-regenerate',t('regenerate'),()=>{
      const proposal = regeneration(current(),kind);
      if (proposal.error) return report(kind,proposal.error);
      if (confirm(t(kind)+' · '+t('resetConfirm'))) change(proposal.candidate);
    });
    const panel = node('div',root,undefined,'points');
    panel.id = kind+'-points';
    node('p',panel,t('centersHint'),'hint');
    for (const item of items) {
      const prefix = kind+'-'+item.id;
      const row = node('div',panel,undefined,'point');
      const top = node('div',row,undefined,'heading');
      node('b',top,item.id.toUpperCase());
      button(top,prefix+'-toggle',t(item.removed?'restoreItem':'drop'),()=>{
        change(changeItem(current(),kind,item.id,{removed:!item.removed}));
        el(prefix+'-toggle').focus();
      });
      const fields = node('div',row,undefined,'pair');
      const set = changes=>changeItem(current(),kind,item.id,changes);
      for (const key of ['x','y']) number(fields,prefix+'-'+key,key.toUpperCase(),v=>set({[key]:v}));
      if (kind==='ties') select(fields,prefix+'-angle',t('angle'),[0,90],angle=>change(set({angle})));
      row.classList.toggle('removed',item.removed);
      for (const field of fields.querySelectorAll('input,select')) {
        field.disabled = item.removed;
        field.setAttribute('aria-label',t(kind)+' '+item.id.toUpperCase()+' '+field.closest('label').firstChild.textContent);
      }
    }
    button(panel,kind+'-add','+ '+t('addItem'),()=>{
      const next = appendItem(current(),kind);
      change(next);
      el(kind+'-'+next.blocks.find(b=>b.kind===kind).items.at(-1).id+'-x').focus();
    }).disabled = items.length>=maxItems;
    const failure = node('p',root,'','fix-failure');
    failure.id = kind+'-failure';
    failure.setAttribute('role','status');
    button(root,kind+'-remove',t('removeGroup'),()=>{
      if (confirm(t(kind)+' · '+t('removeConfirm'))) {
        open.delete(kind);
        change(removeBlock(current(),kind));
      }
    }).className = 'remove-group';
  }
  function showPoints(kind) {
    el(kind+'-points').hidden = !open.has(kind);
    const edit = el(kind+'-edit');
    edit.textContent = t(open.has(kind)?'hidePoints':'move');
    edit.setAttribute('aria-expanded',String(open.has(kind)));
  }
  function render({spec,errors}) {
    const blocks = current().blocks || [];
    const key = JSON.stringify([document.documentElement.lang,blocks.map(b=>[b.kind,b.items.map(i=>[i.id,i.removed])])]);
    if (key!==signature) {
      const focused = document.activeElement;
      const keep = el('groups').contains(focused) && focused.matches('input,select');
      const caret = focused.selectionStart;
      signature = key;
      el('options').replaceChildren();
      el('groups').replaceChildren();
      for (const k of kinds) {
        const exists = blocks.some(b=>b.kind===k);
        const choice = button(el('options'),'new-'+k,(exists?'✓ ':'+ ')+t(k),()=>{
          change(addBlock(current(),k));
          el(k+(k==='ties'?'-count':'-metric')).focus();
        });
        choice.disabled = exists;
      }
      blocks.forEach(build);
      if (keep && el(focused.id)) {
        const field = el(focused.id);
        field.value = focused.value;
        field.focus({preventScroll:true});
        if (caret!=null) field.setSelectionRange(caret,caret);
      }
    }
    if (action) report(action.kind,action.code);
    for (const b of blocks) {
      const k = b.kind;
      showPoints(k);
      el(k+'-mode').textContent = t(b.mode)+' · '+active(b).length+'/'+requested(b);
      el(k+'-manual').hidden = b.mode==='auto' || k==='holes';
      if (k!=='ties') {
        const {diameter,head} = screws[b.metric];
        el(k+'-sizes').textContent = 'Ø '+fmt(diameter)+' mm · '+t('headReserve')+' Ø '+fmt(head)+' mm';
      }
      const set = (id,val)=>{
        const field = el(id);
        field.removeAttribute('aria-invalid');
        if (document.activeElement!==field) field.value = displayed(String(val));
      };
      for (const prop of ['metric','count','angle','span','gap']) if (prop in b) set(k+'-'+prop,b[prop]);
      for (const item of b.items) for (const axis of k==='ties'?['x','y','angle']:['x','y'])
        set(k+'-'+item.id+'-'+axis,item[axis]);
      el(k+'-regenerate').removeAttribute('aria-invalid');
    }
    drawMap(blocks.length?spec:null,errors,t);
  }
  el('sample').onclick = ()=>resetExample(addBlock(addBlock({...blank(),base:'expanded',width:'50'},'amps'),'ties'));
  return {
    render, clear:()=>report(), reset:()=>{open.clear(); report();},
    focus({kind,id,field}) {
      if (id) {
        open.add(kind);
        showPoints(kind);
      }
      if (el(field).disabled && id) el(kind+'-'+id+'-toggle').focus();
      else el(field).focus();
    },
  };
}
