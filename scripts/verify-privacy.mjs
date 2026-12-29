// Exercise production URL guards without contacting GitHub, Umami or Ko-fi.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { build } from 'vite';

const out = resolve('artifacts/stage6');
const id = '11111111-2222-4333-8444-555555555555';
const root = 'https://fetitxe.github.io/picatinny/';
const endpoint = 'https://gateway.umami.is/api/send';
const sponsor = 'https://ko-fi.com/alphawolves';
const marker = 'private-712591';
const places = [];
await mkdir(out,{recursive:true});
for (const variant of ['without','with']) {
  process.env.VITE_PICATINNY_UMAMI_ID = variant==='with' ? id : '';
  await build({logLevel:'error',build:{outDir:resolve(out,variant),emptyOutDir:true}});
}

const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const sample = await readFile('public/example-project.json');
const ready = page=>page.locator('body:has(#status[data-state=ready]) #download:enabled').waitFor();
async function save(page,selector) {
  const event = page.waitForEvent('download');
  await page.click(selector);
  return readFile(await (await event).path());
}

async function check(mode, base=root, active=false) {
  const dir = resolve(out,mode==='missing'?'without':'with');
  const files = new Set((await readdir(dir,{recursive:true})).map(file=>file.replaceAll('\\','/')));
  const context = await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
  context.setDefaultTimeout(15000);
  const events = [], errors = [], resources = [];
  let outbound = 0;
  try {
    await context.addInitScript(mode=>{
      if (mode==='gpc') Object.defineProperty(navigator,'globalPrivacyControl',{value:true});
      if (mode==='dnt') Object.defineProperty(navigator,'doNotTrack',{value:'1'});
      if (mode==='no-storage') Object.defineProperty(window,'localStorage',{get(){ throw Error('disabled'); }});
    },mode);
    await context.route('**/*',async route=>{
      const req = route.request();
      const url = new URL(req.url());
      if (url.protocol==='blob:') return route.continue();
      if (url.href===endpoint) {
        if (req.method()!=='POST' || req.headers().referer || req.headers().cookie) errors.push('headers');
        events.push(req.postDataJSON());
        return mode==='blocked' ? route.abort('blockedbyclient') :
          route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},json:{}});
      }
      if (url.href===sponsor) {
        outbound++;
        if (req.headers().referer) errors.push('sponsor referrer');
        return route.fulfill({contentType:'text/html',body:'Ko-fi test'});
      }
      const filename = req.resourceType()==='document'?'index.html':url.pathname.slice('/picatinny/'.length);
      if (req.method()!=='GET' || url.origin!==new URL(base).origin || !files.has(filename)
        || (filename!=='index.html' && (!url.pathname.startsWith('/picatinny/') || url.search))) {
        errors.push(req.method()+' '+url.href);
        return route.abort();
      }
      resources.push(filename);
      return route.fulfill({path:resolve(dir,filename),...(filename.endsWith('.wasm')?{contentType:'application/wasm'}:{})});
    });
    const page = await context.newPage();
    page.on('pageerror',e=>errors.push(String(e)));
    const entry = base+(base.includes('?')?'&':'?')+'probe='+marker+'#'+marker;
    await page.goto(entry);
    await ready(page);
    assert.equal(await page.textContent('#analyticsState'),active?'Umami · Metrics enabled':'Umami · Metrics disabled');
    assert.match(await page.textContent('[data-text=support]'),/new tab/);
    const stl = await save(page,'#download');
    assert.equal(stl.length,84+50*stl.readUInt32LE(80));
    if (['enabled','blocked','no-storage'].includes(mode)) {
      await page.selectOption('#lang','es');
      assert.equal(page.url(),entry.replace(root,root+'es/'));
      await page.fill('#length','71.2591');
      await ready(page);
      const json = await save(page,'#save');
      assert(json.includes('71.2591'));
      const before = await save(page,'#download');
      await page.click('[data-view=top]');
      const canvas = page.locator('#viewport canvas');
      const snap = async name=>{
        await canvas.scrollIntoViewIfNeeded();
        // Exclude fractional edge pixels shared with the translated toolbar.
        const {x,y,width,height} = await canvas.boundingBox();
        const clip = {x:x+2,y:y+2,width:width-4,height:height-4};
        return page.screenshot({clip,path:resolve(out,mode+'-'+name+'.png')});
      };
      const view = await snap('before');
      const axes = await page.innerHTML('#axes');
      await page.selectOption('#lang','en');
      assert.match(await page.textContent('[data-text=support]'),/new tab/);
      assert.equal(await page.innerHTML('#axes'),axes);
      assert.equal(await page.getAttribute('[data-view=top]','aria-pressed'),'true');
      const after = await snap('after');
      const delta = await page.evaluate(async images=>{
        const [a,b] = await Promise.all(images.map(async source=>{
          const bytes = Uint8Array.from(atob(source),c=>c.charCodeAt(0));
          const bmp = await createImageBitmap(new Blob([bytes],{type:'image/png'}));
          const ctx = new OffscreenCanvas(bmp.width,bmp.height).getContext('2d');
          ctx.drawImage(bmp,0,0);
          return ctx.getImageData(0,0,bmp.width,bmp.height);
        }));
        if (a.width!==b.width || a.height!==b.height) return Infinity;
        return a.data.reduce((max,v,i)=>Math.max(max,Math.abs(v-b.data[i])),0);
      },[view,after].map(b=>b.toString('base64')));
      assert(delta<=3,'viewport changed with language: '+delta);
      assert(before.equals(await save(page,'#download')));
      assert(json.equals(await save(page,'#save')));
      const input = buffer=>page.setInputFiles('#file',{name:marker+'.json',mimeType:'application/json',buffer});
      await input(Buffer.from(marker));
      await page.locator('#fileNotice:not(.good)').waitFor();
      await input(sample);
      await page.locator('#fileNotice.good').waitFor();
      await ready(page);
      const zip = await save(page,'#download');
      assert.equal(zip.readUInt32LE(0),0x04034b50);
      await page.selectOption('#lang','es');
      assert(zip.equals(await save(page,'#download')));
      await page.fill('#width','15');
      await page.locator('#errors button').first().waitFor();
      const draft = await save(page,'#save');
      await page.selectOption('#lang','en');
      assert(await page.isDisabled('#download'));
      assert(draft.equals(await save(page,'#save')));
      await page.click('#library');
      await page.click('#collectionTab');
      await page.click('#addEntry');
      await page.fill('#entryTitle',marker);
      await page.fill('#entryTags','private, '+marker);
      await page.click('#applyEntry');
      const collection = await save(page,'#saveLibrary');
      assert(collection.includes(marker));
      assert.deepEqual(JSON.parse(collection).entries[0].project,JSON.parse(draft));
      await page.setInputFiles('#libraryFile',{name:marker+'.json',mimeType:'application/json',buffer:collection});
      await page.locator('#libraryStatus').filter({hasText:'Collection opened'}).waitFor();
      await page.click('#closeLibrary');
      assert.equal(page.url(),entry);
      if (mode!=='no-storage') assert.deepEqual(await page.evaluate(()=>({...localStorage})),{'picatinny.language':'en'});
      assert.deepEqual(await page.evaluate(async()=>[sessionStorage.length,(await indexedDB.databases()).length,document.cookie]),[0,0,'']);
      assert.equal(outbound,0);
      const tab = context.waitForEvent('page');
      await page.click('[data-text=support]');
      const next = await tab;
      await next.waitForLoadState();
      assert.equal(next.url(),sponsor);
      assert(await next.evaluate(()=>window.opener===null));
      assert.equal(outbound,1);
      await page.reload();
      await ready(page);
      assert.equal(await page.textContent('#entryCount'),'0');
      assert.equal(await page.inputValue('#count'),'6');
      assert.equal(await page.inputValue('#lang'),'en');
    }
    assert.deepEqual(errors,[]);
    assert(resources.some(file=>file.endsWith('.wasm')));
    assert(resources.some(file=>file.startsWith('assets/geometry.worker-')));
    if (!active) assert.deepEqual(events,[]);
    else {
      assert.equal(events.filter(e=>!e.payload.name).length,2);
      assert.equal(events.filter(e=>e.payload.name==='first-generation').length,2);
      assert.equal(events.filter(e=>e.payload.name==='generation').length,2);
      for (const format of ['json','stl','zip']) assert(events.some(e=>e.payload.data?.format===format));
      for (const category of ['import','validation']) assert(events.some(e=>e.payload.data?.category===category));
      for (const event of events) {
        const {language,name,data} = event.payload;
        assert(['es','en'].includes(language));
        const payload = {website:id,hostname:'fetitxe.github.io',title:'Picatinny · ALPHA WOLVES TACTICAL',referrer:'',url:language==='es'?'/picatinny/es/':'/picatinny/',language};
        if (name) {
          assert(['first-generation','generation','download','failure'].includes(name));
          payload.name = name;
          assert(['rail','assembly','clamp'].includes(data.component));
          payload.data = {component:data.component};
          if (name==='download') {
            assert(['json','stl','zip'].includes(data.format));
            payload.data.format = data.format;
          }
          if (name==='failure') {
            assert(['import','validation'].includes(data.category));
            payload.data.category = data.category;
          }
        }
        assert.deepEqual(event,{type:'event',payload});
      }
      assert(!JSON.stringify(events).match(/71[.,]2591|private|712591|\.json|\.zip|\.stl/));
    }
    places.push({mode,resources:[...new Set(resources)],events,outbound});
    console.log(mode,events.length,'intercepted events');
  } finally { await context.close(); }
}

try {
  await check('enabled',root,true);
  await check('blocked',root,true);
  await check('missing');
  await check('opt-out',root+'?analytics=off');
  await check('gpc');
  await check('dnt');
  await check('no-storage',root+'?analytics=off');
  await check('killflash',new URL('/killflash/',root).href);
  await check('copy','https://copy.test/picatinny/');
  await writeFile(resolve(out,'privacy.json'),JSON.stringify({chrome:browser.version(),places},null,2)+'\n');
} finally { await browser.close(); }
