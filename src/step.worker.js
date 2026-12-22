import init from 'replicad-opencascadejs';
import wasm from 'replicad-opencascadejs/wasm?url';
import { exportSTEP } from './step-export.js';

// One worker per download. Cancellation also interrupts synchronous OCCT calls.
self.onmessage = async ({data:{id,mode}})=>{
  try {
    const oc = await init({locateFile:()=>wasm,print(){},printErr(){}});
    const model = exportSTEP(oc,mode,(done,total)=>self.postMessage({started:id,done,total}));
    self.postMessage({id,model},[model.data]);
  } catch (error) {
    const capacity = error instanceof RangeError || /memory|capacity|alloc/i.test(error?.message);
    self.postMessage({id,code:capacity?'capacity':'engine'});
  }
};
