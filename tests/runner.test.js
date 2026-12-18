import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRunner } from '../src/runner.js';
import { strings } from '../src/strings.js';

function control(limit) {
  const workers = [], events = [];
  const runner = createRunner(() => {
    const worker = {
      stopped: false, postMessage(input) { this.input = input; },
      terminate() { this.stopped = true; },
      reply(data={model:{}}) { this.onmessage({data: { id: this.input.id, ...data }}); },
    };
    workers.push(worker);
    return worker;
  }, event => events.push(event), limit);
  return { ...runner, workers, events };
}

test('new revisions cancel pending work, reject stale replies and invalidate the last download', () => {
  const r = control();
  r.run('through');
  const [first] = r.workers;
  first.reply();
  assert.equal(r.current().id,1);
  r.run('split');
  assert.equal(r.current(),null);
  r.run('flush');
  assert.equal(first.stopped,true);
  first.reply();
  assert.equal(r.current(),null);
  const next = r.workers[1];
  next.reply({id: 1, model: {}});
  assert.equal(r.current(),null);
  next.reply();
  assert.equal(r.current().mode,'flush');
  first.reply({code:'disconnected'});
  assert.equal(r.current().id,3);
  assert.deepEqual(r.events.map(e => e.status), ['pending','ready','pending','pending','ready']);
  r.dispose();
  assert.equal(next.stopped,true);
  assert.equal(r.current(),null);
});

test('disconnected mesh blocks downloads until a later valid revision', () => {
  const r = control();
  r.run('through'); r.workers[0].reply();
  r.run('split'); r.workers[0].reply({code:'disconnected'});
  assert.equal(r.events.at(-1).code,'disconnected');
  assert.equal(r.current(),null);
  r.run('through'); r.workers[0].reply();
  assert.equal(r.current().id,3);
  r.dispose();
});

test('worker crash and message error invalidate the model and allow restart', () => {
  const r = control();
  for (const type of ['onerror','onmessageerror']) {
    r.run('through');
    const worker = r.workers.at(-1);
    worker[type]();
    assert.equal(worker.stopped,true);
    assert.equal(r.current(),null);
    assert.equal(r.events.at(-1).code,'engine');
  }
  r.run('through'); r.workers.at(-1).reply();
  assert.equal(r.current().id,3);
  r.dispose();
});

test('timeout discards late results', async () => {
  const r = control(5);
  r.run('flush');
  await new Promise(resolve => setTimeout(resolve,25));
  assert.equal(r.events.at(-1).code,'timeout');
  assert.equal(r.workers[0].stopped,true);
  r.workers[0].reply();
  assert.equal(r.current(),null);
});

test('worker blocked at startup is a recoverable error', () => {
  const events=[];
  const r = createRunner(() => { throw new Error('blocked'); }, e=>events.push(e));
  r.run('through');
  assert.equal(events.at(-1).code,'engine');
  assert.equal(r.current(),null);
});

test('both languages cover controls and model states', () => {
  assert.deepEqual(Object.keys(strings.es).sort(), Object.keys(strings.en).sort());
  const html = readFileSync(new URL('../plate.html',import.meta.url),'utf8');
  for (const [,key] of html.matchAll(/data-text="(.*?)"/g)) assert.ok(strings.es[key]);
  for (const key of ['ready','error','timeout','disconnected','webgl','engine','mismatch','retry'])
    assert.ok(strings.en[key] && strings.es[key]);
});
