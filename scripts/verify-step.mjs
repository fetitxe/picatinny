import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium,webkit } from 'playwright';
import { preview } from 'vite';
import { labels } from '../src/rail-strings.js';
import { parseDesign,serializeDesign } from '../src/project.js';
import { assembly } from './step-cases.mjs';

const engine = process.env.RAIL_BROWSER || 'chrome';
const profile = process.env.STEP_MEMORY || engine;
const pages = {limited:1600,oom:1599}[profile];
const out = resolve('artifacts/p1-11',profile);
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4214/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4214,strictPort:true}});
let browser,page;
const report = {engine,errors:[],tests:[],files:[]};
const click = id=>page.click('#'+id);
const ready = ()=>page.waitForSelector('#download:enabled');
const text = id=>page.textContent('#'+id);
const same = (a,b)=>assert(a.equals(b),'download changed');
const count = async n=>assert.equal(await page.locator('.part-row').count(),n);
async function download(id,name,filename=name) {
  await page.locator('#'+id).scrollIntoViewIfNeeded();
  const event = page.waitForEvent('download');
  const [,item] = await Promise.all([click(id),event]);
  const data = await readFile(await item.path());
  if (name) {
    assert.equal(item.suggestedFilename(),name);
    await writeFile(resolve(out,filename),data);
    report.files.push(filename);
  }
  return data;
}
async function load(data) {
  await page.setInputFiles('#file',{name:'draft.json',mimeType:'application/json',buffer:data});
  await page.waitForFunction(msg=>document.querySelector('#fileNotice').textContent===msg,labels.es.loaded);
}
try {
  browser = engine==='webkit'?await webkit.launch():await chromium.launch({
    channel:engine,args:['--enable-unsafe-swiftshader',...(pages?['--js-flags=--wasm-max-mem-pages='+pages]:[])],
  });
  report.version = browser.version();
  const context = await browser.newContext({viewport:{width:1440,height:1100},hasTouch:true,acceptDownloads:true});
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>report.errors.push(String(e)));
  let blocked = false, transfers = 0, downloads = 0;
  page.on('download',()=>downloads++);
  page.on('console',m=>{ if (process.env.STEP_DEBUG) console.log(m.text().slice(0,200)); });
  await context.route('**/*',route=>{
    const r = route.request(),href = r.url();
    if (href.startsWith('blob:')) return route.continue();
    if (!href.startsWith(url) || /[?#]/.test(href) || r.method()!=='GET') {
      report.errors.push(href);
      return route.abort();
    }
    if (/replicad.*\.wasm/.test(href)) {
      transfers++;
      if (blocked) return route.abort();
    }
    return route.continue();
  });
  await page.goto(url+'es/');
  await ready();
  report.readyMs = await page.evaluate(()=>performance.now());
  const format = value=>page.selectOption('#cadFormat',value);
  const check = async (label='')=>{
    assert.equal(await page.inputValue('#cadFormat'),'step');
    assert.equal(await text('stl-rail'),'STEP ↓');
    assert.equal(await page.locator('#stepStatus').isVisible(),false,label);
  };
  const failed = async ()=>{
    await page.waitForSelector('#stepStatus:is([data-state="failedStep"],[data-state="stepCapacity"])');
    assert(await page.isEnabled('#save'));
    assert(await page.isEnabled('#download'));
    assert.equal(await page.getAttribute('#status','data-state'),'ready');
  };
  const group = 'picatinny_assembly_step_mm.zip';
  const single = 'picatinny_rail_mm.step';
  assert.equal(await page.inputValue('#cadFormat'),'stl');
  const stl = await download('download','picatinny_rail_mm.stl');
  await format('step');
  assert.equal(transfers,0);
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource')
    .filter(r=>/replicad|step\.worker/.test(r.name)).length),0);
  report.tests.push('STL initial, engine deferred until download');
  const cold = performance.now();
  if (pages) {
    const cap = await page.evaluate(n=>{
      new WebAssembly.Memory({initial:n});
      try { new WebAssembly.Memory({initial:n+1}); return false; } catch { return true; }
    },pages);
    assert(cap);
  }
  if (profile==='oom') {
    await click('download');
    await failed();
    report.message = await text('stepText');
    await format('stl');
    same(stl,await download('download'));
    report.tests.push('real allocation failure and unchanged STL');
  } else {
    const step = await download('download',single);
    report.coldMs = performance.now()-cold;
    assert(step.toString('ascii').includes('MANIFOLD_SOLID_BREP('));
    assert(transfers>0);
    await check();
    const before = downloads;
    await click('download');
    await page.waitForSelector('#stepCancel:visible');
    assert(await page.isDisabled('#stl-rail'));
    const start = performance.now();
    await click('stepCancel');
    report.cancelMs = performance.now()-start;
    assert.equal(await text('stepText'),labels.es.cancelledStep);
    await ready();
    await click('download');
    await page.fill('#count','0');
    await page.waitForSelector('#status[data-state=error]');
    assert(await page.isDisabled('#download'));
    assert(await page.isDisabled('#stl-rail'));
    assert(await page.isHidden('#stepStatus'));
    await page.fill('#count','6');
    await ready();
    await click('download');
    await format('stl');
    await page.waitForTimeout(450);
    assert.equal(downloads,before);
    same(stl,await download('download'));
    report.tests.push('cancel, invalid revision, format change and no stale download');
    await page.reload();
    await ready();
    await load(Buffer.from(serializeDesign(assembly)));
    await ready();
    await count(7);
    const original = await download('download','picatinny_assembly_mm.zip');
    const json = await download('save','picatinny_assembly_mm.json');
    assert.deepEqual(parseDesign(json.toString()),assembly);
    await format('step');
    await page.fill('#controlTravel','45');
    await click('toggle-clamp_left');
    // Cancel after at least one complete body, with more still pending.
    const seen = downloads;
    await click('download');
    await page.waitForFunction(()=>/[2-6] \/ 7$/.test(document.querySelector('#stepText').textContent));
    await page.locator('#stepCancel').press('Enter');
    await ready();
    assert.equal(await text('stepText'),labels.es.cancelledStep);
    assert.equal(seen,downloads);
    const first = performance.now();
    const progress = page.waitForSelector('#stepStatus[data-state=writingStep]');
    await download('download',group);
    await progress;
    report.assemblyMs = performance.now()-first;
    assert.equal(seen+1,downloads);
    await check();
    await click('showAll');
    await click('exploded');
    await page.locator('#viewRange').press('End');
    for (const owner of ['rail','clamp','aux'])
      await download(owner+'Zip','picatinny_'+owner+'_step_mm.zip');
    await click('sectionView');
    await page.click('[data-axis="0"]');
    await click('isolate-clamp_center');
    await download('download',group,'section.zip');
    await download('stl-rail',single,'hidden.step');
    await download('stl-clamp_center','picatinny_clamp_center_mm.step');
    report.tests.push('assembly, all groups and single parts, hidden, isolated, section, exploded and handle');
    await page.selectOption('#lang','en');
    assert.equal(await text('downloadLabel'),labels.en.stepZip);
    for (const width of [320,390,768,1152,1440]) {
      await page.setViewportSize({width,height:900});
      const overflow = await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert(overflow<=1,width+'px overflow '+overflow);
      if (width===390 || width===1440) {
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.screenshot({path:resolve(out,width+'.png')});
      }
    }
    report.tests.push('EN and ES, responsive 320–1440');
    blocked = true;
    const previous = downloads;
    await click('download');
    await failed();
    assert.equal(previous,downloads);
    same(json,await download('save'));
    await format('stl');
    same(original,await download('download'));
    assert((await download('stl-rail')).length>84);
    blocked = false;
    await format('step');
    await download('stl-tube_bridge','picatinny_tube_bridge_mm.step');
    report.tests.push('blocked CAD engine, JSON, STL, unchanged ZIP, STEP retry');
    assert(report.coldMs<15000 && report.assemblyMs<15000 && report.cancelMs<1000);
  }
  const persisted = await page.evaluate(()=>({
    keys:Object.keys(localStorage),session:Object.keys(sessionStorage),
  }));
  assert(persisted.keys.every(k=>k==='picatinny.language'));
  assert.deepEqual(persisted.session,[]);
  report.transfers = transfers;
  assert.deepEqual(report.errors,[]);
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(engine,report.version,report.tests.length,'groups',report.files.length,'files',report.readyMs,report.coldMs);
} catch(error) {
  console.error(engine,report.errors,report.tests,await page?.textContent('#stepText'),await page?.textContent('#errors'),await page?.textContent('#fileNotice'));
  await page?.screenshot({path:resolve(out,'failure.png')});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
