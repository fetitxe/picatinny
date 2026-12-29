import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium,webkit } from 'playwright';
import { metricCases } from './metric-cases.mjs';
import { serializeDesign } from '../src/project.js';
import { labels } from '../src/rail-strings.js';
import { paceDownload } from './download-pacing.mjs';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = 'artifacts/p2-5a/'+engine;
await mkdir(out,{recursive:true});
const port = {chrome:4223,msedge:4224,webkit:4225}[engine];
const url = 'http://127.0.0.1:'+port+'/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
let browser;
try {
  browser = engine==='webkit'?await webkit.launch():await chromium.launch({
    channel:engine,args:['--enable-unsafe-swiftshader'],
  });
  const errors = [],checks = [];
  const page = await browser.newPage({viewport:{width:1440,height:1000},hasTouch:true,acceptDownloads:true});
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',route=>{
    const r = route.request(),href = r.url();
    if (href.startsWith('blob:') || (href.startsWith(url) && r.method()==='GET' && !/[?#]/.test(href)))
      return route.continue();
    errors.push(href);
    return route.abort();
  });
  const ready = ()=>page.waitForSelector('#download:enabled');
  const click = id=>page.click('#'+id);
  const select = (id,val)=>page.selectOption('#'+id,val);
  const load = async project=>{
    await page.setInputFiles('#file',{name:'draft.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
    await page.waitForSelector('#fileNotice.good');
  };
  const download = async(id='save')=>{
    await paceDownload(engine);
    const event = page.waitForEvent('download');
    await click(id);
    return readFile(await (await event).path());
  };
  const save = async()=>JSON.parse(await download());

  const value = id=>page.inputValue('#'+id);
  const samples = new Map(metricCases());
  const project = key=>JSON.parse(serializeDesign(samples.get(key)));
  await page.goto(url+'es/');
  await ready();
  await page.click('[data-context=clamp]');
  page.on('dialog',d=>d.accept());
  await click('onlyClamp');
  await ready();
  assert.equal(await value('control'),'standard');
  await select('control','m3');
  await ready();
  assert.equal((await save()).clamp.bolt,'M3');
  for (const [width,lang] of [[320,'es'],[390,'en'],[1440,'es']]) {
    await page.setViewportSize({width,height:844});
    await select('lang',lang);
    assert.equal(await page.textContent('#boltHint'),labels[lang].smallBoltInfo);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('#closure').screenshot({path:out+'/bolt-'+lang+width+'.png'});
  }
  for (const key of ['knob','cam','standard']) {
    await select('control',key);
    await ready();
    const {clamp}=await save();
    assert.equal(clamp.bolt,undefined);
    assert.equal(clamp.control,key==='standard'?undefined:key);
    await select('control','m3');
    await ready();
  }
  checks.push('default, ES/EN, mobile, M4 controls');
  await load(JSON.parse(await readFile('docs/ejemplo-p2-4.json','utf8')));
  await ready();
  const prior=await save();
  assert.equal(prior.schema,22);
  assert.equal(prior.clamp.bolt,undefined);
  const tight=project('metric-tight3');
  await load(tight);
  await ready();
  await page.click('[data-context=clamp]');
  assert.match(await page.textContent('#zoneDetails'),/M3/);
  assert.match(await page.textContent('#mountInfo'),/M3/);
  await select('control','standard');
  await page.waitForSelector('#status[data-state=error]');
  assert(await page.isDisabled('#download'));
  assert.equal(await page.locator('.part-row button:enabled,#clampZip:enabled,#railZip:enabled').count(),0);
  const draft=await save();
  assert.deepEqual(draft.clamp.blocks,tight.clamp.blocks);
  await load(draft);
  await page.waitForSelector('#status[data-state=error]');
  await page.click('[data-context=clamp]');
  await select('control','m3');
  await ready();
  assert.deepEqual(await save(),tight);
  checks.push('v19 to v22, M3 to M4 conflict, blocked CAD, recovery');
  for (const key of ['metric-solo0','metric-center1','metric-end2','metric-tight3']) {
    const name=key;
    const sample=project(key);
    await load(sample);
    await ready();
    assert.deepEqual(await save(),sample);
    for (const ext of ['stl','step']) {
      await select('cadFormat',ext);
      await ready();
      await writeFile(out+'/'+name+'-'+ext+'.zip',await download('download'));
    }
  }
  checks.push('four architectures, STL and STEP ZIP');
  assert.deepEqual(errors,[]);
  console.log(engine,browser.version(),checks);
  await writeFile(out+'/checks.json',JSON.stringify({engine,version:browser.version(),checks,errors},null,2));
} finally {
  await browser?.close();
  await server.close();
}
