import {preview} from 'vite';
import {chromium,webkit} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const engine=process.env.RAIL_BROWSER||'chrome';
const port={chrome:4351,msedge:4352,webkit:4353}[engine],url='http://127.0.0.1:'+port+'/picatinny/';
const out='artifacts/p2-7/mount/'+engine;
await mkdir(out,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
let browser;
try{
  browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({acceptDownloads:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',r=>{
    const u=r.request().url();
    if(u.startsWith('blob:')||(u.startsWith(url)&&r.request().method()==='GET'&&!/[?#]/.test(u)))return r.continue();
    errors.push(u);
    return r.abort();
  });
  const ready=()=>page.waitForSelector('#download:enabled');
  const get=async id=>{
    const event=page.waitForEvent('download');
    await page.click('#'+id);
    return readFile(await (await event).path());
  };
  await page.goto(url);
  await ready();
  page.on('dialog',d=>d.accept());
  const file='docs/ejemplo-p2-7.json';
  await page.setInputFiles('#file',file);
  await page.waitForSelector('#fileNotice.good');
  await ready();
  assert.equal(await page.locator('.part-row').count(),3);
  assert.deepEqual(JSON.parse(await get('save')),JSON.parse(await readFile(file)));
  for(const ext of ['stl','step']){
    await page.selectOption('#cadFormat',ext);
    await ready();
    await writeFile(out+'/'+ext+'.zip',await get('download'));
  }
  assert.deepEqual(errors,[]);
  console.log(engine,browser.version(),'3 parts, JSON, STL, STEP');
}finally{await browser?.close();await server.close()}
