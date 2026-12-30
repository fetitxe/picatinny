import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,mkdir,readdir,writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname,resolve } from 'node:path';
import { once } from 'node:events';
import { chromium,webkit } from 'playwright';
import { parseDesign,serializeDesign } from '../src/project.js';
import { labels } from '../src/rail-strings.js';

import {paceDownload} from './download-pacing.mjs';
import {serializeLibrary,parseLibrary} from '../src/library.js';

const engine=process.env.RAIL_BROWSER||'chrome';
const folder=resolve('artifacts/p3-6',engine);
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
const previous=await snapshot(resolve(process.env.P2_DIST||'artifacts/p3-6/p2'));
const candidate=await snapshot(resolve('dist'));
const report={engine,requests:[],errors:[],cycles:[]};
assert.equal(JSON.parse(previous.get('camera.json').body).schema,22);
assert.equal(JSON.parse(candidate.get('camera.json').body).schema,23);
const types = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json',
  '.wasm':'application/wasm','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.txt':'text/plain'};
const base = '/picatinny/';
let site = previous;
const server = createServer((request,response)=>{
  if (request.url==='/favicon.ico') { response.writeHead(204).end(); return; }
  const path = request.url.slice(base.length).replace(/^es\/$/,'es/index.html')||'index.html';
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
  report.requests.push([site===previous?'P2':'P3',path,cached?304:200]);
  response.writeHead(cached?304:200,headers).end(cached?undefined:file.body);
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const url = 'http://127.0.0.1:'+server.address().port+base;
let browser,page;
const ready = ()=>page.waitForSelector('#status[data-state=ready]');
const click = id=>page.click('#'+id);
async function download(id) {
  await paceDownload(engine);
  const [file] = await Promise.all([page.waitForEvent('download'),click(id)]);
  return readFile(await file.path());
}

async function cycle(lang){
  const target=url+(lang==='es'?'es/':'');
  const context=await browser.newContext({acceptDownloads:true,serviceWorkers:'block'});
  page=await context.newPage();
  page.setDefaultTimeout(45000);
  page.on('pageerror',e=>report.errors.push(String(e)));
  page.on('request',r=>{
    if(!r.url().startsWith('blob:') && (r.method()!=='GET'||!r.url().startsWith(url)||/[?#]/.test(r.url())))report.errors.push(r.url());
  });
  const clean=async()=>{
    assert.equal(page.url(),target);
    assert.equal(await page.inputValue('#lang'),lang);
    assert.equal(await page.textContent('#analyticsState'),labels[lang].trackingOff);
    assert(await page.evaluate(()=>!document.cookie&&!sessionStorage.length&&Object.keys(localStorage).every(k=>k==='picatinny.language')));
    if(engine==='chrome')assert.equal(await page.evaluate(async()=>(await indexedDB.databases()).length),0);
  };
  const visit=async(build,initial=false)=>{
    site=build;
    if(initial)await page.goto(target);else await page.reload();
    await ready();await clean();
    assert.equal(await page.locator('#sheet').count(),build===candidate?1:0);
    assert.equal(await page.textContent('#entryCount'),'0');
  };
  const open=async (id,data)=>page.setInputFiles('#'+id,{name:'local.json',mimeType:'application/json',buffer:data});
  const project=async(data,valid=true)=>{
    await open('file',data);
    if(valid)await page.waitForSelector('#fileNotice.good');
    else await page.locator('#fileNotice').filter({hasText:labels[lang].unchanged}).waitFor();
    await ready();
  };
  const library=async(data,valid=true)=>{
    await click('library');await click('collectionTab');
    await open('libraryFile',data);
    if(!valid)await page.locator('#libraryStatus.lib-error').filter({hasText:labels[lang].version}).waitFor();
    await page.waitForSelector('#entryList article');
    const result=await download('saveLibrary');
    await click('closeLibrary');
    return result;
  };
  await visit(previous,true);
  await project(previous.get('camera.json').body);
  const old=await download('save'), stl22=await download('download');
  const lib22=await library(previous.get('collection-p2.json').body);
  assert.equal(JSON.parse(old).schema,22);
  assert.equal(JSON.parse(lib22).entries.length,10);
  await visit(candidate);
  await project(old);
  const migrated=await download('save');
  assert.deepEqual(JSON.parse(migrated),JSON.parse(serializeDesign(parseDesign(old.toString()))));
  assert.equal(JSON.parse(migrated).schema,23);
  const lib23=await library(lib22);
  assert.deepEqual(JSON.parse(lib23),JSON.parse(serializeLibrary(parseLibrary(lib22.toString()))));
  assert(JSON.parse(lib23).entries.every(e=>e.project.schema===23));
  await project(await readFile('docs/pre-p3-bridge-false-0.json'));
  const current=await download('save'), stl23=await download('download');
  assert.equal(JSON.parse(current).schema,23);
  await visit(previous);
  await project(old);
  assert(lib22.equals(await library(lib22)));
  await project(current,false);
  assert(old.equals(await download('save')));
  assert(stl22.equals(await download('download')));
  assert(lib22.equals(await library(lib23,false)));
  assert(old.equals(await download('save')));
  await visit(candidate);
  await project(current);
  assert(current.equals(await download('save')));
  assert(stl23.equals(await download('download')));
  assert(lib23.equals(await library(lib23)));
  await click('library');await click('collectionTab');
  await page.locator('#entryList [data-action=openEntry]').last().click();
  await ready();
  assert.deepEqual(JSON.parse(await download('save')),JSON.parse(lib23).entries.at(-1).project);
  await clean();
  report.cycles.push({lang,versions:[22,23,22,23],entries:10,digests:[old,lib22,current,lib23,stl22,stl23].map(sha)});
  await context.close();
  console.log(engine,lang,'P2 → P3 → P2 → P3 OK');
}
try{
  browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
  report.version=browser.version();
  for(const lang of ['es','en'])await cycle(lang);
  assert.deepEqual(report.errors,[]);
  await writeFile(resolve(folder,'rollback.json'),JSON.stringify(report,null,2));
}finally{await browser?.close();server.close()}
