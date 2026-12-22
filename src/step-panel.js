import { createRunner } from './runner.js';
import { stepPlan,checkStepFile } from './step-file.js';

const el = id=>document.getElementById(id);
export function stepPanel({t,parts,download,current}) {
  const format = el('cadFormat'), message = el('stepStatus');
  let busy = false, active, status, progress = '', timer;
  function refresh() {
    const {ok,plan} = current();
    const cad = format.value==='step', group = plan.parts.length>1;
    parts.present(ok,format.value,busy);
    el('download').disabled = !ok || busy;
    el('downloadLabel').textContent = t(cad?(group?'stepZip':'stepDownload'):(group?'downloadZip':'download'));
    el('stepNote').hidden = !cad;
    message.hidden = !status;
    el('stepText').textContent = status?t(status)+progress:'';
    el('stepCancel').textContent = t(busy?'cancelStep':'dismissStep');
    message.dataset.state = status??'';
  }
  function spawn() {
    const worker = new Worker(new URL('./step.worker.js',import.meta.url),{type:'module'});
    worker.addEventListener('message',({data})=>{
      if (!busy || data.started!==active) return;
      status = 'writingStep';
      progress = ' '+(data.done+1)+' / '+data.total;
      refresh();
    });
    return worker;
  }
  const runner = createRunner(spawn,state=>{
    if (state.status==='pending') {
      active = state.id;
      busy = true;
      status = 'loadingStep';
      refresh();
      return;
    }
    reset();
    if (state.mode.design!==current().design || !current().ok) return;
    if (state.status==='ready') {
      try {
        const {data,type,name} = state.model;
        download(data,type,name);
      } catch { status = 'failedStep'; }
    } else status = state.code==='capacity'?'stepCapacity':'failedStep';
    refresh();
  },60000);
  function reset() {
    clearTimeout(timer);
    runner.dispose();
    busy = false;
    active = status = undefined;
    progress = '';
  }
  format.value = 'stl';
  format.onchange = ()=>{
    reset();
    if (!['stl','step'].includes(format.value)) {
      format.value = 'stl';
      status = 'failedStep';
    }
    refresh();
  };
  el('stepCancel').onclick = ()=>{
    const pending = busy;
    reset();
    if (pending) {
      status = 'cancelledStep';
      timer = setTimeout(()=>{ status = undefined; refresh(); },2500);
    }
    refresh();
  };
  function start(scope) {
    if (busy || !current().ok) return;
    reset();
    const {design,plan} = current();
    const expected = stepPlan(plan,scope,format.value);
    runner.run({design,scope,format:format.value},file=>checkStepFile(expected,file));
  }
  return {reset,refresh,start};
}
