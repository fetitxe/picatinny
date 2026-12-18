import init from 'manifold-3d';
import wasmURL from 'manifold-3d/manifold.wasm?url';
import { generatePlate } from './plate.js';
import { generateRail } from './rail-geometry.js';

let kernel;
self.onmessage = async ({ data: { id, mode } }) => {
  try {
    if (!kernel) {
      kernel = await init({ locateFile: name => name.endsWith('.wasm') ? wasmURL : name });
      kernel.setup();
    }
    const start = performance.now();
    const model = typeof mode === 'string' ? generatePlate(kernel, mode) : generateRail(kernel, mode);
    self.postMessage({ id, model, computeMs: performance.now()-start },
      [model.positions.buffer, model.indices.buffer]);
  } catch (error) {
    const code = ['disconnected', 'mesh', 'dimensions', 'mode'].includes(error.message)
      ? error.message : 'engine';
    self.postMessage({ id, code });
  }
};
