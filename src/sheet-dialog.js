import {assemblySheet} from './assembly-sheet.js';

function append(parent,tag,text){
  const node=document.createElement(tag);
  if(text) node.textContent=text;
  parent.append(node);
  return node;
}

export function sheetDialog({t,fmt,version}){
  const el=id=>document.getElementById(id);
  const dialog=el('sheetDialog'),body=el('sheetBody'),button=el('sheet');
  el('sheetPrint').onclick=()=>window.print();
  el('sheetClose').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>button.focus({preventScroll:true}));

  function render(design,r,failure,message){
    const sheet=assemblySheet(design,r,t,fmt);
    const draft=sheet.draft||!!failure;
    body.replaceChildren();
    body.classList.toggle('draft',draft);
    append(body,'p','PICATINNY · '+version+' · ALPHA WOLVES TACTICAL').className='eyebrow';
    append(body,'h2',t('sheet')).id='sheetTitle';
    append(body,'p',t(draft?'sheetDraft':'sheetCurrent')).id='sheetState';
    function list(items,ordered=false){
      const ul=append(body,ordered?'ol':'ul');
      for(const line of items) append(ul,'li',line);
    }
    if(draft) list([...r.errors.map(message),...(failure?[failure]:[])]);
    const n=sheet.count;
    append(body,'h3',draft?t('parts')+' · '+n:n===1?t('taskOne'):t('taskMany').replace('{n}',n));
    if(!draft){
      append(body,'p',t('sheetFiles'));
      const state=el('stepStatus').dataset.state;
      if(['failedStep','stepCapacity'].includes(state)) append(body,'strong',t(state));
    }
    for(const {owner,parts,size} of sheet.groups){
      append(body,'h4',t(owner)+' · '+parts.length);
      if(!draft && size) append(body,'p',size);
      const group=append(body,'ul');
      group.className='sheet-parts';
      for(const part of parts){
        const row=append(group,'li');
        row.dataset.part=part.id;
        append(row,'span',part.name);
        if(!draft) append(row,'code',part.files.join(' · '));
      }
    }
    if(!draft){
      append(body,'h3',t('sheetBuy'));
      if(sheet.supplies.length) list(sheet.supplies.map(s=>t(s.owner)+' · '+s.count+' × '+s.text));
      else append(body,'p',t('sheetNoKit'));
      if(sheet.references.length){
        append(body,'h3',t('sheetRefs'));
        list(sheet.references);
      }
      append(body,'h3',t('sheetSteps'));
      append(body,'p',t('sheetAxes'));
      list(sheet.steps,true);
    }
    append(body,'h3',t('sheetCheck'));
    const checks=r.warnings.filter(w=>draft||!['machineReceiver','customReceiver'].includes(w.code)).map(message);
    if(!draft) checks.push(...sheet.checks);
    if(checks.length) list(checks);
    append(body,'p',t('sheetLimit'));
  }
  return (design,r,failure,message,locked)=>{
    button.disabled=locked;
    if(dialog.open){
      if(locked) dialog.close();
      else render(design,r,failure,message);
    }
    button.onclick=()=>{
      render(design,r,failure,message);
      button.focus({preventScroll:true});
      dialog.showModal();
      dialog.scrollTop=0;
    };
  };
}
