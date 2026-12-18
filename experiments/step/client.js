import { createRunner } from '../../src/runner.js';
import { limits } from './limits.js';

let pending,started;
function spawn() {
  const worker = new Worker(new URL('./step.worker.js',import.meta.url),{type:'module'});
  worker.addEventListener('message',event=>{
    if (event.data.started) started?.();
  });
  return worker;
}
const runner = createRunner(
  spawn,
  state=>{
    if (state.status==='pending') return;
    const {id,code,elapsedMs,model} = state;
    pending?.({id,code,elapsedMs,...model});
    pending = null;
  },limits.desktopMs,
);

window.study = {
  starting() { return new Promise(resolve=>{started=resolve;}); },
  run(mode) {
    return new Promise(resolve=>{
      pending?.({code:'cancelled'});
      pending = resolve;
      runner.run(mode);
    });
  },
  reset() {
    runner.dispose();
    pending?.({code:'cancelled'});
    pending = null;
  },
  current:()=>runner.current()?.id??null,
};
