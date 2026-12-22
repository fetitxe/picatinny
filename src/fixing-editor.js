import { kinds, screws, rotates, isBand, maxItems, maxCount, active, requested, classicKinds } from './fixing-catalog.js';
import { addBlock, removeBlock, appendItem, changeGeneral, changeItem } from './fixings.js';
import { regenerateDesignBlock } from './assembly.js';
import { blank } from './rail.js';
import { coreHalf } from './lugs.js';
import { faceKinds, isFace, hasFaces } from './face-catalog.js';
import { floorRemaining } from './face-layout.js';
import { zoneBottom } from './zones.js';
import { bridgeLength } from './tube.js';
import { clearPending,faceSide,shoulder } from './tripart.js';
import { bodiesFor } from './inventory.js';

import { adjustment, footprint, currentSupport, hasFinish, reserve, closureBand } from './operations.js';
const node = (tag,parent,text,cls) => {
  const part = document.createElement(tag);
  if (text!==undefined) part.textContent = text;
  if (cls) part.className = cls;
  parent.append(part);
  return part;
};
function makeButton(parent,id,label,action) {
  const control = node('button',parent,label);
  control.id = id;
  control.type = 'button';
  control.onclick = action;
  return control;
}

function drawMap(spec,errors,t,el) {
  const svg = el('map');
  el('layout').hidden = !spec;
  svg.replaceChildren();
  if (!spec) return;
  const faces = spec.cuts.some(p=>p.face);
  const legend = (faces ? t('faceMap')+(spec.onClamp?' '+t(spec.tripart?.active?'tripartMap':'seamMap'):'') : t(spec.onClamp?'objectMap':'mapHint'))+
    (spec.tube?' '+t('tubeMap'):'')+(spec.zones?' '+t('zoneMap'):'');
  svg.setAttribute('aria-label',legend);
  el('layout').querySelector('.hint').textContent = legend;
  const {base,length,cuts,band:protectedY} = spec;
  const high = Math.max(protectedY,base.max,spec.tube?.r??0), low = Math.min(-protectedY,base.min,-(spec.tube?.r??0));
  const scale = Math.min(290/length,136/(high-low));
  const X = n=>160+n*scale, Y = n=>78+((high+low)/2-n)*scale;
  const shape = (tag,attrs,cls)=>{
    const part = document.createElementNS(svg.namespaceURI,tag);
    part.setAttribute('class',cls);
    for (const [k,v] of Object.entries(attrs)) part.setAttribute(k,v);
    svg.append(part);
    return part;
  };
  if (base.pads) {
    shape('rect',{x:X(-length/2),y:Y(coreHalf),width:length*scale,height:2*coreHalf*scale},'base');
    for (const p of base.pads)
      shape('rect',{x:X(p.x-p.length/2),y:Y(p.side<0?-coreHalf:coreHalf+p.reach),
        width:p.length*scale,height:p.reach*scale},'base lug');
  } else shape('rect',{x:X(-length/2),y:Y(base.max),width:length*scale,height:base.width*scale},'base');
  shape('rect',{x:X(-length/2),y:Y(protectedY),width:length*scale,height:2*protectedY*scale},'strip');
  if (spec.zones) for (const [a,b] of spec.zones.gaps)
    shape('rect',{x:X(a),y:Y(base.max),width:(b-a)*scale,height:base.width*scale},'zone-gap');
  if (spec.onClamp) shape('rect',{x:X((spec.zones?.locator.x??0)-closureBand),y:Y(base.max),width:2*closureBand*scale,height:base.width*scale},'strip');
  if (spec.tube) {
    const {x,r,span,band} = spec.tube;
    shape('rect',{x:X(-length/2),y:Y(r),width:length*scale,height:2*r*scale},'control-tube');
    if (band) shape('rect',{x:X(x-bridgeLength/2),y:Y(span),width:bridgeLength*scale,height:2*span*scale},'tubeBand reserve');
  }
  shape('path',{d:'M8 '+Y(0)+'H312 M160 4V152'},'datum');
  if (spec.onClamp && faces) {
    const gaps = spec.tripart?.active ? [[-shoulder.neck,shoulder.gap],[shoulder.upper,shoulder.gap]] :
      [[spec.seam+spec.halfGap,2*spec.halfGap]];
    for (const [y,gap] of gaps)
      shape('rect',{x:X(-length/2),y:Y(y),width:length*scale,height:gap*scale},'seam');
  }
  for (const c of cuts) {
    const bad = errors.some(e=>e.kind===c.kind && e.id===c.id || e.other===c.kind && e.otherId===c.id);
    const cls = bad?'bad':c.kind;
    const rect = (p,name,r=0)=>shape('rect',{x:X(p.x-p.dx),y:Y(p.y+p.dy),rx:r*scale,
      width:2*p.dx*scale,height:2*p.dy*scale},name);
    if (c.face) {
      if (c.kind==='pinlock') shape('circle',{cx:X(c.x),cy:Y(c.y),r:c.head*scale},'reserve '+cls);
      for (const o of c.openings) {
        const x = c.x+o.x, y = c.y+o.y;
        const mark = !o.radius ? rect({...o,x,y},cls) : !o.travel
          ? shape('circle',{cx:X(x),cy:Y(y),r:o.radius*scale},cls)
          : rect({x,y,dx:o.radius+o.travel/2,dy:o.radius},cls,o.radius);
        if (o.travel) mark.setAttribute('transform','rotate('+(-o.angle)+' '+X(x)+' '+Y(y)+')');
        const title = document.createElementNS(svg.namespaceURI,'title');
        title.textContent = t(c.kind)+' · '+c.id.toUpperCase()+' · '+t(spec.onClamp?'upperFace':'lowerFace');
        mark.append(title);
      }
      continue;
    }
    if (c.kind==='tubeBand') rect({...c,dx:6,dy:6},'reserve '+cls);
    else if (c.head) shape('circle',{cx:X(c.x),cy:Y(c.y),r:c.head*scale},'reserve '+cls);
    else if (c.radius) rect(reserve(spec,c),'reserve '+cls);
    const mark = c.travel ? rect({...c,dx:c.radius+(c.angle?0:c.travel/2),dy:c.radius+(c.angle?c.travel/2:0)},cls,c.radius)
      : c.radius ? shape('circle',{cx:X(c.x),cy:Y(c.y),r:c.radius*scale},cls) : rect(c,cls);
    const title = document.createElementNS(svg.namespaceURI,'title');
    title.textContent = t(c.kind)+' · '+c.id.toUpperCase();
    mark.append(title);
  }
}

export function fixingEditor({ startCopy, project, current, update, t, fmt, displayed, resetExample, prefix='' }) {
  const el = id=>document.getElementById(prefix+id);
  const button = (parent,id,...args)=>makeButton(parent,prefix+id,...args);
  const advanced = el('advanced');
  const expand = button(advanced,'expand','',()=>showAdvanced(options.hidden));
  const options = node('div',advanced);
  const pair = node('div',options,undefined,'pair');
  const label = node('label',pair);
  const name = node('span',label);
  const wrap = node('span',label,undefined,'input');
  const input = node('input',wrap);
  input.id = prefix+'adjustment';
  input.autocomplete = 'off';
  node('small',wrap,'mm');
  const reset = button(pair,'resetAdjustment','',()=>adjust(null));
  const hint = node('p',options,'','hint');
  const finish = node('p',advanced,'','hint');
  const upgradeQuestion = ()=>t(current().base==='lugs'?'lugUpgrade':'upgradeConfirm');
  const upgrade = button(advanced,'upgrade','',()=>{
    if (confirm(upgradeQuestion())) change(currentSupport(current()));
  });
  const adjust = adjustment=>change({...current(),adjustment},110);
  input.oninput = ()=>adjust(input.value);
  input.onblur = ()=>{ input.value = displayed(input.value); };
  function showAdvanced(show) {
    options.hidden = !show;
    expand.setAttribute('aria-expanded',String(show));
  }
  showAdvanced(false);
  const open = new Set();
  let action, signature;

  function report(kind,code) {
    action = code ? {kind,code} : null;
    for (const notice of el('groups').querySelectorAll('.fix-failure')) {
      notice.textContent = notice.id===prefix+kind+'-failure' ? t(kind)+' · '+t(code) : '';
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
    node('span',heading).id = prefix+kind+'-mode';
    const settings = node('div',root,undefined,'pair');
    const general = changes=>change(changeGeneral(current(),kind,changes));
    const select = (parent,id,title,choices,set)=>{
      const label = node('label',parent);
      node('span',label,title);
      const input = node('select',label);
      input.id = prefix+id;
      for (const v of choices) node('option',input,String(v)+(id.endsWith('angle')?'°':'')).value = v;
      input.onchange = ()=>set(id.endsWith('metric')?input.value:Number(input.value));
    };
    const number = (parent,id,title,set,unit=false)=>{
      const label = node('label',parent);
      node('span',label,title);
      const wrap = node('span',label,undefined,'input');
      const input = node('input',wrap);
      input.id = prefix+id;
      input.inputMode = unit?'decimal':'text';
      input.autocomplete = 'off';
      input.oninput = ()=>change(set(input.value),110);
      input.onblur = ()=>{ input.value = displayed(input.value); };
      if (unit) node('small',wrap,'mm');
    };
    if (!isBand(kind) && !isFace(kind)) select(settings,kind+'-metric',t('metric'),Object.keys(screws),metric=>general({metric}));
    if (kind!=='amps') select(settings,kind+'-count',t('quantity'),
      Array.from({length:maxCount},(_,i)=>i+1),count=>general({count}));
    if (rotates(kind)||kind==='amps') select(settings,kind+'-angle',t('angle'),[0,90],angle=>general({angle}));
    if (isBand(kind)) for (const key of ['span','gap'])
      number(settings,kind+'-'+key,t(key),value=>changeGeneral(current(),kind,{[key]:value}),true);
    else node('p',root,'','detail').id = prefix+kind+'-sizes';
    if (kind==='slots') number(settings,'slots-travel',t('travel'),value=>changeGeneral(current(),kind,{travel:value}),true);
    if (kind==='tape') number(settings,'tape-span',t('tapeSpan'),span=>changeGeneral(current(),kind,{span}),true);
    const tip = {amps:'ampsHint',ties:'bandHint',straps:'strapHint',slots:'slotHint',inserts:'insertHint',nuts:'nutHint',
      tape:'tapeHint',magnet:'magnetHint',pinlock:'pinlockHint'};
    if (tip[kind]) node('p',root,t(tip[kind]),'hint');
    node('p',root,t('manualHint'),'hint').id = prefix+kind+'-manual';
    const actions = node('div',root,undefined,'fix-actions');
    const edit = button(actions,kind+'-edit','',()=>{
      if (open.has(kind)) open.delete(kind); else open.add(kind);
      showPoints(kind);
    });
    edit.setAttribute('aria-controls',prefix+kind+'-points');
    button(actions,kind+'-regenerate',t('regenerate'),()=>{
      const proposal = regenerateDesignBlock(project(),prefix?'clamp':'rail',kind);
      if (proposal.error) return report(kind,proposal.error);
      if (confirm(t(kind)+' · '+t('resetConfirm'))) change(proposal.candidate);
    });
    const panel = node('div',root,undefined,'points');
    panel.id = prefix+kind+'-points';
    node('p',panel,t('centersHint'),'hint');
    for (const item of items) {
      const anchor = kind+'-'+item.id;
      const row = node('div',panel,undefined,'point');
      const top = node('div',row,undefined,'heading');
      node('b',top,item.id.toUpperCase());
      button(top,anchor+'-toggle',t(item.removed?'restoreItem':'drop'),()=>{
        change(changeItem(current(),kind,item.id,{removed:!item.removed}));
        el(anchor+'-toggle').focus();
      });
      const fields = node('div',row,undefined,'pair');
      const set = changes=>changeItem(current(),kind,item.id,changes);
      if (prefix && isFace(kind)) {
        button(row,anchor+'-assign','',()=>{
          change(clearPending(current(),kind,item.id));
          el(anchor+'-y').focus();
        }).hidden = true;
      }
      for (const key of ['x','y']) number(fields,anchor+'-'+key,key.toUpperCase(),v=>set({[key]:v}));
      if (rotates(kind)) select(fields,anchor+'-angle',t('angle'),[0,90],angle=>change(set({angle})));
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
    failure.id = prefix+kind+'-failure';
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
    const draft = current(), modern = hasFinish(draft);
    expand.hidden = !modern;
    upgrade.hidden = modern;
    if (!modern) showAdvanced(false);
    expand.textContent = t('advanced')+' · '+(draft.adjustment==null?t('defaultValue'):displayed(draft.adjustment)+' mm');
    upgrade.textContent = t('upgrade');
    name.textContent = t('adjustment');
    reset.textContent = t('resetAdjustment');
    reset.disabled = draft.adjustment===null;
    hint.textContent = t('adjustHint');
    finish.textContent = t(draft.base==='lugs'?'lugFinish':modern?'finishHint':'legacyHint');
    input.removeAttribute('aria-invalid');
    if (document.activeElement!==input) input.value = displayed(draft.adjustment??'0');
    const key = JSON.stringify([document.documentElement.lang,modern,blocks.map(b=>[b.kind,b.items.map(i=>[i.id,i.removed])])]);
    if (key!==signature) {
      const focused = document.activeElement;
      const keep = el('groups').contains(focused) && focused.matches('input,select');
      const caret = focused.selectionStart;
      signature = key;
      el('options').replaceChildren();
      el('faceOptions').replaceChildren();
      el('groups').replaceChildren();
      for (const k of [...kinds,...faceKinds]) {
        const exists = blocks.some(b=>b.kind===k);
        const choice = button(el(isFace(k)?'faceOptions':'options'),'new-'+k,(exists?'✓ ':'+ ')+t(k),()=>{
          if (isFace(k)) {
            if (!project().rail?.tube && !hasFaces(project()) && !startCopy('face')) return;
          } else if (!modern && (prefix || !classicKinds.includes(k)) && !confirm(upgradeQuestion())) return;
          change(addBlock(current(),k));
          el(k+(isBand(k)||isFace(k)?'-count':'-metric')).focus();
        });
        choice.disabled = exists;
      }
      blocks.forEach(build);
      if (keep && document.getElementById(focused.id)) {
        const field = document.getElementById(focused.id);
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
      el(k+'-manual').hidden = b.mode==='auto' || (!rotates(k)&&k!=='amps');
      if (isFace(k)) {
        const shape = footprint(b,b.angle,0,!!prefix);
        const first = shape.openings[0];
        const info = [t(prefix?'upperFace':'lowerFace')];
        if (k==='pinlock') {
          info.push(b.mode==='manual'?t('customFace'):t('land')+' Ø'+fmt(2*shape.head)+' mm');
          info.push(t('pilot')+' Ø'+fmt(2*first.radius)+' × '+fmt(first.depth)+' mm');
        } else if (k==='magnet') info.push('Ø'+fmt(2*first.radius)+' × '+fmt(first.depth)+' mm');
        if (spec) {
          const cuts = spec.zones ? spec.cuts.filter(p=>p.kind===k) : [];
          const remaining = cuts.length ? Math.min(...cuts.map(p=>zoneBottom(spec,p))) :
            floorRemaining(spec,shape.openings);
          info.push(remaining<0 ? t('faceMinimum') :
            t('floorLabel')+' '+t(cuts.length?'zoneDatum':prefix?'roofDatum':'baseDatum')+' '+fmt(remaining)+' mm');
        }
        el(k+'-sizes').textContent = info.join(' · ');
      } else if (!isBand(k)) {
        const c = footprint(b,b.angle,adjustment(draft).delta);
        const info = ['Ø '+fmt(2*c.radius)];
        if (c.flats) info.push(t('flats')+' '+fmt(c.flats));
        if (c.rim) info.push(t('rim')+' Ø '+fmt(2*c.rim));
        if (c.depth) info.push(t(c.flats?'channelHeight':'depthLabel')+' '+fmt(c.depth));
        else if (c.head) info.push(t('headReserve')+' Ø '+fmt(c.head*2));
        if (c.travel) info.push(t('slotTotal')+' '+fmt(c.travel+2*c.radius));
        el(k+'-sizes').textContent = info.map(s=>s+' mm').join(' · ');
      }
      const set = (id,val)=>{
        const field = el(id);
        field.removeAttribute('aria-invalid');
        if (document.activeElement!==field) field.value = displayed(String(val));
      };
      for (const prop of ['metric','count','angle','span','gap','travel']) if (prop in b) set(k+'-'+prop,b[prop]);
      for (const item of b.items) for (const axis of rotates(k)?['x','y','angle']:['x','y'])
        set(k+'-'+item.id+'-'+axis,item[axis]);
      if (prefix && isFace(k)) for (const {id} of b.items) {
        const assign = el(k+'-'+id+'-assign');
        assign.removeAttribute('aria-invalid');
        const cut = spec?.cuts.find(p=>p.kind===k && p.id===id);
        const dest = cut && bodiesFor(spec).find(p=>p.side===faceSide(spec,cut.y));
        assign.hidden = !errors.some(e=>e.kind===k && e.id===id && e.code==='pendingFace');
        assign.disabled = !dest || errors.some(e=>e.kind===k && e.id===id && e.code==='faceSeam');
        assign.textContent = t('assignFace')+' '+t(dest?.label??'upperFace');
      }
      el(k+'-regenerate').removeAttribute('aria-invalid');
    }
    drawMap(blocks.length || spec?.base.pads || spec?.tube?.band ? spec : null,errors,t,el);
  }
  if (resetExample) el('sample').onclick = ()=>resetExample(addBlock(addBlock({...blank(),base:'expanded',width:'50'},'amps'),'ties'));
  return {
    render, clear:()=>report(), reset:()=>{open.clear(); showAdvanced(false); report();},
    focus({kind,id,field,code}) {
      if (id) {
        open.add(kind);
        showPoints(kind);
      }
      if (field===prefix+'adjustment') showAdvanced(true);
      if (document.getElementById(field).disabled && id)
        el(kind+'-'+id+(code==='pendingFace'?'-y':'-toggle')).focus();
      else document.getElementById(field).focus();
    },
  };
}
