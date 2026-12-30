import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';
import { preview } from 'vite';
import { byteLimit, serialize } from '../src/project.js';
import { blank } from '../src/rail.js';
import { verifyFixings } from './verify-fixings-browser.mjs';
import { verifyAssembly } from './verify-assembly-browser.mjs';
import { verifyCatalog } from './verify-catalog-browser.mjs';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = resolve('artifacts/stage2',engine);
const fixDir = resolve('artifacts/stage3',engine);
const assemblyDir = resolve('artifacts/stage4',engine);
const catalogDir = resolve('artifacts/stage5',engine);
await mkdir(assemblyDir,{recursive:true});
let target = out;
await mkdir(fixDir,{recursive:true});
await mkdir(out,{recursive:true});
const port = ({chrome:4231,msedge:4232,webkit:4233})[engine] ?? 4197;
const server = await preview({ preview: { host:'127.0.0.1',port,strictPort:true } });
const url = 'http://127.0.0.1:'+port+'/picatinny/';
let browser;
try {
  const type = { firefox, webkit }[engine] || chromium;
  browser = await type.launch({ channel: ['chrome','msedge'].includes(engine)?engine:undefined,
    args:type===chromium?['--enable-unsafe-swiftshader']:[] });
  const errors = [], requests = [];
  const page = await browser.newPage({ viewport:{width:1440,height:1000},acceptDownloads:true });
  page.setDefaultTimeout(9000);
  page.on('pageerror',error=>errors.push(String(error)));
  page.on('console',message=>{ if (message.type()==='error') console.log('console',message.text()); });
  await page.route('**/*',route=>{
    const request = route.request();
    const href = request.url();
    if (href.startsWith('blob:')) return route.continue();
    if (!href.startsWith(url) || request.method()!=='GET' || /[?#]/.test(href)) {
      errors.push('Unexpected request '+href);
      return route.abort();
    }
    requests.push(href.slice(url.length));
    return route.continue();
  });
  const ready = async ()=>{
    await page.locator('body:has(#status[data-state=ready]) #download:enabled').waitFor();
    assert(await page.isEnabled('#download'));
  };
  const save = async (id,name)=>{
    const event = page.waitForEvent('download');
    await page.click('#'+id);
    const download = await event;
    assert.equal(download.suggestedFilename(), 'picatinny_rail_mm.'+name.split('.').at(-1));
    await download.saveAs(resolve(target,name));
  };
  const load = async name=>{
    await page.setInputFiles('#file',resolve(target,name));
    await page.locator('#fileNotice.good').filter({ hasText:'Project opened' }).waitFor();
  };
  const field = (id,val)=>page.fill('#'+id,val);
  const legacy = async()=>{
    await page.setInputFiles('#file',{name:'plain.json',mimeType:'application/json',buffer:Buffer.from(serialize(blank()))});
    await page.locator('#fileNotice.good').waitFor();
    assert.equal(await page.locator('#upgrade').count(),0);
    await ready();
  };
  const has = async (id,value)=>assert.equal(await page.inputValue('#'+id),value,id);
  const blocked = async ()=>{
    await page.locator('#status[data-state=error]').waitFor();
    assert(await page.isDisabled('#download'));
    assert.equal(await page.textContent('#volume'),'—');
  };
  const shot = name=>page.screenshot({path:resolve(target,name+'.png'),fullPage:true});
  try {
    await page.goto(url+'es/');
    await ready();
    assert(!await page.evaluate(()=>localStorage.length));
    await has('length','60,0456');
    await shot('desktop');
    await page.locator('details').first().locator('summary').click();
    const example = page.waitForEvent('download');
    await page.click('[data-text=example]');
    await (await example).saveAs(resolve(out,'example.json'));
    assert.deepEqual(JSON.parse(await readFile(resolve(out,'example.json'),'utf8')),
      JSON.parse(await readFile('public/example-rail.json','utf8')));
    await page.locator('details').first().locator('summary').click();
    await legacy();
    await save('download','default.stl');
    await field('length','30,0227');
    assert(await page.isDisabled('#download'));
    await has('count','2');
    await field('length','30.0228');
    await has('count','3');
    await field('length','30,0229');
    await ready();
    assert.match(await page.textContent('#extra'),/0,00005 mm/);
    await field('count','');
    await blocked();
    assert(await page.isDisabled('#save'));
    await field('count','3');
    await has('length','30,0229');
    await page.click('#plus');
    await has('length','40,0304');
    await page.click('#minus');
    await has('length','30,0228');
    await page.selectOption('#right','stop');
    await field('rightRise','');
    await page.selectOption('#right','none');
    await blocked();
    await page.click('#errors button');
    await has('right','none');
    await field('storedValue','2');
    await page.click('#saveStored');
    await has('right','none');
    await page.selectOption('#right','stop');
    await has('rightRise','2');
    await ready();
    await field('length','57,1357');
    await ready();
    for (const left of ['none','free','stop']) {
      for (const right of ['none','free','stop']) {
        await page.selectOption('#left',left);
        await page.selectOption('#right',right);
        if (left!=='none') await field('leftLength','3,25');
        if (right!=='none') await field('rightLength','7');
        await ready();
        const total = 571357+(left==='none'?0:32500)+(right==='none'?0:70000);
        assert.equal(await page.textContent('#total'),String(total/1e4).replace('.',',')+' mm');
        await has('count','5');
      }
    }
    await page.selectOption('#left','free');
    await field('rightRise','3,5');
    await page.check('[name=base][value=expanded]');
    await field('width','32');
    await field('thickness','4,5');
    await ready();
    await page.check('#independent');
    await field('negative','0');
    await field('positive','12');
    await ready();
    await has('width','27,6718');
    await page.check('[name=base][value=minimal]');
    await ready();
    await has('width','15,6718');
    await page.check('[name=base][value=expanded]');
    await ready();
    await has('positive','12');
    await page.uncheck('#independent');
    await has('width','32');
    await page.check('#independent');
    await ready();
    await save('download','custom.stl');
    await save('save','custom.json');
    await shot('custom');
    const config = JSON.parse(await readFile(resolve(out,'custom.json'),'utf8'));
    assert.equal(config.rail.driver,'length');
    assert.equal(config.rail.value,'57.1357');
    const revision = (await page.textContent('#timing')).split(' · ')[0].split(' ').at(-1);
    for (const view of ['front','top','end','iso']) {
      await page.click('[data-view='+view+']');
      if (view==='end') await shot('end');
    }
    await page.click('#center');
    await page.uncheck('#edges');
    await page.selectOption('#lang','en');
    await has('length','57.1357');
    assert((await page.textContent('#timing')).startsWith('Revision '+revision+' ·'));
    await save('download','same-view.stl');
    assert.deepEqual(await readFile(resolve(out,'custom.stl')),await readFile(resolve(out,'same-view.stl')));
    await page.click('#fresh');
    await ready();
    await has('length','60.0456');
    await page.reload();
    await ready();
    await load('custom.json');
    await has('rightRise','3.5');
    await ready();
    await save('download','reloaded.stl');
    assert.deepEqual(await readFile(resolve(out,'custom.stl')),await readFile(resolve(out,'reloaded.stl')));
    await page.setViewportSize({width:390,height:844});
    await shot('mobile');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
    await field('length','3');
    await field('thickness','0');
    await blocked();
    assert.equal(await page.locator('#errors button').count(),2);
    await save('save','draft.json');
    await page.click('#fresh');
    await ready();
    await load('draft.json');
    await page.locator('#errors button').first().waitFor();
    await blocked();
    await has('length','3');
    await has('thickness','0');
    await field('length','55');
    await blocked();
    await field('thickness','3');
    await ready();
    page.once('dialog',dialog=>dialog.dismiss());
    await page.click('#fresh');
    await has('length','55');
    const expected = ['incomplete','another product','exceeds','Unsupported','units'];
    for (const [i,content] of ['{','{}',' '.repeat(byteLimit+1),JSON.stringify({...config,schema:2}),JSON.stringify({...config,extra:1})].entries()) {
      await page.setInputFiles('#file',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from(content)});
      await page.locator('#fileNotice:not(.good)').filter({hasText:expected[i]}).waitFor();
      await has('length','55');
      await ready();
      console.log('Rejected file',i,await page.textContent('#fileNotice'));
    }
    page.once('dialog',dialog=>dialog.accept());
    await page.click('#fresh');
    await ready();
    await has('count','6');
    await field('length','650,4939');
    await ready();
    await has('count','64');
    await field('length','650,4940');
    await blocked();
    await field('count','1');
    await ready();
    await has('length','10.0076');
    await field('count','32');
    await field('count','6');
    await ready();
    await has('length','60.0456');
    assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),['picatinny.language']);
    assert.equal(page.url(),url);
    assert.deepEqual(errors,[]);
    let interrupted = false;
    await page.route('**/*.wasm',route=>{ interrupted=true; return route.abort(); });
    await save('save','recovery.json');
    await page.reload();
    await blocked();
    assert(interrupted);
    assert(await page.isEnabled('#save'));
    await page.unroute('**/*.wasm');
    await page.click('#retry');
    await ready();
    target = fixDir;
    await legacy();
    await verifyFixings({page,out:fixDir,ready,blocked,field,has,save,load,shot});
    target = assemblyDir;
    await verifyAssembly({page,out:assemblyDir,ready,blocked,field,has,shot,legacy});
    target = catalogDir;
    await verifyCatalog({page,out:catalogDir,ready,blocked,field,has,shot});
    assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),['picatinny.language']);
    assert.equal(page.url(),url);
    assert.deepEqual(errors,[]);
    const report = { engine,version:browser.version(),requests:[...new Set(requests)],errors,
      tests:['AC-01 individual','AC-02 thresholds and nine end pairs','AC-03 three base modes',
      'AC-11 single STL','AC-12 real file round-trip, draft and invalid import','ES/EN','390x844',
      'example download','WASM interruption and recovery','AC-05 mixed and head collision',
      'AC-06 edits and inventory','AC-07 two conflicts and cancel','AC-08 isolated regeneration and failure',
      'AC-09 staged recovery and immediate export lock','AC-12 v23 round-trip and invalid block',
      'AC-01 three inventories','AC-04 split and mounting','AC-09 global export lock',
      'AC-10 tabs, camera and piece selection','AC-11 individual, component and assembly files',
      'AC-12 v23 conflict recovery and plain finish','AC-05 depths, straps, slots and seats',
      'AC-06/07 mixed custom groups and conflict recovery','AC-08/09 isolated reset across components',
      'AC-11 v23 files','AC-12 v23 duplicate, restore and finish','AC-14 limits, explicit zero and default'] };
    await writeFile(resolve(catalogDir,'browser.json'),JSON.stringify(report,null,2)+'\n');
    await writeFile(resolve(out,'browser.json'),JSON.stringify(report,null,2)+'\n');
    await writeFile(resolve(fixDir,'browser.json'),JSON.stringify(report,null,2)+'\n');
    await writeFile(resolve(assemblyDir,'browser.json'),JSON.stringify(report,null,2)+'\n');
    console.log(report);
  } catch (error) {
    await shot('failure');
    console.error(errors,await page.locator('body').innerText());
    throw error;
  }
} finally {
  await browser?.close();
  await server.close();
}
