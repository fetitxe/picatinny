import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { paceDownload } from './download-pacing.mjs';
import { changeItem } from '../src/fixings.js';
import { parseDesign, serializeDesign } from '../src/project.js';
import { labels } from '../src/rail-strings.js';
import { sampleInventory } from '../tests/inventory-fixture.js';
import { exportInventory } from '../src/exports.js';
import { resolveDesign } from '../src/assembly.js';

const out = resolve('artifacts/p1-0');
const url = 'http://127.0.0.1:4199/picatinny/';
const design = parseDesign(await readFile('public/example-project.json','utf8'));
await mkdir(out,{recursive:true});

async function download(page,id,expected,path) {
  await paceDownload('chrome');
  const event = page.waitForEvent('download');
  await page.locator('#'+id).click();
  const file = await event;
  assert.equal(file.suggestedFilename(),expected);
  if (path) await file.saveAs(path);
  return readFile(await file.path());
}

async function continuity(page) {
  await page.goto(url+'es/');
  const draft = structuredClone(design);
  draft.rail = changeItem(draft.rail,'slots','p1',{y:'0'});
  draft.clamp = changeItem(draft.clamp,'nuts','p1',{x:'0'});
  const data = serializeDesign(draft);
  const open = text=>page.setInputFiles('#file',{
    name:'test.json',mimeType:'application/json',buffer:Buffer.from(text),
  });
  const errors = page.locator('#errors button');
  await open(data);
  await page.locator('#fileNotice.good').waitFor();
  const before = await errors.allTextContents();
  assert.equal(before.length,2);
  assert(await page.isDisabled('#download'));
  await open(JSON.stringify({...JSON.parse(data),schema:24,auxiliaries:[]}));
  await page.locator('#fileNotice').filter({hasText:labels.es.version}).waitFor();
  assert.deepEqual(await errors.allTextContents(),before);
  assert(await page.isDisabled('#download'));
  const saved = await download(page,'save','picatinny_assembly_mm.json');
  assert.equal(saved.toString(),data);
  await page.reload();
  await open(saved.toString());
  await page.locator('#fileNotice.good').waitFor();
  assert.deepEqual(await errors.allTextContents(),before);
  assert(await page.isDisabled('#download'));
  return before;
}

async function inspect(page) {
  // Compile a separate, in-memory entry. No testing switches in the shipped app.
  const bundle = await build({configFile:false,publicDir:false,logLevel:'error',
    build:{write:false,lib:{entry:resolve('tests/inventory-browser.js'),formats:['es']}}});
  const chunks = [bundle].flat().flatMap(b=>b.output.filter(o=>o.type==='chunk'));
  assert.equal(chunks.length,1);
  await page.route('**/assets/index-*.js',r=>r.fulfill({contentType:'text/javascript',body:chunks[0].code}));
  await page.goto(url+'es/');
  await page.waitForFunction(()=>window.loadSample);
  const visible = ()=>page.locator('#parts [id^="toggle-"][aria-pressed="true"]')
    .evaluateAll(rows=>rows.map(r=>r.id.slice(7)));
  const canvas = page.locator('#viewport canvas');
  // Scroll and hover can paint the edge of the sticky toolbar on the first row.
  async function capture(path) {
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.mouse.move(1,1);
    return canvas.screenshot({path});
  }
  const results = [];
  for (const n of [3,4,5,3]) {
    const dir = resolve(out,String(n));
    await mkdir(dir,{recursive:true});
    const {plan,model} = sampleInventory(n);
    const all = plan.parts.map(p=>p.id);
    const group = ['clamp_a','sample_center','clamp_b'];
    const geometries = await page.evaluate(n=>window.loadSample(n),n);
    assert.deepEqual(await visible(),all);
    assert.equal(await page.locator('#partActions').evaluate(el=>el.hidden),n===3);
    const check = async(id,scope)=>{
      const {name,data} = exportInventory(plan,model,scope);
      const bytes = await download(page,id,name,resolve(dir,name));
      assert.deepEqual(bytes,Buffer.from(data));
    };
    await check('download',plan.scope);
    for (const id of all) await check('stl-'+id,'part:'+id);
    const full = await capture(resolve(dir,'all.png'));
    await page.click('#isolate-sample_center');
    assert.deepEqual(await visible(),['sample_center']);
    assert.equal(await page.getAttribute('#select-sample_center','aria-pressed'),'true');
    assert(!full.equals(await capture()));
    await page.click('#showAll');
    await page.click('#toggle-clamp_a');
    assert.deepEqual(await visible(),all.filter(p=>p!=='clamp_a'));
    if (n>3) {
      await page.click('#isolateClamp');
      assert.deepEqual(await visible(),group);
      assert(!full.equals(await capture(resolve(dir,'clamp.png'))));
      // Top view. Pick the interior of the middle tetrahedron, below its diagonal.
      const {width,height} = await canvas.boundingBox();
      await canvas.click({position:{x:width*.47,y:height*.60}});
      assert.equal(await page.getAttribute('#select-sample_center','aria-pressed'),'true');
      await check('clampZip','clamp');
    }
    await check('download',plan.scope);
    await page.click('#showAll');
    assert.deepEqual(await visible(),all);
    assert(full.equals(await capture(resolve(dir,'restored.png'))));
    results.push({parts:n,scope:plan.scope,geometries});
  }
  assert.equal(results.at(-1).geometries,results[0].geometries);
  return results;
}

async function benchmark(page) {
  // Time the built worker, including creation for each restart. No editor or viewer running.
  const assets = await readdir('dist/assets');
  const worker = assets.find(name=>name.startsWith('geometry.worker-'));
  assert(worker);
  await page.route('**/assets/index-*.js',r=>r.fulfill({contentType:'text/javascript',body:'// benchmark'}));
  await page.goto(url+'es/');
  const model = await page.evaluate(async({url,design})=>{
    const rows = [];
    let worker, last;
    try {
      for (let id=1; id<=15; id++) {
        const restart = id<=5;
        if (restart) worker?.terminate();
        const start = performance.now();
        if (restart) worker = new Worker(url,{type:'module'});
        const data = await new Promise((ok,fail)=>{
          const timer = setTimeout(()=>fail(new Error('timeout')),15000);
          worker.onerror = ()=>fail(new Error('worker'));
          worker.onmessage = e=>{clearTimeout(timer);ok(e.data);};
          worker.postMessage({id,mode:design});
        });
        const elapsedMs = performance.now()-start;
        if (data.id!==id || !data.model || elapsedMs>=15000) throw new Error(data.code || 'worker');
        const meshBytes = data.model.parts.reduce((n,p)=>n+p.positions.byteLength+p.indices.byteLength,0);
        rows.push({restart,elapsedMs,computeMs:data.computeMs,meshBytes});
        last = data.model;
      }
    } finally { worker?.terminate(); }
    return {rows,triangles:last.stats.triangles};
  },{url:url+'assets/'+worker,design});
  assert.equal(new Set(model.rows.map(r=>r.meshBytes)).size,1);
  const summary = restart=>{
    const times = model.rows.filter(r=>r.restart===restart).map(r=>r.elapsedMs).sort((a,b)=>a-b);
    const m = times.length/2;
    return {median:(times[Math.floor(m)]+times[Math.ceil(m)-1])/2,max:times.at(-1)};
  };
  const assetsBytes = {};
  for (const name of assets) {
    const path = resolve('dist/assets',name);
    assetsBytes[name] = (await stat(path)).size;
    if (name.endsWith('.js')) assert.doesNotMatch(await readFile(path,'utf8'),/sample_center|sample_extra|loadSample/);
  }
  return {...model,restarted:summary(true),reused:summary(false),assetsBytes};
}

async function memory() {
  const {default:init} = await import('manifold-3d');
  const {generateDesign} = await import('../src/assembly-geometry.js');
  const wasm = await init();
  wasm.setup();
  const plan = resolveDesign(design).inventory;
  function repeat() {
    const model = generateDesign(wasm,design);
    const t = performance.now();
    const file = exportInventory(plan,model);
    return {exportMs:performance.now()-t,zipBytes:file.data.byteLength,...process.memoryUsage()};
  }
  repeat();
  global.gc();
  const before = process.memoryUsage();
  const samples = Array.from({length:10},repeat);
  global.gc();
  return {before,samples,after:process.memoryUsage()};
}

let browser;
const server = await preview({preview:{host:'127.0.0.1',port:4199,strictPort:true}});
try {
  browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const report = {node:process.version,chrome:browser.version()};
  const errors = [];
  for (const check of [continuity,inspect,benchmark]) {
    const page = await browser.newPage({viewport:{width:1440,height:1000}});
    page.setDefaultTimeout(10000);
    page.on('pageerror',e=>errors.push(String(e)));
    await page.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
    report[check.name] = await check(page);
    await page.close();
  }
  assert.deepEqual(errors,[]);
  report.memory = await memory();
  await writeFile(resolve(out,'inventory.json'),JSON.stringify(report,null,2)+'\n');
  const {restarted,reused,triangles,rows} = report.benchmark;
  console.log({chrome:report.chrome,conflicts:report.continuity.length,groups:report.inspect,
    restarted,reused,triangles,mesh:rows[0].meshBytes,zip:report.memory.samples[0].zipBytes});
} finally {
  await browser?.close();
  await server.close();
}
