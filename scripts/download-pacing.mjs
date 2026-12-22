import { setTimeout as delay } from 'node:timers/promises';

// A fast CI runner can issue a burst of automatic downloads. Pace only the
// test clicks. Every download must still occur and pass its original checks.
let lastStart = -Infinity;
export async function paceDownload(engine) {
  if (engine==='webkit') return;
  await delay(Math.max(0,250-(performance.now()-lastStart)));
  lastStart = performance.now();
}
