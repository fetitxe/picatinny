import {section,toMM} from './reference.js';
import {jointHeight} from './joint.js';
import {upperZ,cover,closureFor} from './closure.js';
import {axesOf,bodyMinimum} from './fastening.js';
import {resolveDesign,regenerateFastening} from './assembly.js';
const el=id=>document.getElementById(id);
export function fasteningEditor({project,change,fmt,t,displayed}) {
  const count=el('boltCount'), fields=el('boltCenters');
  const current=()=>project().clamp.fastening??{count:1,centers:null};
  for(let i=1;i<=64;i++) count.add(new Option(i,i));
  const edit=(patch,delay=0)=>change({...project().clamp,fastening:{...current(),...patch}},true,delay);
  count.onchange=()=>edit({count:Number(count.value)});
  el('boltEdit').onclick=()=>{
    if(current().centers) return;
    const c=resolveDesign(project()).clamp;
    if(c && !c.axisErrors?.length) edit({centers:axesOf(c).map(String)});
  };
  el('boltReset').onclick=()=>{
    const {candidate,error}=regenerateFastening(project());
    if (error) {
      el('boltResult').textContent=t(error);
      return;
    }
    if(confirm(t('boltConfirm'))) change(candidate);
  };
  return ({clamp,mount})=>{
    const row=current(), manual=row.centers!==null;
    count.value=row.count;count.removeAttribute('aria-invalid');
    const body=project().clamp, c=closureFor(body);
    const limits=bodyMinimum(body);
    if(body.vJoint) limits.height=Math.max(limits.height,jointHeight);
    if(body.secondBolt) limits.height=Math.max(limits.height,upperZ+Math.max(c.headPocket,c.nutPocket)/2+cover-c.bottom);
    const xs=clamp&&!clamp.axisErrors?.length?axesOf(clamp):[];
    const slots=mount?xs.map(x=>mount.index+1+Math.round((x-xs[0])/toMM(section.pitch))):[];
    const detail=xs.length?'X (mm) · '+xs.map(x=>fmt(x)).join(' / '):
      t(!clamp?'checkInputs':manual?'boltReview':'boltSpace');
    const run=clamp?.zones && !manual && !xs.length && row.count===2 && !body.control && !body.secondBolt &&
      clamp.zones.pads.length===2 && clamp.zones.span===10 && !body.zones.centers;
    const hint=run?' '+t('boltExample'):'';
    el('boltResult').textContent=detail+hint+(slots.length?' · '+t('boltSlots')+' '+slots.join(', '):'')+
      ' · '+t('boltMinimum').replace('{w}',fmt(limits.width)).replace('{h}',fmt(limits.height));
    el('boltEdit').disabled=!xs.length;
    el('boltEdit').hidden=manual;
    el('boltReset').hidden=!manual;
    const n=row.centers?.length??0;
    fields.hidden=!n;
    if(fields.childElementCount!==n) {
      fields.replaceChildren();
      for(let i=0;i<n;i++) {
        const label=document.createElement('label'),input=document.createElement('input');
        input.id='boltX'+i;
        label.append('X'+(i+1)+' (mm)',input);
        fields.append(label);
        input.oninput=()=>{
          const centers=current().centers.slice();
          centers[i]=input.value;
          edit({centers},110);
        };
        input.onblur=()=>{input.value=displayed(input.value);};
      }
    }
    row.centers?.forEach((value,i)=>{
      const input=el('boltX'+i);
      if (document.activeElement!==input) input.value=displayed(value);
      input.removeAttribute('aria-invalid');
    });
  };
}
