import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve,dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { serializeDesign } from '../../src/project.js';
import { assembly } from '../../scripts/step-cases.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const out = resolve(root,'../../artifacts/p1-11');
const url = 'http://127.0.0.1:4215/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4215,strictPort:true}});
try {
  for (const profile of ['desktop','limited']) {
    const limited = profile==='limited';
    const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader',
      ...(limited?['--js-flags=--wasm-max-mem-pages=1600']:[])]});
    try { await monitorChrome(profile,browser,limited); }
    finally { await browser.close(); }
  }
} finally { await server.close(); }

async function monitorChrome(profile,browser,limited) {
  const cdp = await browser.newBrowserCDPSession();
  const {processInfo} = await cdp.send('SystemInfo.getProcessInfo');
  const pid = processInfo.find(p=>p.type==='browser').id;
  const monitor = spawn('python',[resolve(root,'memory.py'),String(pid),profile],
    {windowsHide:true,stdio:['pipe','pipe','inherit']});
  try {
    await measure(profile,browser,limited,monitor);
  } finally { monitor.stdin.end(); }
}

async function measure(profile,browser,limited,monitor) {
  const lines = createInterface({input:monitor.stdout})[Symbol.asyncIterator]();
  async function memory(command) {
    if (command) monitor.stdin.write(command+'\n');
    const {value,done} = await lines.next();
    assert(!done,'Python memory sampler stopped');
    return JSON.parse(value);
  }
  const environment = await memory();
  assert(environment.ready);
  if (limited) assert.equal(environment.cores,1);
  const page = await browser.newPage({viewport:limited?{width:390,height:844}:{width:1400,height:950}});
  const unsupported = [];
  await page.route('**/*',route=>{
    const href = route.request().url();
    if (href.startsWith(url) || href.startsWith('blob:')) return route.continue();
    unsupported.push(href);
    return route.abort();
  });
  await page.goto(url);
  await page.waitForSelector('#download:enabled');
  await page.setInputFiles('#file',{name:'sample.json',mimeType:'application/json',
    buffer:Buffer.from(serializeDesign(assembly))});
  await page.waitForSelector('#stl-clamp_center:enabled');
  await page.selectOption('#cadFormat','step');
  const times = [];
  await memory('start');
  for (let i=0;i<6;i++) {
    const then = performance.now();
    // The STEP worker has a 60 s deadline. A 15 s mesh deadline here
    // discards successful CAD measurements on the single-core profile.
    const [item] = await Promise.all([page.waitForEvent('download',{timeout:60000}),page.click('#download')]);
    assert.equal(item.suggestedFilename(),'picatinny_assembly_step_mm.zip');
    assert((await readFile(await item.path())).length>900000);
    times.push(performance.now()-then);
    await item.delete();
  }
  await page.waitForTimeout(500);
  const bytes = await memory('end');
  assert.deepEqual(unsupported,[]);
  const report = {profile,environment,bytes,times};
  await writeFile(resolve(out,profile+'-memory.json'),JSON.stringify(report,null,2)+'\n');
  console.log(report);
}
