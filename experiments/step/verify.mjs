import { legacySTL } from '../../scripts/legacy-stl.mjs';
import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve,dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { chromium } from 'playwright';
import { build,preview } from 'vite';
import { cases } from './cases.js';
import { limits } from './limits.js';
import { designs,reference } from './sample-input.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const out = resolve(root,'../../artifacts/p1-1');
const site = resolve(out,'site');
const config = {root,configFile:false,publicDir:false,logLevel:'error',base:'/study/',
  worker:{format:'es'},build:{target:'es2022',outDir:site,emptyOutDir:true}};
const hash = data=>createHash('sha256').update(data).digest('hex');
function geometryHash(data) {
  // Only ignore two known variable metadata fields, never geometrical entities.
  return hash(data.toString('ascii')
    .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/,'TIME')
    .replaceAll(/Open CASCADE STEP translator 8\.0 \d+/g,'PRODUCT_ID'));
}
async function files(dir) {
  const result = {};
  for (const path of (await readdir(dir,{recursive:true})).sort()) {
    if (!/\.(js|wasm|html)$/.test(path)) continue;
    const bytes = await readFile(resolve(dir,path));
    result[path.replaceAll('\\','/')] = {size:bytes.length,gzip:gzipSync(bytes).length,sha256:hash(bytes)};
  }
  return result;
}
const product = resolve(root,'../../dist');
const original = await files(product);
// Since P1-L the editor ships the same optional CAD kernel. Only its
// dedicated worker may import the bindings. Keep the network guard below.
const resources = Object.keys(original);
assert.equal(resources.filter(p=>p.endsWith('.wasm')).length,2);
assert.equal(resources.filter(p=>p.includes('replicad_single-')&&p.endsWith('.wasm')).length,1);
assert.equal(resources.filter(p=>p.includes('step.worker-')&&p.endsWith('.js')).length,1);
for (const path of resources.filter(p=>p.endsWith('.js'))) {
  const script = await readFile(resolve(product,path),'utf8');
  assert.doesNotMatch(script,/brepkit/);
  if (!path.includes('step.worker-')) assert.doesNotMatch(script,/replicad|BRepPrimAPI/);
}
await build(structuredClone(config));
const assets = await files(site);
const repeat = resolve(out,'repeat');
await build(structuredClone({...config,build:{...config.build,outDir:repeat}}));
assert.deepEqual(await files(repeat),assets);
const gzip = Object.values(assets).reduce((n,f)=>n+f.gzip,0);
assert(gzip<=limits.gzipBytes);
assert.equal(Object.keys(assets).filter(p=>p.endsWith('.wasm')).length,1);
console.log('Study build',gzip,'gzip bytes');
const report = {limits,assets,reference:await reference(),profiles:{},geometryHashes:{}};
const url = 'http://127.0.0.1:4201/study/';
const server = await preview({...config,preview:{host:'127.0.0.1',port:4201,strictPort:true}});
const appURL = 'http://127.0.0.1:4202/picatinny/';
async function exercise(profile,browser) {
  const limited = profile==='limited';
  report.chrome = browser.version();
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
  const context = await browser.newContext();
  const traffic = [],errors = [];
  let block = false;
  await context.route('**/*',route=>{
    const r = route.request(),href = r.url();
    if (href.startsWith('blob:')) return route.continue();
    if (r.method()!=='GET'||(!href.startsWith(url)&&!href.startsWith(appURL))||/[?#]/.test(href)) {
      errors.push(href);
      return route.abort();
    }
    traffic.push(href);
    if (block && href.startsWith(url) && href.endsWith('.wasm')) return route.abort();
    return route.continue();
  });
  const productPage = await context.newPage();
  await productPage.goto(appURL);
  await productPage.locator('#download:enabled').waitFor();
  report.productRequests = [...new Set(traffic)];
  assert(traffic.some(p=>p.includes('manifold-')));
  assert(traffic.every(p=>p.startsWith(appURL)&&!/step\.worker|replicad|brepkit/.test(p)));
  await productPage.setInputFiles('#file',resolve(root,'../../public/example-project.json'));
  await productPage.locator('#fileNotice.good').waitFor();
  await productPage.locator('#download:enabled').waitFor();
  async function checkProduct() {
    const event = productPage.waitForEvent('download');
    await productPage.click('#download');
    const file = await event;
    assert.equal(file.suggestedFilename(),'picatinny_assembly_mm.zip');
    const zip = await readFile(await file.path());
    assert.equal(hash(zip),'79fbc3822ea405367850eec575a13f895bbe6d75ba93e8ef040e393f8d7f2a79');
    assert.equal(hash(legacySTL(zip)),'c1fa9829a0fe87c09979670db7e00dd4bc687f001bf61fcb84ac9b1be4635665');
  }
  await checkProduct();
  {
    const page = await context.newPage();
    if (limited) {
      await page.setViewportSize({width:390,height:844});
    }
    const start = traffic.length;
    await page.goto(url);
    await page.waitForFunction(()=>window.study);
    environment.hardCap = await page.evaluate(()=>{
      try { new WebAssembly.Memory({initial:1601}); return false; }
      catch(error) { return error.name==='RangeError'; }
    });
    assert.equal(environment.hardCap,limited);
    assert(!traffic.slice(start).some(p=>p.endsWith('.wasm')));
    const dir = resolve(out,profile);
    await mkdir(dir,{recursive:true});
    const rows = {}, tests = {}, processMemory = {};
    for (const sample of cases) {
      const mode = {sample,design:designs[sample],memoryLimit:limited?100*1024**2:limits.wasmBytes};
      const runs = [];
      await memory('start');
      for (let i=0;i<15;i++) {
        const restart = i<5;
        const row = await page.evaluate(async({mode,restart})=>{
          if (restart) window.study.reset();
          const {bytes,...result} = await window.study.run(mode);
          if (!bytes) return result;
          return {...result,size:bytes.length,encoded:bytes.toBase64()};
        },{mode,restart});
        if (row.code) throw new Error([profile,sample,i,row.code].join('/'));
        const {encoded,...timing} = row;
        assert(row.elapsedMs<(limited?limits.limitedMs:limits.desktopMs));
        if (!restart) assert(row.elapsedMs<limits.repeatMs);
        const data = Buffer.from(encoded,'base64');
        assert.equal(data.length,row.size);
        assert.equal((data.toString('ascii').match(/MANIFOLD_SOLID_BREP\(/g)||[]).length,1);
        const key = geometryHash(data);
        report.geometryHashes[sample] ??= key;
        assert.equal(key,report.geometryHashes[sample]);
        if (i===0||i===14) {
          await writeFile(resolve(dir,sample+(i?'-warm':'')+'.step'),data);
          timing.sha256 = hash(data);
        }
        runs.push({restart,...timing});
      }
      rows[sample] = runs;
      processMemory[sample] = await memory('end');
      console.log(profile,sample,runs[0].size,'bytes, max ms',Math.max(...runs.map(r=>r.elapsedMs)));
    }
    const call = m=>page.evaluate(async mode=>{
      const {code,id,bytes} = await window.study.run(mode);
      return {code,id,size:bytes?.length,active:window.study.current()};
    },m);
    const valid = {sample:'plate'};
    const stale = await page.evaluate(async mode=>{
      const start = window.study.starting();
      const old = window.study.run({...mode,notifyStart:true});
      await Promise.race([start,old.then(()=>{throw new Error('missed start');})]);
      const t = performance.now();
      const current = window.study.run({sample:'tube'});
      const {code} = await old;
      const cancelMs = performance.now()-t;
      const result = await current;
      return {code,cancelMs,recoveryMs:performance.now()-t,
        recovered:result.bytes?.length>0 && result.id===window.study.current()};
    },{sample:'rail',design:designs.rail});
    assert(stale.recovered && stale.code==='cancelled' && stale.cancelMs<limits.cancelMs);
    tests.cancel = stale;
    const bad = structuredClone(designs.rail);
    bad.rail.value = '0';
    for (const [mode,code] of [[{sample:'unknown'},'unsupported'],[{sample:'rail',design:bad},'dimensions'],
        [{...valid,memoryLimit:1},'capacity']]) {
      const failure = await call(mode);
      assert.equal(failure.code,code);
      assert.equal(failure.active,null);
      assert(!failure.size);
      assert((await call(valid)).size>0);
      tests[code] = true;
    }
    await page.evaluate(()=>window.study.reset());
    block = true;
    const failed = await call(valid);
    assert.equal(failed.code,'engine');
    assert.equal(failed.active,null);
    block = false;
    await checkProduct();
    assert((await call(valid)).size>0);
    tests.blockedWasm = true;
    const storage = await page.evaluate(async()=>[
      localStorage.length,sessionStorage.length,(await indexedDB.databases()).length,
    ]);
    assert.deepEqual(storage,[0,0,0]);
    const requests = traffic.slice(start).filter(p=>p.startsWith(url));
    assert(requests.every(href=>href===url || Object.hasOwn(assets,href.slice(url.length))));
    assert(requests.some(p=>p.endsWith('.wasm')));
    report.profiles[profile] = {rows,tests,storage,processMemory,environment,requests:[...new Set(requests)]};
    await page.close();
  }
  assert.deepEqual(errors,[]);
}

let app;
try {
  app = await preview({configFile:false,root,base:'/picatinny/',build:{outDir:product},
    preview:{host:'127.0.0.1',port:4202,strictPort:true}});
  for (const profile of ['desktop','limited']) {
    const args = ['--enable-unsafe-swiftshader'];
    if (profile==='limited') args.push('--js-flags=--wasm-max-mem-pages=1600');
    const browser = await chromium.launch({channel:'chrome',args});
    try { await exercise(profile,browser); }
    finally { await browser.close(); }
  }
  assert.deepEqual(await files(product),original);
  await writeFile(resolve(out,'study.json'),JSON.stringify(report,null,2)+'\n');
  console.log('Rebuild, traffic, cancellation, limits, recovery and P0 ZIP passed');
} finally {
  await app?.close();
  await server.close();
}
