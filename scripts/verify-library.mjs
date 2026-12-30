import { legacySTL } from './legacy-stl.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { paceDownload } from './download-pacing.mjs';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium,webkit } from 'playwright';
import { preview } from 'vite';
import { labels } from '../src/rail-strings.js';
import { parseDesign,serializeDesign } from '../src/project.js';
import { changeItem } from '../src/fixings.js';
import { libraryLimits,parseLibrary,serializeLibrary } from '../src/library.js';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = resolve('artifacts/p1-3',engine);
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4205/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4205,strictPort:true}});
let browser,page;
const marker = 'private-712591';
const errors = [],requests = new Set();
const report = {engine,errors,tests:[]};
const sha = data=>createHash('sha256').update(data).digest('hex');
const sources = ['rail','fixings','assembly','project'];
const extra = ['lugs','faces','knob','complete'];
const originals = await Promise.all(sources.map(name=>readFile('public/example-'+name+'.json','utf8')));
const draft = parseDesign(originals[3]);
draft.rail = changeItem(draft.rail,'slots','p1',{y:'0'});
draft.clamp = changeItem(draft.clamp,'nuts','p1',{x:'0'});
const conflict = serializeDesign(draft);
const click = id=>page.click('#'+id);
const field = (id,text)=>page.fill('#'+id,text);
const ready = ()=>page.waitForSelector('#download:enabled');
const text = id=>page.textContent('#'+id);
const shot = name=>page.locator('#libraryDialog').screenshot({path:resolve(out,name+'.png')});
const dirty = ()=>page.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
const file = data=>({name:marker+'.json',mimeType:'application/json',buffer:Buffer.from(data)});
const load = async (data,expected=labels.es.libraryLoaded)=>{
  await page.setInputFiles('#libraryFile',file(data));
  await page.waitForFunction(msg=>document.querySelector('#libraryStatus').textContent.includes(msg),expected);
};
const cards = ()=>page.locator('#entryList article');
const row = (n,action)=>cards().nth(n).locator('[data-action='+action+']').click();
const example = n=>page.locator('#exampleGrid button').nth(n).click();
const count = async n=>assert.equal(await cards().count(),n);
const fit = async()=>assert(await page.evaluate(()=>[document.documentElement,document.querySelector('#libraryDialog')]
  .every(el=>el.scrollWidth<=el.clientWidth)));
async function answer(run,accept,expected) {
  const pending = page.waitForEvent('dialog').then(async d=>{
    await (accept?d.accept():d.dismiss());
    return d.message();
  });
  const [message] = await Promise.all([pending,run()]);
  assert(message && (!expected || message===expected),String(message));
}
async function download(id) {
  await paceDownload(engine);
  const event = page.waitForEvent('download');
  await click(id);
  const item = await event;
  if (id==='saveLibrary') assert.equal(item.suggestedFilename(),'picatinny_library_v1.json');
  return readFile(await item.path());
}
async function session(deny=false) {
  const context = await browser.newContext({viewport:{width:1440,height:1000},hasTouch:true,acceptDownloads:true});
  if (deny) await context.addInitScript(()=>{
    for (const key of ['localStorage','sessionStorage','indexedDB'])
      Object.defineProperty(window,key,{get(){throw new DOMException('disabled','SecurityError');}});
  });
  page = await context.newPage();
  page.setDefaultTimeout(11000);
  page.on('pageerror',e=>errors.push(String(e)));
  await context.route('**/*',route=>{
    const r = route.request(),href = r.url();
    if (href.startsWith('blob:')) return route.continue();
    if (!href.startsWith(url) || /[?#]/.test(href) || href.includes(marker) || r.method()!=='GET') {
      errors.push(href);
      return route.abort();
    }
    requests.add(href);
    return route.continue();
  });
  const start = performance.now();
  await page.goto(url+'es/');
  await ready();
  if (!deny) report.firstReadyMs = performance.now()-start;
  assert.equal(await text('entryCount'),'0');
  assert.equal(await dirty(),false);
  assert.equal(await page.inputValue('#count'),'6');
}
try {
  browser = engine==='webkit'?await webkit.launch():await chromium.launch({
    channel:engine,args:['--enable-unsafe-swiftshader'],
  });
  report.version = browser.version();
  await session();
  const canvas = await page.locator('#viewport canvas').elementHandle();
  await page.locator('#library').press('Enter');
  await page.waitForSelector('#libraryDialog[open]');
  assert.equal(await page.getAttribute('#closeLibrary','aria-label'),labels.es.closeLibrary);
  assert.equal(await page.locator('#exampleGrid article').count(),sources.length+extra.length);
  await page.waitForFunction(()=>[...document.querySelectorAll('#exampleGrid img')].every(i=>i.naturalWidth>0));
  await shot('gallery');
  await page.keyboard.press('Escape');
  assert(await page.isHidden('#libraryDialog'));
  assert(await page.evaluate(()=>document.activeElement.id==='library'));
  for (const [i,name] of extra.entries()) {
    await click('library');
    await click('examplesTab');
    const card = page.locator('#exampleGrid article').nth(sources.length+i);
    assert.equal(await card.locator('h3').textContent(),labels.es[name+'Card']);
    await example(sources.length+i);
    await ready();
    assert.equal(await page.locator('.part-row').count(),[1,1,2,7][i]);
    assert.deepEqual(JSON.parse(await download('save')),JSON.parse(await readFile('public/example-'+name+'.json','utf8')));
    assert(await canvas.evaluate(c=>c===document.querySelector('#viewport canvas')));
  }
  report.tests.push('four P1 gallery projects, part counts, unchanged definitions');
  for (const [i,name] of sources.entries()) {
    await click('library');
    await click('examplesTab');
    await example(i);
    await ready();
    assert.deepEqual(JSON.parse(await download('save')),JSON.parse(originals[i]));
    await click('library');
    await click('collectionTab');
    await click('addEntry');
    if (!i) {
      await click('applyEntry');
      assert.equal(await text('entryError'),labels.es.invalidTitle);
      await field('entryTitle','OK');
      await field('entryTags','tag, TAG');
      await click('applyEntry');
      assert.equal(await text('entryError'),labels.es.invalidTags);
    }
    await field('entryTitle','Ejemplo '+(i+1)+' · '+name);
    await field('entryTags',i===3?'viaje, foto':'campo, equipo');
    await click('applyEntry');
    await count(i+1);
    await click('closeLibrary');
    assert(await dirty(),'library-only unload warning');
    if (i===0) {
      await field('count','8');
      await ready();
      const timing = await text('timing');
      await click('library');
      await click('examplesTab');
      await answer(()=>example(0),false,labels.es.discard);
      assert.equal(await text('timing'),timing);
      assert.equal(await page.inputValue('#count'),'8');
      await answer(()=>example(0),true,labels.es.discard);
      await ready();
      assert.deepEqual(JSON.parse(await download('save')),JSON.parse(originals[0]));
      assert(await dirty());
    }
  }
  assert(await canvas.evaluate(n=>n===document.querySelector('canvas')));
  report.tests.push('four v23 editable examples, metadata validation, keyboard, one viewer, replacement guard');

  await page.setInputFiles('#file',file(conflict));
  await page.locator('#fileNotice.good').waitFor();
  const problems = await page.locator('#errors button').allTextContents();
  assert.equal(problems.length,2);
  assert(await page.isDisabled('#download'));
  await click('library');
  await click('addEntry');
  await field('entryTitle','Borrador '+marker);
  await field('entryTags','ajustes, cámara');
  await page.locator('#entryTags').press('Enter');
  await count(5);
  await row(4,'duplicateEntry');
  assert.equal(await page.inputValue('#entryTitle'),'Copia de Borrador '+marker);
  await field('entryTitle','Segunda versión');
  await click('applyEntry');
  await row(5,'editEntry');
  const literal = '<b>'+marker+'</b>';
  await field('entryTitle',literal);
  await field('entryTags','detalle, Foto');
  await click('applyEntry');
  assert.equal(await cards().nth(5).locator('h3').textContent(),literal);
  assert.equal(await cards().nth(5).locator('b').count(),0);
  await row(0,'editEntry');
  await field('entryTitle','Descartar');
  await answer(()=>page.keyboard.press('Escape'),false,labels.es.leaveEntry);
  assert.equal(await page.inputValue('#entryTitle'),'Descartar');
  await answer(()=>click('cancelEntry'),true,labels.es.leaveEntry);
  await page.selectOption('#libraryScope','assembly');
  await count(4);
  await field('librarySearch','FOTO');
  await count(2);
  await field('librarySearch','viaje');
  await count(1);
  await field('librarySearch','zzzz');
  await count(0);
  assert.equal(await text('libraryEmpty'),labels.es.noMatches);
  await field('librarySearch','Ejemplo');
  await count(2);
  const saved = await download('saveLibrary');
  const entries = parseLibrary(saved.toString());
  assert.equal(entries.length,6);
  assert.deepEqual(entries.map(e=>e.project.schema),Array(6).fill(23));
  assert.equal(new Set(entries.map(e=>e.id)).size,6);
  assert.deepEqual(entries[4].project,JSON.parse(conflict));
  assert.deepEqual(entries[5].project,entries[4].project);
  assert.notDeepEqual(entries[5].tags,entries[4].tags);
  assert.equal(entries[0].title,'Ejemplo 1 · rail');
  assert.equal(await dirty(),false);
  report.sha256 = sha(saved);
  report.bytes = saved.length;
  await writeFile(resolve(out,'sample.json'),saved);
  await click('closeLibrary');
  await page.selectOption('#lang','en');
  await click('library');
  await click('examplesTab');
  for (const [i,name] of [...sources,...extra].entries()) {
    const card = page.locator('#exampleGrid article').nth(i);
    assert.equal(await card.locator('h3').textContent(),labels.en[name+'Card']);
    assert.equal(await card.locator('button').textContent(),labels.en.openEntry);
  }
  await click('collectionTab');
  assert(saved.equals(await download('saveLibrary')));
  await field('librarySearch','');
  await page.selectOption('#libraryScope','');
  await count(6);
  await shot('collection-en');
  await click('closeLibrary');
  assert.deepEqual(JSON.parse(await download('save')),JSON.parse(conflict));
  assert.equal(page.url(),url);
  assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),sessionStorage.length,document.cookie]),
    [['picatinny.language'],0,'']);
  if (engine==='chrome') assert.equal(await page.evaluate(async()=>(await indexedDB.databases()).length),0);
  await page.context().close();
  report.tests.push('two conflicts, filters, duplicate, rename, literal text, identical ES/EN bytes, local storage');

  await session(true);
  if (engine==='chrome') {
    await page.context().setOffline(true);
    await field('count','7');
    await ready();
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    const project = JSON.parse(await download('save'));
    assert.equal(project.schema,23);
    assert.equal(project.rail.value,'7');
    const stl = await download('download');
    assert(stl.length>84 && stl.length===84+50*stl.readUInt32LE(80));
  }
  await field('count','8');
  await ready();
  await click('sectionView');
  const timing = await text('timing');
  await click('library');
  await click('collectionTab');
  const historical = (await Promise.all(['p2-a','p2-1a'].map(async name=>
    JSON.parse(await readFile('tests/fixtures/'+name+'.json','utf8'))))).flat();
  const mixed = {schema:1,product:'alpha-tactical.picatinny.library',entries:historical.map(({id,project})=>
    ({id,title:id,tags:['P1'],project}))};
  const source = JSON.stringify(mixed);
  await load(source);
  await count(historical.length);
  const converted = await download('saveLibrary');
  assert.equal(converted.toString(),serializeLibrary(mixed.entries));
  assert(JSON.parse(converted).entries.every(e=>e.project.schema===23 && !e.project.definition && !e.project.support));
  await load(converted);
  assert(converted.equals(await download('saveLibrary')));
  const broken = structuredClone(mixed);
  broken.entries[10].project.definition.catalog='future';
  await load(JSON.stringify(broken),labels.es.version);
  assert((await text('libraryStatus')).startsWith('Entrada 11 · '));
  assert(converted.equals(await download('saveLibrary')));
  assert.equal(await page.inputValue('#count'),'8');
  assert.equal(await text('timing'),timing);
  if (engine==='chrome') {
    await page.context().setOffline(false);
    report.tests.push('offline editing, JSON, STL and collection migration after initial load');
  }
  report.tests.push('20 historical projects, conflicts, v23 conversion, invalid nested header and atomic rejection');
  await load(saved);
  await count(6);
  assert(saved.equals(await download('saveLibrary')));
  assert(await dirty(),'editor changes remain pending after a library download');
  const rejected = [
    ['{','syntax'],
    [JSON.stringify({...JSON.parse(saved),schema:2}),'libraryVersion'],
    [JSON.stringify({...JSON.parse(saved),entries:Array(101).fill(entries[0])}),'libraryCount'],
    [Buffer.alloc(libraryLimits.bytes+1),'librarySize'],
    [Buffer.from([255]),'libraryEncoding'],
    [originals[0],'libraryFormat'],
  ];
  for (const [change,code] of [
    [e=>e.project.schema=24,'version'],
    [e=>e.project.rail.blocks[1].items[0].x='bad','invalidFile'],
    [e=>e.id=entries[0].id,'duplicateID'],
    [e=>e.url='https://example.invalid/'+marker,'libraryEntry'],
  ]) {
    const bad = JSON.parse(saved);
    change(bad.entries[5]);
    rejected.push([JSON.stringify(bad),code,6]);
  }
  for (const [data,code,index] of rejected) {
    await load(data,labels.es[code]);
    if (index) assert((await text('libraryStatus')).startsWith('Entrada '+index+' · '));
    assert((await text('libraryStatus')).includes(labels.es.libraryUnchanged));
    await count(6);
    assert(saved.equals(await download('saveLibrary')));
    assert.equal(await text('timing'),timing);
    assert.equal(await page.inputValue('#count'),'8');
    assert.equal(await page.getAttribute('#sectionView','aria-pressed'),'true');
  }
  await answer(()=>row(4,'openEntry'),false,labels.es.discard);
  assert.equal(await text('timing'),timing);
  await answer(()=>row(4,'openEntry'),true,labels.es.discard);
  await page.waitForSelector('#status[data-state=error]');
  assert.deepEqual(await page.locator('#errors button').allTextContents(),problems);
  assert.deepEqual(JSON.parse(await download('save')),JSON.parse(conflict));
  assert(await page.isDisabled('#download'));
  report.tests.push('fresh session with storage denied, 10 invalid files rejected atomically, draft and view preserved');

  await click('library');
  await row(5,'openEntry');
  await field('count','9');
  assert(await page.isDisabled('#download'));
  await click('library');
  await click('addEntry');
  await field('entryTitle','Variante');
  await click('applyEntry');
  const variants = parseLibrary((await download('saveLibrary')).toString());
  assert.deepEqual(variants.slice(0,6),entries);
  assert.equal(variants[6].project.rail.value,'9');
  assert.equal(variants[5].project.rail.value,'10');
  await answer(()=>row(6,'removeEntry'),false);
  await count(7);
  await answer(()=>row(6,'removeEntry'),true);
  await count(6);
  await answer(()=>page.setInputFiles('#libraryFile',file(saved)),false,labels.es.replaceLibrary);
  assert(await page.isVisible('#libraryMark'));
  assert(saved.equals(await download('saveLibrary')));
  await click('closeLibrary');
  assert.equal(await page.inputValue('#count'),'9');
  await download('save');
  await click('library');
  await row(0,'editEntry');
  await field('entryTitle','Cambios pendientes');
  await click('applyEntry');
  await load('{',labels.es.syntax);
  assert(await dirty());
  assert.equal(await cards().first().locator('h3').textContent(),'Cambios pendientes');
  await answer(()=>page.setInputFiles('#libraryFile',file(saved)),true,labels.es.replaceLibrary);
  await page.locator('#libraryStatus').filter({hasText:labels.es.libraryLoaded}).waitFor();
  assert.equal(await dirty(),false);
  await row(3,'openEntry');
  await ready();
  assert.equal(sha(legacySTL(await download('download'))),'c1fa9829a0fe87c09979670db7e00dd4bc687f001bf61fcb84ac9b1be4635665');
  report.tests.push('independent edits, explicit removal, collection replacement and unchanged ZIP');

  await click('library');
  await field('librarySearch','foto');
  await count(2);
  for (const width of [390,320]) {
    await page.setViewportSize({width,height:844});
    await fit();
    await shot('collection-'+width);
    await page.tap('#examplesTab');
    await fit();
    await shot('gallery-'+width);
    await page.tap('#collectionTab');
    await page.tap('#addEntry');
    await fit();
    await page.tap('#cancelEntry');
  }
  await page.setViewportSize({width:1440,height:1000});
  await field('librarySearch','');
  await count(6);
  await shot('collection');
  const many = Array.from({length:100},(_,i)=>({...entries[3],id:'e'+i,title:('Prueba '+i).padEnd(80,'a')}));
  const full = serializeLibrary(many);
  const started = performance.now();
  await load(full);
  await count(100);
  report.load100Ms = performance.now()-started;
  await click('addEntry');
  assert.equal(await text('libraryStatus'),labels.es.libraryCount);
  await row(0,'duplicateEntry');
  assert.equal(await text('libraryStatus'),labels.es.libraryCount);
  assert.equal((await download('saveLibrary')).toString(),full);
  await load(saved);
  await count(6);
  await click('closeLibrary');
  await field('count','');
  await click('library');
  await click('addEntry');
  assert.equal(await text('libraryStatus'),labels.es.incomplete);
  await count(6);
  assert(saved.equals(await download('saveLibrary')));
  assert.equal(page.url(),url+'es/');
  report.tests.push('touch at 320 and 390 px, 100 entries and incomplete field guard');

  // Delay one read without modifying the editor. A subsequent file must win.
  await page.evaluate(()=>{
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = async function(){
      const data = await read.call(this);
      if (this.name==='delayed.json') await new Promise(resolve=>{window.finishRead=resolve;});
      return data;
    };
  });
  await page.setInputFiles('#libraryFile',{...file(full),name:'delayed.json'});
  await page.waitForFunction(()=>window.finishRead);
  await load(serializeLibrary([entries[0]]));
  await page.evaluate(()=>window.finishRead());
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
  await count(1);
  assert.equal((await download('saveLibrary')).toString(),serializeLibrary([entries[0]]));
  await answer(()=>row(0,'removeEntry'),true);
  await count(0);
  assert(await page.isEnabled('#saveLibrary'));
  assert.equal((await download('saveLibrary')).toString(),serializeLibrary([]));
  assert(await page.isDisabled('#saveLibrary'));
  report.tests.push('late read ignored and empty collection downloadable after last removal');

  await click('closeLibrary');
  await field('count','6');
  await ready();
  await download('save');
  await page.route('**/*.wasm',r=>r.abort());
  await page.reload();
  await page.waitForSelector('#status[data-state=error]');
  assert(await page.isDisabled('#download'));
  await click('library');
  await click('collectionTab');
  await load(saved);
  assert(saved.equals(await download('saveLibrary')));
  await click('closeLibrary');
  await page.unroute('**/*.wasm');
  await click('retry');
  await ready();
  await click('library');
  assert(saved.equals(await download('saveLibrary')));
  await click('closeLibrary');
  report.tests.push('library available during WASM failure and after retry');
  if (engine==='chrome') {
    const viewer = page.locator('#viewport canvas');
    const extension = await viewer.evaluateHandle(n=>n.getContext('webgl2').getExtension('WEBGL_lose_context'));
    await extension.evaluate(ext=>ext.loseContext());
    await page.waitForSelector('#status[data-state=error]');
    await click('library');
    assert(saved.equals(await download('saveLibrary')));
    await extension.evaluate(ext=>ext.restoreContext());
    await ready();
    assert(saved.equals(await download('saveLibrary')));
    report.tests.push('identical collection during and after WebGL loss');
  }
  assert.deepEqual(errors,[]);
  report.requests = [...requests];
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(engine,report.version,report.tests.length,report.sha256,report.firstReadyMs,report.load100Ms);
} catch(error) {
  console.error(engine,errors);
  await page?.screenshot({path:resolve(out,'failure.png')});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
