import init from 'manifold-3d';
import wasmURL from 'manifold-3d/manifold.wasm?url';
import { generatePlate } from './plate.js';
import { generateDesign } from './assembly-geometry.js';

let kernel;
self.onmessage = async ({ data: { id, mode } }) => {
  try {
    if (!kernel) {
      kernel = await init({ locateFile: name => name.endsWith('.wasm') ? wasmURL : name });
      kernel.setup();
    }
    const start = performance.now();
    const model = typeof mode === 'string' ? generatePlate(kernel, mode) : generateDesign(kernel, mode);
    self.postMessage({ id, model, computeMs: performance.now()-start },
      (model.parts || [model]).flatMap(p=>[p.positions.buffer,p.indices.buffer]));
  } catch (error) {
    const code = ['disconnected', 'mesh', 'dimensions', 'mode','interference','archive','capacity'].includes(error.message)
      ? error.message : 'engine';
    self.postMessage({ id, code });
  }
};
