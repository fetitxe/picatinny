import { remaining } from './central.js';
import { fixingPicker, groupName, describeAxial } from './fixing-picker.js';
import { circular, usesPattern, variant, screws, rotates, isBand, maxItems, maxCount, active, requested } from './fixing-catalog.js';
import { addBlock, moveBlock, removeBlock, appendItem, changeGeneral, changeItem } from './fixings.js';
import { regenerateDesignBlock } from './assembly.js';
import { blank } from './rail.js';
import { isFace } from './face-catalog.js';
import { floorRemaining } from './face-layout.js';
import { zoneBottom } from './zones.js';
import { bridgeLength } from './tube.js';
import { clearPending,faceSide,shoulder } from './tripart.js';
import { bodiesFor } from './inventory.js';

import { adjustment, footprint, hasFinish, reserve } from './operations.js';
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

function drawMap(spec,errors,t,el,titleOf) {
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
    shape('rect',{x:X(-length/2),y:Y(base.strip.max),width:length*scale,height:base.strip.width*scale},'base');
    for (const p of base.pads)
      shape('rect',{x:X(p.x-p.length/2),y:Y(p.side<0?base.strip.min:base.strip.max+p.reach),
        width:p.length*scale,height:p.reach*scale},'base lug');
  } else shape('rect',{x:X(-length/2),y:Y(base.max),width:length*scale,height:base.width*scale},'base');
  shape('rect',{x:X(-length/2),y:Y(protectedY),width:length*scale,height:2*protectedY*scale},'strip');
  if (spec.zones) for (const [a,b] of spec.zones.gaps)
    shape('rect',{x:X(a),y:Y(base.max),width:(b-a)*scale,height:base.width*scale},'zone-gap');
  if (spec.onClamp) for (const center of [spec.zones?.locator.x??0,spec.raised?.x])
    if (center!=null) shape('rect',{x:X(center-spec.closureBand),y:Y(base.max),width:2*spec.closureBand*scale,height:base.width*scale},'strip');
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
    const bad = errors.some(e=>e.block===c.block && e.id===c.id || e.otherBlock===c.block && e.otherId===c.id);
    const cls = bad?'bad':usesPattern(c)?'amps':variant(c);
    const name = c.block?titleOf(c.block):t(c.kind);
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
        title.textContent = name+' · '+c.id.toUpperCase()+' · '+t(spec.onClamp?'upperFace':'lowerFace');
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
    title.textContent = name+' · '+c.id.toUpperCase();
    mark.append(title);
  }
}

export function fixingEditor({ project, current, update, t, fmt, displayed, resetExample, prefix='' }) {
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
  const adjust = adjustment=>{
    const draft = current();
    const next = {...draft,adjustment};
    if (!hasFinish(draft)) next.finish = 'plain';
    change(next,110);
  };
  input.oninput = ()=>adjust(input.value);
  input.onblur = ()=>{ input.value = displayed(input.value); };
  function showAdvanced(show) {
    options.hidden = !show;
    expand.setAttribute('aria-expanded',String(show));
  }
  showAdvanced(false);
  const open = new Set();
  let action, signature;

  const titleOf = key=>groupName(t,current().blocks,key);
  function report(key,code) {
    action = code ? {key,code} : null;
    for (const notice of el('groups').querySelectorAll('.fix-failure')) {
      notice.textContent = notice.id===prefix+key+'-failure' ? titleOf(key)+' · '+t(code) : '';
    }
  }
  function change(next,delay=0) {
    report();
    update(next,true,delay);
  }
  function build(block) {
    const {id:key,kind,items} = block;
    const root = node('section',el('groups'),undefined,'fix-group');
    const heading = node('div',root,undefined,'heading');
    node('h3',heading,titleOf(key));
    node('span',heading).id = prefix+key+'-mode';
    const order = node('div',heading,undefined,'order');
    const index = current().blocks.indexOf(block);
    for (const [step,id,text] of [[-1,'raiseBlock','↑'],[1,'lowerBlock','↓']]) {
      const control = button(order,key+'-'+id,text,()=>{
        change(moveBlock(current(),key,step));
        el(key+'-edit').focus();
      });
      control.disabled = !current().blocks[index+step];
      control.setAttribute('aria-label',t(id)+' · '+titleOf(key));
    }
    const settings = node('div',root,undefined,'pair');
    const general = changes=>change(changeGeneral(current(),key,changes));
    const select = (parent,id,title,choices,set,translate=false)=>{
      const label = node('label',parent);
      node('span',label,title);
      const input = node('select',label);
      input.id = prefix+id;
      for (const v of choices) node('option',input,translate?t(v==='center'?'centerBody':v):String(v)+(id.endsWith('angle')?'°':'')).value = v;
      input.onchange = ()=>set(translate||id.endsWith('metric')?input.value:Number(input.value));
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
    if (circular.includes(kind)) {
      select(settings,key+'-kind',t('variant'),circular,kind=>general({kind}),true);
      if (prefix && kind==='inserts') {
        select(settings,key+'-target',t('insertTarget'),['sideLane','center'],value=>general({target:value==='center'?'center':null}),true);
        if (block.target) node('p',root,t('centerHelp'),'hint');
      }
      if (!block.target) select(settings,key+'-pattern',t('fixLayout'),['byCountPattern','amps'],
        pattern=>general({pattern:pattern==='amps'?pattern:null}),true);
    }
    if (isBand(kind)) select(settings,key+'-preset',t('preset'),['ties','straps'],
      option=>general({preset:option==='ties'?'t50r':'custom'}),true);
    const axial = kind==='axial';
    if (!isBand(kind) && !isFace(kind)) select(settings,key+'-metric',t('metric'),
      axial?['M3','M4']:Object.keys(screws),metric=>general({metric}));
    if (!usesPattern(block)) select(settings,key+'-count',t('quantity'),
      Array.from({length:block.grid?maxCount-1:axial?2:maxCount},(_,i)=>i+(block.grid?2:1)),count=>general({count}));
    if (axial) {
      select(settings,key+'-grid',t('fixLayout'),['byCountPattern','panel20'],
        v=>general({grid:v==='panel20'?20:null}),true);
      if (block.grid) node('p',root,t('panelHint'),'hint');
      select(settings,key+'-datum',t('axialDatum'),['floor','crest'],datum=>general({datum}),true);
      const report = node('p',root,'','axial-report');
      report.id = key+'-report';
      report.setAttribute('aria-live','polite');
    }
    if (rotates(kind)||usesPattern(block)) select(settings,key+'-angle',t('angle'),[0,90],angle=>general({angle}));
    if (isBand(kind)) for (const prop of ['span','gap'])
      number(settings,key+'-'+prop,t(prop),value=>changeGeneral(current(),key,{[prop]:value}),true);
    else node('p',root,'','detail').id = prefix+key+'-sizes';
    if (kind==='slots') number(settings,key+'-travel',t('travel'),value=>changeGeneral(current(),key,{travel:value}),true);
    if (kind==='tape') number(settings,key+'-span',t('tapeSpan'),span=>changeGeneral(current(),key,{span}),true);
    const tip = {axial:'axialHint',ties:'bandHint',straps:'strapHint',slots:'slotHint',inserts:'insertHint',nuts:'nutHint',
      tape:'tapeHint',magnet:'magnetHint',pinlock:'pinlockHint'};
    if (usesPattern(block)) node('p',root,t('ampsHint'),'hint');
    if (tip[variant(block)]) node('p',root,t(tip[variant(block)]),'hint');
    node('p',root,t('manualHint'),'hint').id = prefix+key+'-manual';
    const actions = node('div',root,undefined,'fix-actions');
    const edit = button(actions,key+'-edit','',()=>{
      if (open.has(key)) open.delete(key); else open.add(key);
      showPoints(key);
    });
    edit.setAttribute('aria-controls',prefix+key+'-points');
    button(actions,key+'-regenerate',t('regenerate'),()=>{
      const proposal = regenerateDesignBlock(project(),prefix?'clamp':'rail',key);
      if (proposal.error) return report(key,proposal.error);
      if (confirm(titleOf(key)+' · '+t('resetConfirm'))) change(proposal.candidate);
    });
    const panel = node('div',root,undefined,'points');
    panel.id = prefix+key+'-points';
    node('p',panel,t(axial?'axialCenters':'centersHint'),'hint');
    for (const item of items) {
      const anchor = key+'-'+item.id;
      const row = node('div',panel,undefined,'point');
      const top = node('div',row,undefined,'heading');
      node('b',top,item.id.toUpperCase());
      button(top,anchor+'-toggle',t(item.removed?'restoreItem':'drop'),()=>{
        change(changeItem(current(),key,item.id,{removed:!item.removed}));
        el(anchor+'-toggle').focus();
      });
      const fields = node('div',row,undefined,'pair');
      const set = changes=>changeItem(current(),key,item.id,changes);
      if (prefix && isFace(kind)) {
        button(row,anchor+'-assign','',()=>{
          change(clearPending(current(),key,item.id));
          el(anchor+'-y').focus();
        }).hidden = true;
      }
      for (const prop of ['x','y']) number(fields,anchor+'-'+prop,prop.toUpperCase(),v=>set({[prop]:v}));
      if (rotates(kind)) select(fields,anchor+'-angle',t('angle'),[0,90],angle=>change(set({angle})));
      row.classList.toggle('removed',item.removed);
      for (const field of fields.querySelectorAll('input,select')) {
        field.disabled = item.removed;
        if (axial && field.id.endsWith('-y')) field.readOnly = true;
        field.setAttribute('aria-label',titleOf(key)+' '+item.id.toUpperCase()+' '+field.closest('label').firstChild.textContent);
      }
    }
    button(panel,key+'-add','+ '+t('addItem'),()=>{
      const next = appendItem(current(),key);
      change(next);
      el(key+'-'+next.blocks.find(b=>b.id===key).items.at(-1).id+'-x').focus();
    }).disabled = items.length>=maxItems || (axial && active(block).length>=(block.grid?maxCount:2));
    const failure = node('p',root,'','fix-failure');
    failure.id = prefix+key+'-failure';
    failure.setAttribute('role','status');
    button(root,key+'-remove',t('removeGroup'),()=>{
      if (confirm(titleOf(key)+' · '+t('removeConfirm'))) {
        open.delete(key);
        change(removeBlock(current(),key));
      }
    }).className = 'remove-group';
  }
  function showPoints(key) {
    el(key+'-points').hidden = !open.has(key);
    const edit = el(key+'-edit');
    edit.textContent = t(open.has(key)?'hidePoints':'move');
    edit.setAttribute('aria-expanded',String(open.has(key)));
  }
  const picker = fixingPicker({project,prefix,el,t,fmt,displayed,node,button,add:({candidate,state})=>{
    const b = candidate.blocks.at(-1);
    if (state==='manual') open.add(b.id);
    change(candidate);
    el(b.id+(state==='manual'?'-add':b.metric?'-metric':'-count')).focus();
  }});
  function render({spec,errors}) {
    picker(spec);
    const blocks = current().blocks || [];
    const draft = current(), modern = hasFinish(draft);
    expand.textContent = t('advanced')+' · '+(draft.adjustment==null?t('defaultValue'):displayed(draft.adjustment)+' mm');
    name.textContent = t('adjustment');
    reset.textContent = t('resetAdjustment');
    reset.disabled = draft.adjustment==null;
    hint.textContent = t('adjustHint');
    finish.textContent = t(draft.base==='lugs'?'lugFinish':modern?'finishHint':'legacyHint');
    input.removeAttribute('aria-invalid');
    if (document.activeElement!==input) input.value = displayed(draft.adjustment??'0');
    const key = JSON.stringify([document.documentElement.lang,modern,blocks.map(b=>[b.id,b.kind,b.pattern,b.target,b.grid,b.preset,b.items.map(i=>[i.id,i.removed])])]);
    if (key!==signature) {
      const focused = document.activeElement;
      const keep = el('groups').contains(focused) && focused.matches('input,select');
      const caret = focused.selectionStart;
      signature = key;
      el('groups').replaceChildren();
      blocks.forEach(build);
      if (keep && document.getElementById(focused.id)) {
        const field = document.getElementById(focused.id);
        field.value = focused.value;
        field.focus({preventScroll:true});
        if (caret!=null) field.setSelectionRange(caret,caret);
      }
    }
    if (action) report(action.key,action.code);
    for (const b of blocks) {
      const k = b.id, kind = b.kind;
      showPoints(k);
      if (kind==='axial') {
        el(k+'-grid').value=b.grid?'panel20':'byCountPattern';
        el(k+'-report').textContent=describeAxial(t,project());
      }
      el(k+'-mode').textContent = t(b.mode)+' · '+active(b).length+'/'+requested(b);
      el(k+'-manual').hidden = b.mode==='auto' || (!rotates(kind)&&!usesPattern(b));
      if (isFace(kind)) {
        const shape = footprint(b,b.angle,0,!!prefix);
        const first = shape.openings[0];
        const info = [t(prefix?'upperFace':'lowerFace')];
        if (kind==='pinlock') {
          info.push(b.mode==='manual'?t('customFace'):t('land')+' Ø'+fmt(2*shape.head)+' mm');
          info.push(t('pilot')+' Ø'+fmt(2*first.radius)+' × '+fmt(first.depth)+' mm');
        } else if (kind==='magnet') info.push('Ø'+fmt(2*first.radius)+' × '+fmt(first.depth)+' mm');
        if (spec) {
          const cuts = spec.zones ? spec.cuts.filter(p=>p.block===k) : [];
          const remaining = cuts.length ? Math.min(...cuts.map(p=>zoneBottom(spec,p))) :
            floorRemaining(spec,shape.openings);
          info.push(remaining<0 ? t('faceMinimum') :
            t('floorLabel')+' '+t(cuts.length?'zoneDatum':prefix?'roofDatum':'baseDatum')+' '+fmt(remaining)+' mm');
        }
        el(k+'-sizes').textContent = info.join(' · ');
      } else if (!isBand(kind)) {
        const c = footprint(b,b.angle,adjustment(draft).delta);
        const info = ['Ø '+fmt(2*c.radius)];
        if (c.flats) info.push(t('flats')+' '+fmt(c.flats));
        if (c.rim) info.push(t('rim')+' Ø '+fmt(2*c.rim));
        if (c.depth) info.push(t(c.flats?'channelHeight':'depthLabel')+' '+fmt(c.depth));
        else if (c.head) info.push(t('headReserve')+' Ø '+fmt(c.head*2));
        if (c.travel) info.push(t('slotTotal')+' '+fmt(c.travel+2*c.radius));
        if (b.target && spec?.tripart?.active) {
          const points=spec.cuts.filter(p=>p.block===k);
          if (points.length) info.push(t('centerRemaining')+' '+fmt(Math.min(...points.map(p=>remaining(spec,p)))));
        }
        el(k+'-sizes').textContent = info.map(s=>s+' mm').join(' · ');
      }
      const set = (id,val)=>{
        const field = el(id);
        field.removeAttribute('aria-invalid');
        if (document.activeElement!==field) field.value = displayed(String(val));
      };
      if (circular.includes(kind)) {
        set(k+'-kind',kind);
        if (prefix && kind==='inserts') {
          set(k+'-target',b.target||'sideLane');
          el(k+'-target').options[1].disabled=!draft.tripart?.active && !b.target;
        }
        if (!b.target) set(k+'-pattern',b.pattern||'byCountPattern');
      }
      if (isBand(kind)) set(k+'-preset',variant(b));
      for (const prop of ['metric','datum','count','angle','span','gap','travel']) if (prop in b && !(prop==='count'&&usesPattern(b))) set(k+'-'+prop,b[prop]);
      for (const item of b.items) for (const axis of rotates(kind)?['x','y','angle']:['x','y'])
        set(k+'-'+item.id+'-'+axis,item[axis]);
      if (prefix && isFace(kind)) for (const {id} of b.items) {
        const assign = el(k+'-'+id+'-assign');
        assign.removeAttribute('aria-invalid');
        const cut = spec?.cuts.find(p=>p.block===k && p.id===id);
        const dest = cut && bodiesFor(spec).find(p=>p.side===faceSide(spec,cut.y));
        assign.hidden = !errors.some(e=>e.block===k && e.id===id && e.code==='pendingFace');
        assign.disabled = !dest || errors.some(e=>e.block===k && e.id===id && e.code==='faceSeam');
        assign.textContent = t('assignFace')+' '+t(dest?.label??'upperFace');
      }
      el(k+'-regenerate').removeAttribute('aria-invalid');
    }
    drawMap(blocks.length || spec?.base.pads || spec?.tube?.band ? spec : null,errors,t,el,titleOf);
  }
  if (resetExample) el('sample').onclick = ()=>resetExample(addBlock(addBlock({...blank(),base:'expanded',width:'50'},'amps'),'ties'));
  return {
    render, clear:()=>report(), reset:()=>{open.clear(); showAdvanced(false); report();},
    focus({block:key,id,field,code}) {
      if (id) {
        open.add(key);
        showPoints(key);
      }
      if (code==='axialBase') return document.querySelector('[name=base][value=minimal]').focus();
      if (field===prefix+'adjustment') showAdvanced(true);
      if (document.getElementById(field).disabled && id)
        el(key+'-'+id+(code==='pendingFace'?'-y':'-toggle')).focus();
      else document.getElementById(field).focus();
    },
  };
}
