import {circular,isBand,maxCount,rotates,screws,usesPattern,variant} from './fixing-catalog.js';

// Both the proposal and an installed group edit the same domain object.
// All distances stay as typed strings until the dimensional checks.
const changes={
  pattern:v=>v==='amps'?v:null, grid:v=>v==='panel20'?20:null,
  target:v=>v==='center'?v:null, preset:v=>v==='ties'?'t50r':'custom',
  count:Number, angle:Number,
};
export function operationForm({parent,node,t,displayed,prefix,key,onChange}) {
  const inputs=new Map();
  const creating=key==='new';
  function field(prop,label,choices) {
    const row=node('label',parent);
    const caption=node('span',row);
    const wrap=choices?row:node('span',row,undefined,'input');
    const control=node(choices?'select':'input',wrap);
    control.id=prefix+key+'-'+prop;
    const update=()=>onChange({[prop]:changes[prop]?changes[prop](control.value):control.value},choices?0:110);
    if(choices) {
      for(const value of choices) node('option',control).value=value;
      control.onchange=update;
    } else {
      node('small',wrap,'mm');
      control.autocomplete='off';
      control.inputMode='decimal';
      control.oninput=update;
      control.onblur=()=>{ control.value=displayed(control.value); };
    }
    inputs.set(prop,{control,caption,row,label,choices});
  }
  if(!creating) {
    field('kind','variant',circular);
    field('preset','preset',['ties','straps']);
  }
  field('target','insertTarget',['sideLane','center']);
  field('style','seatType',['counterbore','countersink','holes','slots','inserts','nuts']);
  field('metric','metric',Object.keys(screws));
  field('datum','axialDatum',['floor','crest']);
  field('pattern','fixLayout',['byCountPattern','amps']);
  field('grid','fixLayout',['byCountPattern','panel20']);
  field('count','quantity',Array.from({length:maxCount},(_,i)=>i+1));
  field('angle','angle',[0,90]);
  for(const name of ['span','gap','travel']) field(name,name);
  let language;
  return (block,spec)=>{
    const {kind}=block, axial=kind==='axial', circle=circular.includes(kind);
    const values={
      kind:circle?kind:null, preset:isBand(kind)?variant(block):null,
      target:prefix && kind==='inserts'?(block.target??'sideLane'):null,
      style:axial?(block.style??'counterbore'):null,metric:block.metric,
      datum:axial && (block.style??'counterbore')==='counterbore'?block.datum:null,
      pattern:circle && !block.target?(block.pattern??'byCountPattern'):null,
      grid:axial?(block.grid?'panel20':'byCountPattern'):null,
      count:usesPattern(block)?null:block.count,angle:rotates(kind)||usesPattern(block)?block.angle:null,
      span:block.span,gap:block.gap,travel:block.travel,
    };
    for(const [name,{control,caption,row,label,choices}] of inputs) {
      if(language!==document.documentElement.lang && choices) {
        for(const opt of control.options) {
          const v=opt.value;
          opt.textContent=name==='angle'?v+'°':['count','metric'].includes(name)?v:t(v==='center'?'centerBody':v);
        }
      }
      caption.textContent=t(name==='span'&&kind==='tape'?'tapeSpan':label);
      const value=values[name];
      row.hidden=value==null;
      control.removeAttribute('aria-invalid');
      if(name==='target') control.options[1].disabled=!spec?.tripart?.active && !block.target;
      if(name==='count') {
        if(block.grid && control.options[0].value==='1') control.options[0].remove();
        if(!block.grid && control.options[0].value!=='1') control.prepend(new Option('1','1'));
      }
      if(row.hidden) continue;
      if(choices) control.value=String(value);
      else if(document.activeElement!==control) control.value=displayed(value);
    }
    language=document.documentElement.lang;
  };
}

export function explainLimit({code,field,min,max},t,fmt) {
  if(!field) return code?t(code).replace('{min}',fmt(min)).replace('{max}',fmt(max)):'';
  const name=field.startsWith('lug-') ?
    t(field.includes('negative')?'lugNegative':'lugPositive')+' · '+t(field.endsWith('span')?'lugSpan':'lugReach') : t(field);
  return t('minimumFor').replace('{field}',name).replace('{min}',fmt(min));
}
