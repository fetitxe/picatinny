// P2-I. Use the actual browser timers and the built app, without modifying dist.
import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium } from 'playwright';
import { checkStepFile } from '../src/step-file.js';

for(const archive of [false,true]) {
  const size=(archive?32:16)*1024**2;
  const ids=archive?['a','b']:['a'];
  const plan={archive,parts:ids.map(id=>({id})),type:archive?'application/zip':'model/step',name:archive?'test.zip':'a.step'};
  const test=bytes=>checkStepFile(plan,{...plan,ids,data:new ArrayBuffer(bytes)});
  test(size-1);
  test(size);
  assert.throws(()=>test(size+1),/capacity/);
}
const out='artifacts/p2-8/acceptance';
await mkdir(out,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4377,strictPort:true}});
let browser;
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({locale:'es-ES'});
  const report={browser:browser.version(),screens:[],downloads:[],intercepted:[]};
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('download',d=>report.downloads.push(d.suggestedFilename()));
  page.setDefaultTimeout(90000);
  const silence=kind=>page.route('**/assets/'+kind+'.worker-*.js',route=>{
    report.intercepted.push(kind);
    return route.fulfill({contentType:'text/javascript',body:'self.onmessage=()=>{};'});
  },{times:1});
  async function download(selector) {
    const [file]=await Promise.all([page.waitForEvent('download'),page.click(selector)]);
    return readFile(await file.path());
  }
  await silence('geometry');
  const start=Date.now();
  await page.goto('http://127.0.0.1:4377/picatinny/');
  await page.waitForSelector('#status[data-state=error]');
  report.meshMs=Date.now()-start;
  assert(report.meshMs>=14990);
  assert.match(await page.textContent('#issue'),/agotado|timed out/);
  assert(await page.isDisabled('#download'));
  assert(await page.isEnabled('#save'));
  await page.click('#retry');
  await page.waitForSelector('#download:enabled');
  await silence('step');
  await page.selectOption('#cadFormat','step');
  const step=Date.now();
  await page.click('#download');
  await page.waitForSelector('#stepStatus[data-state=failedStep]');
  report.stepMs=Date.now()-step;
  assert(report.stepMs>=59990);
  assert.deepEqual(report.intercepted,['geometry','step']);
  assert.deepEqual(report.downloads,[]);
  assert(await page.isEnabled('#save'));
  assert.match((await download('#download')).toString('ascii'),/^ISO-10303-21;/);
  const sample=await readFile('public/collection-p2.json');
  for(const lang of ['es','en']) {
    await page.selectOption('#lang',lang);
    for(const width of [1440,390,320]) {
      await page.setViewportSize({width,height:844});
      await page.evaluate(()=>window.scrollTo(0,0));
      const layout=await page.evaluate(()=>{
        const {scrollWidth,clientWidth}=document.documentElement;
        const img=document.querySelector('.brandbar img'),select=document.querySelector('#lang');
        const {color,backgroundColor}=getComputedStyle(select);
        return {scrollWidth,clientWidth,color,backgroundColor,visible:img.naturalWidth>0 &&
          img.getBoundingClientRect().right<=select.getBoundingClientRect().left &&
          select.getBoundingClientRect().right<=clientWidth};
      });
      assert(layout.visible && layout.scrollWidth<=layout.clientWidth,JSON.stringify(layout));
      assert.notEqual(layout.color,layout.backgroundColor);
      await page.screenshot({path:out+'/'+lang+'-'+width+'.png'});
      report.screens.push({lang,width,...layout});
    }
    const selector='a[data-text=collectionP2]';
    await page.locator(selector).evaluate(el=>{
      for(let node=el.parentElement;node;node=node.parentElement) if(node.tagName==='DETAILS') node.open=true;
    });
    assert(sample.equals(await download(selector)));
    assert.equal(await page.getAttribute('[data-text=support]','href'),'https://ko-fi.com/alphawolves');
  }
  assert.deepEqual(errors,[]);
  await writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');
  console.log(report);
} finally {
  await browser?.close();
  await server.close();
}
