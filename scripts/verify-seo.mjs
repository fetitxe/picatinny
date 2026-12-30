import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {preview,createServer} from 'vite';
import {chromium,webkit} from 'playwright';
import {paceDownload} from './download-pacing.mjs';
import {copy,origin,paths} from '../src/site.js';
import {labels} from '../src/rail-strings.js';

const engine=process.env.RAIL_BROWSER??'chrome', out='artifacts/seo/'+engine+'/';
await mkdir(out,{recursive:true});
const port=engine==='chrome'?4490:4494;
const config=i=>({host:'127.0.0.1',port:port+i,strictPort:true});
const base=i=>'http://127.0.0.1:'+(port+i);
const previous=await preview({configFile:false,base:paths.en,build:{outDir:'artifacts/seo/baseline'},preview:config(1)});
const current=await preview({preview:config(0)});
const dev=await createServer({server:{...config(2),watch:null}});
await dev.listen();
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
const report={engine,version:browser.version(),errors:[],pages:[],cases:[],requests:[]};
const url=(lang,i=0)=>base(i)+paths[lang];
const ready=p=>p.waitForSelector('#download:enabled');
async function page(options={}){
  const p=await browser.newPage({viewport:{width:1366,height:930},acceptDownloads:true,serviceWorkers:'block',...options});
  p.setDefaultTimeout(22000);
  p.on('dialog',d=>d.accept());
  p.on('pageerror',e=>report.errors.push(String(e)));
  p.on('response',r=>{if(r.status()>=400) report.errors.push(r.url()+' '+r.status());});
  await p.context().route('**/*',r=>{
    const req=r.request(),u=new URL(req.url());
    if(u.protocol==='blob:')return r.continue();
    if(req.method()!=='GET'||u.hostname!=='127.0.0.1'||(!u.pathname.startsWith(paths.en) && u.port!==String(port+2))){
      report.errors.push(req.url());return r.abort();
    }
    if(!report.requests.includes(u.pathname)) report.requests.push(u.pathname);
    return r.continue();
  });
  return p;
}
async function download(p,id){
  await paceDownload(engine);
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:50000}),p.click('#'+id)]);
  return readFile(await d.path());
}
async function check(p,lang){
  await p.waitForFunction(l=>document.documentElement.lang===l,lang);
  assert.equal(new URL(p.url()).pathname,paths[lang]);
  assert.equal(await p.title(),copy[lang].title);
  assert.equal(await p.locator('h1').innerText(),copy[lang].heading);
  assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),origin+paths[lang]);
  assert.equal(await p.locator('meta[name=description]').getAttribute('content'),copy[lang].description);
  assert.equal(await p.locator('.camera-example img').getAttribute('alt'),copy[lang].alt);
  assert.equal(await p.inputValue('#lang'),lang);
  assert.equal(await p.locator('#analyticsState').textContent(),labels[lang].trackingOff);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+lang);
}
async function staticPages(){
  const p=await page({javaScriptEnabled:false});
  for(const width of [320,390,768,1024,1366]){
    await p.setViewportSize({width,height:900});
    await p.goto(url('en'));
    for(const lang of ['en','es']){
      assert.equal(await p.locator('h1').innerText(),copy[lang].heading);
      assert(await p.locator('#application').isHidden());
      assert(await p.locator('.fallback').isVisible());
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'static overflow '+width+lang);
      assert(await p.locator('.camera-example img').evaluate(img=>img.naturalWidth>0));
      if(width===1366||width===320)await p.screenshot({path:out+'static-'+lang+width+'.png'});
      if(width===1366){
        const links=await p.locator('a[href]').evaluateAll(ls=>ls.map(a=>a.href).filter(h=>h.startsWith(location.origin)));
        for(const href of new Set(links))assert((await p.request.get(href)).ok(),href);
      }
      const other=lang==='es'?'en':'es';
      await p.locator('[data-locale='+other+']').press('Enter');
      await p.waitForURL(url(other));
      report.pages.push({lang,width});
    }
  }
  await p.close();
}
async function navigate(){
  for(const initial of ['es','en']){
    const other=initial==='en'?'es':'en',p=await page({locale:other});
    await p.addInitScript(v=>localStorage.setItem('picatinny.language',v),other);
    await p.goto(url(initial)+'?analytics=off#review');
    await ready(p);await check(p,initial);
    for(const width of [320,390,768,1024,1366]){
      await p.setViewportSize({width,height:925});
      await check(p,initial);
      if(width===320||width===1366)await p.screenshot({path:out+'editor-'+initial+width+'.png'});
    }
    await p.fill('#count','9');await ready(p);
    const canvas=await p.locator('#viewport canvas').elementHandle();
    await p.selectOption('#lang',other);await check(p,other);
    assert.equal(p.url(),url(other)+'?analytics=off#review');
    assert.equal(await p.inputValue('#count'),'9');
    await p.goBack();await check(p,initial);
    assert.equal(await p.inputValue('#count'),'9');
    await p.goForward();await check(p,other);
    assert.equal(await p.inputValue('#count'),'9');
    assert(await canvas.evaluate(c=>c===document.querySelector('#viewport canvas')));
    await p.fill('#count','');await p.waitForSelector('#errors button');
    await p.selectOption('#lang',initial);await check(p,initial);
    assert.equal(await p.inputValue('#count'),'');
    assert(await p.isDisabled('#download'));
    await p.goBack();await check(p,other);
    assert(await p.isDisabled('#download'));
    await p.fill('#count','8');await ready(p);
    await p.click('#library');await p.click('#collectionTab');await p.click('#addEntry');
    await p.fill('#entryTitle','Revision 8');await p.fill('#entryTags','invalid,invalid');
    await p.click('#applyEntry');
    assert.equal(await p.innerText('#entryError'),labels[other].invalidTags);
    await p.goBack();await check(p,initial);
    assert.equal(await p.inputValue('#entryTitle'),'Revision 8');
    assert.equal(await p.inputValue('#entryTags'),'invalid,invalid');
    assert.equal(await p.innerText('#entryError'),labels[initial].invalidTags);
    await p.fill('#entryTags','local');
    await p.click('#applyEntry');
    assert.equal(await p.locator('#entryList article').count(),1);
    await p.goForward();await check(p,other);
    assert.equal(await p.locator('#entryList article h3').innerText(),'Revision 8');
    await p.click('#closeLibrary');
    assert.deepEqual(await p.evaluate(()=>[Object.keys(localStorage),sessionStorage.length,document.cookie]),[['picatinny.language'],0,'']);
    await p.reload();await ready(p);await check(p,other);
    assert.equal(await p.inputValue('#count'),'6');
    assert.equal(await p.locator('#entryCount').textContent(),'0');
    await p.close();
  }
}
async function sessions(){
  const p=await page();
  await p.goto(url('es'));await ready(p);
  const original=await download(p,'save');
  await p.selectOption('#lang','en');
  const roundTrip=async verify=>{
    await p.goBack();await check(p,'es');await verify('es');
    await p.goForward();await check(p,'en');await verify('en');
  };
  await p.click('#sheet');
  await roundTrip(async lang=>{
    assert(await p.isVisible('#sheetDialog[open]'));
    assert.equal(await p.innerText('#sheetTitle'),labels[lang].sheet);
  });
  await p.click('#sheetClose');
  await p.selectOption('#variant','holes');await p.click('#alternatives');await p.click('#option-0');
  await p.click('#previewFixing');await p.waitForSelector('#commitPreview:enabled');
  await roundTrip(async ()=>{
    assert(await p.isEnabled('#commitPreview'));
    for(const id of ['sheet','save','download'])assert(await p.isDisabled('#'+id));
  });
  await p.click('#cancelPreview');await ready(p);
  await p.click('#taskStart [data-task=object]');
  await p.selectOption('#taskChoice','p2-4');
  await roundTrip(async lang=>{
    assert.equal(await p.inputValue('#taskChoice'),'p2-4');
    assert.equal(await p.innerText('#openTask'),labels[lang].openEntry);
  });
  await p.click('#openTask');await ready(p);
  await p.click('#taskReturn');await ready(p);
  assert(original.equals(await download(p,'save')));
  report.sessions=['sheet','preview','task','return'];
  await p.close();
}
async function compare(){
  const sample=await readFile('docs/ejemplo-p2-7.json');
  for(const target of ['baseline','en','es']){
    const p=await page(),baseline=target==='baseline';
    await p.goto(baseline?url('en',1):url(target));await ready(p);
    for(const name of ['rail','camera']){
      if(name==='camera'){
        await p.setInputFiles('#file',{name:'example.json',mimeType:'application/json',buffer:baseline?sample:await readFile('dist/camera.json')});
        await p.waitForSelector('#fileNotice.good');await ready(p);
        if(!baseline){
          const canvas=await p.locator('#viewport canvas').elementHandle();
          await p.click('#exploded');
          await p.click('#isolate-clamp_a');
          for(const lang of [target==='es'?'en':'es',target]){
            await p.selectOption('#lang',lang);await check(p,lang);
            assert.equal(await p.getAttribute('#exploded','aria-pressed'),'true');
            assert.equal(await p.getAttribute('#toggle-rail','aria-pressed'),'false');
            assert(await canvas.evaluate(c=>c===document.querySelector('#viewport canvas')));
          }
        }
      }
      const stem=out+target+'-'+name;
      await writeFile(stem+'.json',await download(p,'save'));
      for(const fmt of ['stl','step']){
        await p.selectOption('#cadFormat',fmt);
        await writeFile(stem+'-'+fmt+(name==='rail'?'.'+fmt:'.zip'),await download(p,'download'));
      }
      report.cases.push([target,name]);
    }
    await p.close();
  }
}
async function plate(){
  const p=await page();
  await p.goto(url('en',2)+'plate.html');await ready(p);
  assert((await p.title()).includes('ALPHA WOLVES TACTICAL'));
  const stl=await download(p,'download');
  await p.selectOption('#lang','en');
  assert(stl.equals(await download(p,'download')));
  await p.check('[name=mode][value=split]');await p.waitForSelector('#download:disabled');
  await p.check('[name=mode][value=flush]');await ready(p);
  assert((await download(p,'download')).length>84);
  await p.close();
}
try{
  for(const fn of [staticPages,navigate,sessions,compare,plate]){
    console.log(fn.name);
    await fn();
  }
  assert.deepEqual(report.errors,[]);
  await writeFile(out+'report.json',JSON.stringify(report,null,2));
  console.log(engine,'OK');
}finally{
  await browser.close();await current.close();await previous.close();await dev.close();
}
