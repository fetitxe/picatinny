// Read-only smoke test of the deployed app. No designs or synthetic metrics leave the browser.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const url = 'https://fetitxe.github.io/picatinny/';
const out = resolve('artifacts/stage6');
const example = 'public/example-project.json';
const baseline = 'artifacts/stage5/chrome/picatinny_assembly_mm.zip';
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
    assert(zip.equals(await readFile(baseline)),'ZIP differs from the verified Chrome sample');
    assert(resources.some(r=>r.path.endsWith('.wasm') && r.type.startsWith('application/wasm')));
    assert(resources.some(r=>r.path.startsWith('assets/geometry.worker-') && r.type.includes('javascript')));
    assert(resources.every(r=>r.status===200),JSON.stringify(resources));
    assert.deepEqual(errors,[]);
    if (suffix || state.endsWith('disabled')) assert.deepEqual(metrics,[]);
    else assert.deepEqual(metrics,['visit','first-generation','generation','download']);
    report.visits.push({suffix,state,resources,metrics,zipSHA256:createHash('sha256').update(zip).digest('hex')});
    console.log(url+suffix,state,resources.length,'resources, verified ZIP');
    await context.close();
  }
  await writeFile(resolve(out,'live.json'),JSON.stringify(report,null,2)+'\n');
} finally { await browser.close(); }
