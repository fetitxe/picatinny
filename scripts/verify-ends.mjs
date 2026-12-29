import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium,webkit } from 'playwright';
import { endCases } from './end-cases.mjs';
import { serializeDesign } from '../src/project.js';
import { labels } from '../src/rail-strings.js';
import { paceDownload } from './download-pacing.mjs';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = 'artifacts/p2-1e/'+engine;
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4219/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4219,strictPort:true}});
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
  const input = (id,val)=>page.fill('#'+id,String(val));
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
  const samples = new Map(endCases());
  const project = key=>JSON.parse(serializeDesign(samples.get(key)));
  page.on('dialog',d=>d.accept());
  await page.goto(url+'es/');
  await ready();
  for (const side of ['left','right']) {
    assert.equal(await value(side+'Profile'),'smooth');
    assert(await page.isHidden('#'+side+'Profile'));
  }
  await select('left','stop');
  await select('right','free');
  await input('rightLength',10);
  await ready();
  assert.deepEqual(await save(),project('end-mixed'));
  for (const view of ['iso','top','front']) {
    await page.locator('[data-view='+view+']').click();
    await page.locator('#viewport').screenshot({path:out+'/mixed-'+view+'.png'});
  }
  for (const [width,lang] of [[320,'es'],[390,'en'],[1440,'es']]) {
    await page.setViewportSize({width,height:844});
    await select('lang',lang);
    const report=await page.textContent('#endReport');
    assert(report.includes(labels[lang].stopShape));
    assert(report.includes(labels[lang].freeShape.split('{land}')[1]));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('#ends').locator('..').screenshot({path:out+'/ends-'+lang+width+'.png'});
  }
  checks.push('smooth defaults, mixed ends, ES/EN at 320/390/1440');
  await input('leftLength','4,9999');
  assert(await page.isDisabled('#download'));
  const conflict=await save();
  assert.equal(conflict.rail.leftLength,'4.9999');
  await select('leftProfile','straight');
  await ready();
  await select('left','none');
  await select('left','stop');
  assert.equal(await value('leftProfile'),'straight');
  assert.equal(await value('rightProfile'),'smooth');
  await load(conflict);
  assert(await page.isDisabled('#download'));
  assert.deepEqual(await save(),conflict);
  await input('leftLength','5');
  await ready();
  for (const ext of ['stl','step']) {
    await select('cadFormat',ext);
    await ready();
    await writeFile(out+'/mixed.'+ext,await download('download'));
  }
  checks.push('4.9999 conflict, side persistence, reload and repair, mixed STL and STEP');
  await load(JSON.parse(await readFile('docs/ejemplo-p2-1d.json','utf8')));
  await ready();
  const prior=await save();
  assert.equal(prior.schema,22);
  for (const side of ['left','right']) {
    assert.equal(await value(side+'Profile'),'straight');
    assert.equal(prior.rail[side+'Profile'],undefined);
  }
  const assembly=project('end-slide3');
  await load(assembly);
  await ready();
  assert.deepEqual(await save(),assembly);
  for (const ext of ['stl','step']) {
    await select('cadFormat',ext);
    await ready();
    await writeFile(out+'/assembly-'+ext+'.zip',await download('download'));
  }
  checks.push('straight v15 to v22, free end, two seats, segmented three-piece Clamp and removable stop');
  assert.deepEqual(errors,[]);
  console.log(engine,browser.version(),checks);
  await writeFile(out+'/checks.json',JSON.stringify({engine,version:browser.version(),checks,errors},null,2));
} finally {
  await browser?.close();
  await server.close();
}
