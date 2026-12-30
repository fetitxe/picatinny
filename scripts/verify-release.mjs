import { legacySTL } from './legacy-stl.mjs';
// P2.1b. Serve two immutable builds on one loopback origin. No Git operations,
// edits to the builds, public network access, service worker or analytics.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,mkdir,readdir,writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname,resolve } from 'node:path';
import { once } from 'node:events';
import { chromium,webkit } from 'playwright';
import { parseDesign,serializeDesign } from '../src/project.js';
import { labels } from '../src/rail-strings.js';

const out = resolve('artifacts/p1-12');
const engine = process.env.RAIL_BROWSER || 'chrome';
const version = JSON.parse(await readFile('package.json')).version;
const fromP1 = process.argv.includes('--p1');
const prior = fromP1?'P1':'P0';
const folder = resolve(out,'upgrade-'+(fromP1?'p1-':'')+engine);
await mkdir(folder,{recursive:true});
const sha = data=>createHash('sha256').update(data).digest('hex');
async function snapshot(path) {
  const files = new Map();
  for (const f of (await readdir(path,{recursive:true})).sort()) {
    if (!extname(f)) continue;
    const body = await readFile(resolve(path,f));
    files.set(f.replaceAll('\\','/'),{hash:sha(body),body});
  }
  assert(files.get('index.html').body.toString().includes('/picatinny/assets/'));
  return files;
}
const previous = await snapshot(fromP1?resolve('artifacts/distribution/published'):resolve(out,'legacy/dist'));
const candidate = await snapshot(resolve('dist'));
const manifest = set=>Object.fromEntries([...set].map(([name,item])=>[name,item.hash]));
const report = {engine,version,prior,[prior.toLowerCase()]:manifest(previous),candidate:manifest(candidate),checks:[],requests:[],errors:[]};
assert.equal(previous.size,fromP1?56:19);
assert.equal(previous.has('example-complete.json'),fromP1);
const signature='brand/alpha-wolves-tactical.svg';
assert(candidate.has('collection-p2.json'));
if(fromP1){
  assert(previous.get(signature).body.equals(candidate.get(signature).body));
  assert(previous.get('index.html').body.toString().includes('ALPHA WOLVES TACTICAL'));
}
assert(candidate.has('example-complete.json'));
const types = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json',
  '.wasm':'application/wasm','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.txt':'text/plain'};
const base = '/picatinny/';
let site = previous;
const server = createServer((request,response)=>{
  if (request.url==='/favicon.ico') { response.writeHead(204).end(); return; }
  const path = request.url.slice(base.length)||'index.html';
  const file = site.get(path);
  if (!file || request.method!=='GET' || !request.url.startsWith(base)) {
    report.errors.push(request.url);
    response.writeHead(404).end();
    return;
  }
  const headers = {'Content-Security-Policy':"connect-src 'self'; img-src 'self' data:; worker-src 'self' blob:; form-action 'none'",
    'Content-Type':types[extname(path)],ETag:'"'+file.hash+'"',
    'Cache-Control':path.startsWith('assets/')?'public, max-age=600':'no-cache'};
  const cached = request.headers['if-none-match']===headers.ETag;
  report.requests.push([site===previous?prior:'P2',path,cached?304:200]);
  response.writeHead(cached?304:200,headers).end(cached?undefined:file.body);
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const url = 'http://127.0.0.1:'+server.address().port+base;
let browser,page;
const ready = ()=>page.waitForSelector('#status[data-state=ready]');
const click = id=>page.click('#'+id);
async function download(id) {
  const [file] = await Promise.all([page.waitForEvent('download'),click(id)]);
  return readFile(await file.path());
}
async function load(data,valid=true) {
  await page.setInputFiles('#file',{name:'sensor-712591.json',mimeType:'application/json',buffer:data});
  await page.waitForFunction(msg=>document.querySelector('#fileNotice').textContent.includes(msg),
    valid?'Project opened':labels.en.unchanged);
  await ready();
  if (valid) {
    const expected = site===previous ? data : serializeDesign(parseDesign(data.toString()));
    assert.deepEqual(JSON.parse(await download('save')),JSON.parse(expected));
  }
}
async function visit(clean=false) {
  if (clean) {
    await page?.context().close();
    const context = await browser.newContext({acceptDownloads:true,serviceWorkers:'block'});
    // Route interception would disable the HTTP cache. The test server sets CSP.
    page = await context.newPage();
    page.on('pageerror',e=>report.errors.push(String(e)));
    page.on('request',req=>{
      if (!req.url().startsWith(url) && !req.url().startsWith('blob:')) report.errors.push(req.url());
    });
    page.setDefaultTimeout(20000);
    await page.goto(url);
  } else await page.reload();
  await ready();
  assert.equal(page.url(),url);
  const spanish=clean && site===previous;
  assert.equal(await page.inputValue('#lang'),spanish?'es':'en');
  if (spanish) await page.selectOption('#lang','en');
  assert.equal(await page.textContent('#analyticsState'),labels.en.trackingOff);
  assert.equal(await page.locator('#viewport canvas').count(),1);
  assert.equal(await page.locator('#cadFormat').count(),site===candidate || fromP1?1:0);
  if (site===candidate) {
    assert.equal(await page.textContent('#release'),version);
    assert.equal(await page.inputValue('#cadFormat'),'stl');
    assert.equal(await page.textContent('#entryCount'),'0');
  }
  assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),sessionStorage.length,document.cookie]),
    [clean && site===candidate?[]:['picatinny.language'],0,'']);
  if (engine==='chrome') assert.equal(await page.evaluate(async()=>(await indexedDB.databases()).length),0);
}
try {
  browser = engine==='webkit'?await webkit.launch():await chromium.launch({
    channel:engine,args:['--enable-unsafe-swiftshader'],
  });
  report.browser = browser.version();
  await visit(true);
  const old = [];
  const names = ['rail','fixings','assembly','project'];
  if (fromP1) names.push('lugs','faces','knob','complete');
  for (const name of names) {
    const file = 'example-'+name+'.json';
    assert.deepEqual(parseDesign(previous.get(file).body.toString()),parseDesign(candidate.get(file).body.toString()));
    await load(previous.get(file).body);
    const json = await download('save');
    const hash = sha(await download('download'));
    old.push({name,json,hash});
  }
  report.checks.push(prior+' real JSON, STL and ZIP downloads for '+old.length+' examples');
  site = candidate;
  await visit();
  for (const {json,hash} of old) {
    await load(json);
    assert.equal(sha(legacySTL(await download('download'))),hash);
  }
  report.legacy = Object.fromEntries(old.map(r=>[r.name,r.hash]));
  report.checks.push('same origin '+prior+' to P2, language retained, migrated projects and identical geometry');
  await load(candidate.get('example-complete.json').body);
  const latest = await download('save');
  const assembled = await download('download');
  assert.equal(sha(legacySTL(assembled)),'8d8dab70f4fa73b277356feb9041aa54471857701f9d4577193355e3e85a1e47');
  await click('library');
  await click('collectionTab');
  await click('addEntry');
  await page.fill('#entryTitle','Private 712591');
  await click('applyEntry');
  const collection = await download('saveLibrary');
  assert.deepEqual(JSON.parse(collection).entries[0].project,JSON.parse(latest));
  await click('closeLibrary');
  await page.selectOption('#cadFormat','step');
  const cad = await download('download');
  assert.equal(cad.readUInt32LE(0),0x04034b50);
  await writeFile(resolve(folder,'assembly_step.zip'),cad);
  const samples=candidate.get('collection-p2.json').body;
  await click('library');
  await click('collectionTab');
  const importSamples=async()=>{
    await page.setInputFiles('#libraryFile',{name:'p2.json',mimeType:'application/json',buffer:samples});
    await page.waitForFunction(()=>document.querySelector('#entryCount').textContent==='10');
    assert(samples.equals(await download('saveLibrary')));
  };
  await importSamples();
  await click('closeLibrary');
  report.checks.push('seven-piece project v23, collection v1, STL and STEP');
  site = previous;
  await visit();
  await load(old[3].json);
  for (const unsupported of [latest,collection]) {
    await load(unsupported,false);
    assert.equal(sha(await download('download')),old[3].hash);
    assert.deepEqual(JSON.parse(await download('save')),JSON.parse(old[3].json));
  }
  if (fromP1) {
    await click('library');
    await click('collectionTab');
    await page.setInputFiles('#libraryFile',{name:'collection.json',mimeType:'application/json',buffer:collection});
    await page.waitForFunction(msg=>document.querySelector('#libraryStatus').textContent.includes(msg),labels.en.version);
    assert.equal(await page.textContent('#entryCount'),'0');
    await click('closeLibrary');
    assert.equal(await page.textContent('#release'),'0.18.0');
    assert.deepEqual(JSON.parse(await download('save')),JSON.parse(old[3].json));
  }
  report.checks.push('rollback to '+prior+' rejects v23 and collection, keeps v4');
  site = candidate;
  await visit();
  await load(latest);
  assert(assembled.equals(await download('download')));
  await visit(true);
  await click('library');
  await click('collectionTab');
  await page.setInputFiles('#libraryFile',{name:'collection-712591.json',mimeType:'application/json',buffer:collection});
  await page.waitForFunction(()=>document.querySelector('#entryCount').textContent==='1');
  assert(collection.equals(await download('saveLibrary')));
  await page.locator('#entryList [data-action=openEntry]').click();
  await ready();
  assert(assembled.equals(await download('download')));
  assert(latest.equals(await download('save')));
  await visit(true);
  await click('library');
  await click('collectionTab');
  await importSamples();
  await page.locator('#entryList [data-action=openEntry]').last().click();
  await ready();
  assert.deepEqual(JSON.parse(await download('save')),JSON.parse(samples).entries.at(-1).project);
  assert.deepEqual(report.errors,[]);
  report.checks.push('P2 restored, clean session, local collection and v23 byte-identical');
  await writeFile(resolve(folder,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(engine,report.browser,report.checks.length,'checks',previous.size,candidate.size,'files');
} catch (error) {
  console.error(engine,report.checks,report.errors,report.requests.slice(-4),
    await page?.textContent('#fileNotice'),await page?.locator('#stepText').allTextContents());
  throw error;
} finally {
  await browser?.close();
  server.close();
}
