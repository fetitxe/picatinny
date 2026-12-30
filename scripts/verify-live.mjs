import { legacySTL } from './legacy-stl.mjs';
// Read-only smoke test of the deployed app. No designs or synthetic metrics leave the browser.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const local = process.argv.includes('--local');
const url = local?'http://127.0.0.1:4186/picatinny/':'https://fetitxe.github.io/picatinny/';
const out = resolve('artifacts/p1-12',local?'preview':'pages');
const version = JSON.parse(await readFile('package.json')).version;
const sha = data=>createHash('sha256').update(data).digest('hex');
const example = 'public/example-project.json';
const baseline = 'c1fa9829a0fe87c09979670db7e00dd4bc687f001bf61fcb84ac9b1be4635665';
await mkdir(out,{recursive:true});
const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const report = {url,chrome:browser.version(),visits:[]};
let collection;
try {
  for (const suffix of ['', '?analytics=off']) {
    const context = await browser.newContext({serviceWorkers:'block'});
    const page = await context.newPage();
    const resources = [], errors = [], metrics = [];
    page.setDefaultTimeout(60000);
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('response',response=>{
      if (response.url().startsWith(url)) resources.push({
        path:response.url().slice(url.length),status:response.status(),type:response.headers()['content-type'],
      });
    });
    await context.route('**/*',route=>{
      const req = route.request();
      if (req.url().startsWith('blob:')) return route.continue();
      if (req.url()==='https://gateway.umami.is/api/send') {
        metrics.push(req.postDataJSON().payload.name || 'visit');
        return route.abort();
      }
      if (!req.url().startsWith(url) || req.method()!=='GET' || (req.url().includes('?') && req.url()!==url+'es/?analytics=off')) {
        errors.push(req.method()+' '+req.url());
        return route.abort();
      }
      return route.continue();
    });
    await page.goto(url+'es/'+suffix,{waitUntil:'domcontentloaded'});
    const ready = ()=>page.locator('body:has(#status[data-state=ready]) #download:enabled').waitFor();
    await ready();
    assert.equal(page.url(),url+'es/'+suffix);
    assert.equal(await page.textContent('#release'),version);
    assert.equal(await page.inputValue('#cadFormat'),'stl');
    assert.equal(await page.locator('#viewport canvas').count(),1);
    assert.equal(await page.textContent('[data-text=diagram]'),'Esquema sin escala');
    assert.equal(await page.getAttribute('[data-text=support]','href'),'https://ko-fi.com/alphawolves');
    await page.selectOption('#lang','en');
    assert.equal(await page.textContent('[data-text=diagram]'),'Diagram not to scale');
    const state = await page.textContent('#analyticsState');
    await page.locator('summary[data-text=guide]').click();
    const download = async selector=>{
      const event = page.waitForEvent('download');
      await page.click(selector);
      return readFile(await (await event).path());
    };
    const json = await download('[data-text=exampleProject]');
    assert.deepEqual(JSON.parse(json),JSON.parse(await readFile(example)));
    await page.setInputFiles('#file',{name:'example.json',mimeType:'application/json',buffer:json});
    await page.locator('#fileNotice.good').waitFor();
    await ready();
    const zip = await download('#download');
    assert.equal(sha(legacySTL(zip)),baseline);
    assert(!resources.some(r=>r.path.includes('replicad')));
    const latest = await download('a[download][href="/picatinny/example-complete.json"]');
    assert.deepEqual(JSON.parse(latest),JSON.parse(await readFile('public/example-complete.json')));
    await page.setInputFiles('#file',{name:'v23.json',mimeType:'application/json',buffer:latest});
    await page.locator('.part-row').nth(6).waitFor({state:'attached'});
    await ready();
    assert.equal(await page.locator('.part-row').count(),7);
    await page.click('#select-clamp_center');
    assert.equal(await page.getAttribute('#select-clamp_center','aria-pressed'),'true');
    const assembly = await download('#download');
    assert.equal(sha(legacySTL(assembly)),'8d8dab70f4fa73b277356feb9041aa54471857701f9d4577193355e3e85a1e47');
    await page.selectOption('#cadFormat','step');
    const cad = await download('#download');
    assert.equal(cad.readUInt32LE(cad.length-22),0x06054b50);
    assert.equal(cad.readUInt16LE(cad.length-12),7);
    assert(resources.some(r=>r.path.startsWith('assets/replicad') && r.type.startsWith('application/wasm')));
    await writeFile(resolve(out,suffix?'off_step.zip':'assembly_step.zip'),cad);
    assert(resources.some(r=>r.path.endsWith('.wasm') && r.type.startsWith('application/wasm')));
    assert(resources.some(r=>r.path.startsWith('assets/geometry.worker-') && r.type.includes('javascript')));
    assert.equal(await page.getAttribute('#stepNote a','href'),'/picatinny/sources/');
    assert((await page.textContent('#stepNote')).includes('Open CASCADE Technology'));
    assert.equal(await page.getAttribute('#stepNote a','data-text'),'stepSource');
    await page.selectOption('#cadFormat','stl');
    await page.click('#library');
    await page.click('#examplesTab');
    assert.equal(await page.locator('#exampleGrid article').count(),8);
    await page.waitForFunction(()=>[...document.querySelectorAll('#exampleGrid img')].every(i=>i.naturalWidth>0));
    await page.click('#collectionTab');
    assert.equal(await page.textContent('#entryCount'),'0');
    if (!suffix) {
      await page.click('#addEntry');
      await page.fill('#entryTitle','Private 712591');
      await page.click('#applyEntry');
      collection = await download('#saveLibrary');
      assert.deepEqual(JSON.parse(collection).entries[0].project,JSON.parse(latest));
      await page.click('#closeLibrary');
    } else {
      await page.setInputFiles('#libraryFile',{name:'sample.json',mimeType:'application/json',buffer:collection});
      await page.waitForFunction(()=>document.querySelector('#entryCount').textContent==='1');
      assert(collection.equals(await download('#saveLibrary')));
      await page.locator('#entryList [data-action=openEntry]').click();
      await ready();
      assert.deepEqual(JSON.parse(await download('#save')),JSON.parse(latest));
    }
    await page.click('#railTab');
    const side = await page.inputValue('#left');
    await page.selectOption('#left','free');
    await page.waitForSelector('#status[data-state=error]');
    assert(await page.isDisabled('#download') && await page.isEnabled('#save'));
    assert.equal(await page.locator('.part-row button:enabled').count(),0);
    await page.selectOption('#left',side);
    await ready();
    assert(assembly.equals(await download('#download')));
    assert.equal(page.url(),url+suffix);
    assert.deepEqual(await page.evaluate(async()=>[Object.keys(localStorage),sessionStorage.length,
      (await indexedDB.databases()).length,document.cookie]),[['picatinny.language'],0,0,'']);
    assert(resources.every(r=>r.status===200),JSON.stringify(resources));
    assert.deepEqual(errors,[]);
    assert.equal(state,'Umami · Metrics disabled');
    assert.deepEqual(metrics,[]);
    report.visits.push({suffix,state,resources,metrics,zipSHA256:sha(zip),assembly:sha(assembly),step:sha(cad)});
    console.log(url+suffix,state,resources.length,'resources, ZIP, selection, library, conflict and recovery');
    await context.close();
  }
  await writeFile(resolve(out,'live.json'),JSON.stringify(report,null,2)+'\n');
} finally { await browser.close(); }
