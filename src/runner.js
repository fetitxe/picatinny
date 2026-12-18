/** A pending calculation owns the worker. Only the current revision may export. */
export function createRunner(spawn, notify, timeoutMs = 15000) {
  let worker, timer, id = 0, result = null, pending = false;
  function stop() {
    clearTimeout(timer);
    worker?.terminate();
    worker = undefined;
    pending = false;
    result = null;
  }
  function run(mode,validate) {
    if (pending) stop();
    const revision = ++id;
    const start = performance.now();
    pending = true;
    result = null;
    notify({ status: 'pending', id, mode });
    function finish(data) {
      if (!pending || revision !== id || data.id !== revision) return;
      clearTimeout(timer);
      pending = false;
      if (!data.code && data.model && validate) {
        try { validate(data.model); }
        catch (error) {
          data = { code:['capacity','mesh','archive'].includes(error.message)?error.message:'engine' };
        }
      }
      if (data.code || !data.model) {
        const code = data.code || 'engine';
        if (code === 'engine' || code === 'timeout') stop();
        notify({ status: 'error', code, id, mode });
      } else {
        result = { ...data, id, mode, elapsedMs: performance.now()-start, status: 'ready' };
        notify(result);
      }
    }
    try {
      worker ??= spawn();
      worker.onmessage = event => finish(event.data);
      worker.onerror = worker.onmessageerror = () => finish({ id: revision, code: 'engine' });
      timer = setTimeout(() => finish({ id: revision, code: 'timeout' }), timeoutMs);
      worker.postMessage({ id, mode });
    } catch {
      finish({ id: revision, code: 'engine' });
    }
  }
  function invalidate() {
    result = null;
    if (pending) stop();
  }
  return { run, invalidate, current: () => result, dispose: stop };
}
