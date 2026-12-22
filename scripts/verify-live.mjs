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
try {
  for (const suffix of ['', '?analytics=off']) {
    const context = await browser.newContext({serviceWorkers:'block'});
    const page = await context.newPage();
    const resources = [], errors = [], metrics = [];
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
      if (!req.url().startsWith(url) || req.method()!=='GET') {
        errors.push(req.method()+' '+req.url());
        return route.abort();
      }
      return route.continue();
    });
    await page.goto(url+suffix,{waitUntil:'domcontentloaded'});
    const ready = ()=>page.locator('body:has(#status[data-state=ready]) #download:enabled').waitFor();
    await ready();
    assert.equal(page.url(),url+suffix);
    assert.equal(await page.textContent('#release'),version);
    assert.equal(await page.inputValue('#cadFormat'),'stl');
    assert.equal(await page.locator('#viewport canvas').count(),1);
    assert.equal(await page.textContent('[data-text=diagram]'),'Esquema sin escala');
    assert.equal(await page.getAttribute('[data-text=support]','href'),'https://ko-fi.com/fetitxe');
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
    assert.equal(sha(zip),baseline);
    assert(!resources.some(r=>r.path.includes('replicad')));
    const latest = await download('a[download][href="./example-complete.json"]');
    assert.deepEqual(JSON.parse(latest),JSON.parse(await readFile('public/example-complete.json')));
    await page.setInputFiles('#file',{name:'v11.json',mimeType:'application/json',buffer:latest});
    await page.locator('.part-row').nth(6).waitFor({state:'attached'});
    await ready();
    assert.equal(await page.locator('.part-row').count(),7);
    const assembly = await download('#download');
    assert.equal(sha(assembly),'8d8dab70f4fa73b277356feb9041aa54471857701f9d4577193355e3e85a1e47');
    await page.selectOption('#cadFormat','step');
    const cad = await download('#download');
    assert.equal(cad.readUInt32LE(cad.length-22),0x06054b50);
    assert.equal(cad.readUInt16LE(cad.length-12),7);
    assert(resources.some(r=>r.path.startsWith('assets/replicad') && r.type.startsWith('application/wasm')));
    await writeFile(resolve(out,suffix?'off_step.zip':'assembly_step.zip'),cad);
    assert(resources.some(r=>r.path.endsWith('.wasm') && r.type.startsWith('application/wasm')));
    assert(resources.some(r=>r.path.startsWith('assets/geometry.worker-') && r.type.includes('javascript')));
    assert(resources.every(r=>r.status===200),JSON.stringify(resources));
    assert.deepEqual(errors,[]);
    assert.equal(state,'Umami · Metrics disabled');
    assert.deepEqual(metrics,[]);
    report.visits.push({suffix,state,resources,metrics,zipSHA256:sha(zip),assembly:sha(assembly),step:sha(cad)});
    console.log(url+suffix,state,resources.length,'resources, verified ZIP');
    await context.close();
  }
  await writeFile(resolve(out,'live.json'),JSON.stringify(report,null,2)+'\n');
} finally { await browser.close(); }
