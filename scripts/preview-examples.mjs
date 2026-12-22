import {chromium} from 'playwright';
import {preview} from 'vite';
import {resolve} from 'node:path';
import {mkdir} from 'node:fs/promises';

const out = resolve('artifacts/p1-12/gallery');
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4206/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4206,strictPort:true}});
let browser;
try {
  browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport:{width:1280,height:840},deviceScaleFactor:1.5});
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.goto(url);
  const ready = ()=>page.waitForSelector('#download:enabled');
  await ready();
  await page.addStyleTag({content:`
    .inspection{position:static}
    #axes{visibility:hidden}
    #viewport{position:fixed;inset:0 auto auto 0;z-index:5;width:378px;height:160px;min-height:0!important;background-color:#1e2421}
  `});
  for (const name of ['rail','fixings','assembly','project','lugs','faces','knob','complete']) {
    await page.setInputFiles('#file',resolve('public/example-'+name+'.json'));
    await page.locator('#fileNotice.good').waitFor();
    await ready();
    const view = name==='faces'?'bottom':'iso';
    await page.locator('[data-view='+view+']').evaluate(b=>b.click());
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    await page.locator('#viewport').screenshot({type:'jpeg',quality:87,path:resolve(out,name+'.jpg')});
  }
} finally {
  await browser?.close();
  await server.close();
}
