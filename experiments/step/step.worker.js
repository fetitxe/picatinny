import init from 'replicad-opencascadejs';
import wasm from 'replicad-opencascadejs/wasm?url';
import { buildSTEP } from './kernel.js';
import { limits } from './limits.js';

let oc;
self.onmessage = async ({data:{id,mode}})=>{
  try {
    const start = performance.now();
    oc ??= await init({locateFile:()=>wasm,print(){},printErr(){}});
    const initMs = performance.now()-start;
    const memory = ()=>oc.wasmMemory.buffer.byteLength;
    const initialBytes = memory();
    const budget = Math.min(mode.memoryLimit??limits.wasmBytes,limits.wasmBytes);
    if (initialBytes>budget) throw new Error('capacity');
    if (mode.notifyStart) self.postMessage({started:id});
    const {bytes,buildMs,writeMs} = buildSTEP(oc,mode.sample,mode.design);
    const wasmBytes = memory();
    if (wasmBytes>budget) throw new Error('capacity');
    self.postMessage({id,model:{bytes,initMs,buildMs,writeMs,initialBytes,wasmBytes}},[bytes.buffer]);
  } catch(error) {
    const code = ['capacity','unsupported','dimensions','writer','invalid','inventory'].includes(error.message)
      ?error.message:'engine';
    self.postMessage({id,code});
  }
};
