import {downloadSummary} from './download-summary.js';
import {groupName} from './fixing-picker.js';
const el=id=>document.getElementById(id);
const short={clampBody:'body',objectFixings:'attachments',closure:'shortClosure',
  appendage:'shortApp',zoneLayout:'shortZones'};
export function goTo(section) {
  section.tabIndex=-1;
  section.focus({preventScroll:true});
  section.scrollIntoView({block:'start'});
}
export function describeDownload(design,resolution,t) {
  const {total,byPart}=downloadSummary(design,resolution,t);
  const output=el('downloadContents');
  const summary=resolution.errors.length?total:
    (byPart.size>1?'ZIP · '+t('allParts')+' ('+byPart.size+')':'')+(byPart.size>1?' · ':'')+total;
  if(output.textContent!==summary) output.textContent=summary;
  for(const entry of resolution.inventory.parts) {
    const note=el('contents-'+entry.id);
    note.textContent=byPart.get(entry.id)??t('draftOnly');
  }
  for(const owner of ['rail','clamp','aux']) {
    const ids=resolution.inventory.parts.filter(p=>p.owner===owner).map(p=>'contents-'+p.id);
    const zip=el(owner+'Zip');
    if(ids.length) zip.setAttribute('aria-describedby',ids.join(' '));
    else zip.removeAttribute('aria-describedby');
  }
}
export function editNavigation(key,design,t) {
  const panel=el(key+'Panel'), draft=design[key], nav=el('jump'), summary=el('appliedSummary');
  const blocks=draft?.blocks??[], tube=draft?.tube;
  summary.hidden=panel.hidden||key==='aux';
  nav.setAttribute('aria-label',t('editSection'));
  const buttons=[];
  const link=(name,target)=>{
    const b=document.createElement('button');
    b.type='button';
    b.textContent=t(name);
    b.onclick=()=>goTo(target);
    buttons.push(b);
  };
  if(!panel.hidden) {
    for(const legend of panel.querySelectorAll(':scope > fieldset > legend')) {
      const field=legend.parentElement, title=legend.dataset.text;
      if(field.hidden) continue;
      link(short[title]??title,field);
      if(title==='base') link('shortTube',panel.querySelector('.tube-option'));
    }
    if(blocks.length) link('editGroups',el(key==='rail'?'groups':'obj-groups'));
  }
  link('goView',document.querySelector('.preview'));
  // Keep the keyboard focus stable while dimensions are being edited.
  const signature=key+buttons.map(b=>b.textContent).join('/');
  if(nav.dataset.signature!==signature) {
    nav.dataset.signature=signature;
    const menu=document.createElement('select');
    menu.id='jumpSection';
    menu.setAttribute('aria-label',t('editSection'));
    menu.add(new Option(t('editSection'),''));
    buttons.slice(0,-1).forEach((b,index)=>menu.add(new Option(b.textContent,String(index))));
    menu.onchange=()=>{
      if(menu.value==='') return;
      const button=buttons[Number(menu.value)];
      menu.value='';
      button.click();
    };
    menu.hidden=buttons.length===1;
    nav.replaceChildren(menu,...buttons);
  }
  if(summary.hidden) return;
  const items=blocks.map(b=>groupName(t,blocks,b.id)+' × '+b.items.filter(i=>!i.removed).length);
  if(tube?.enabled) {
    items.push(t('shortTube')+' Ø'+tube.diameter+' mm');
    if(tube.band) items.push(t('tubeBand'));
    if(tube.loops?.enabled) items.push(t('tubeLoops')+' × '+tube.loops.count);
  }
  if(key==='clamp') {
    items.unshift(t('shortClosure')+' × '+((draft.fastening?.count??1)+Number(!!draft.secondBolt)));
    if(draft.hook?.enabled||draft.bracket?.enabled) items.push(el('appendage').selectedOptions[0]?.textContent);
  }
  summary.textContent=t('applied')+' · '+(items.join(' / ')||t('bare'));
}
