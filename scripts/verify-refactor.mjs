import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {preview} from 'vite';
import {chromium,webkit} from 'playwright';
import {paceDownload} from './download-pacing.mjs';

const engine=process.env.RAIL_BROWSER??'chrome';
const out='artifacts/refactor/'+engine+'/';
await mkdir(out,{recursive:true});
const port=engine==='webkit'?4398:4397;
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
let browser,p;
const log=[];
try {
  browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
  p=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
  p.setDefaultTimeout(14000);
  p.on('pageerror',e=>{log.push(e);console.error(String(e));});
  p.on('dialog',d=>d.accept());
  const loc=id=>p.locator('#'+id);
  const ready=()=>p.waitForSelector('#download:enabled');
  const get=async id=>{
    await paceDownload(engine);
    const started=p.waitForEvent('download');
    await loc(id).click();
    return readFile(await (await started).path());
  };
  const shot=async name=>loc('viewport').screenshot({path:out+name+'.png',animations:'disabled'});

  const url='http://127.0.0.1:'+port+'/picatinny/';
  await p.route('**/*',route=>{
    const req=route.request();
    if(req.url().startsWith('blob:') || (req.method()==='GET' && req.url().startsWith(url) && !/[?#]/.test(req.url())))
      return route.continue();
    log.push(req.url());
    return route.abort();
  });
  const click=id=>loc(id).click(), select=(id,v)=>loc(id).selectOption(v);
  const load=async data=>{
    await loc('file').setInputFiles({name:'design.json',mimeType:'application/json',buffer:data});
    await p.waitForSelector('#fileNotice.good');
    await ready();
  };
  await p.goto(url);
  await ready();
  await select('variant','holes');
  await select('new-count','3');
  await select('new-pattern','amps');
  await select('new-pattern','byCountPattern');
  assert.equal(await loc('new-count').inputValue(),'3');
  await select('variant','axial');
  const original=await get('save'), stl=await get('download');
  await select('new-metric','M3');
  await select('new-count','2');
  await click('previewFixing');
  await p.waitForSelector('#commitPreview:enabled');
  assert(await loc('save').isDisabled());
  assert(await loc('download').isDisabled());
  assert(await loc('setup').evaluate(n=>n.inert));
  await click('edgesOnly');
  await shot('trial');
  await p.keyboard.press('Escape');
  await ready();
  assert(original.equals(await get('save')));
  assert(stl.equals(await get('download')));
  await click('previewFixing');
  await click('cancelPreview');
  await ready();
  assert(original.equals(await get('save')));
  console.log('Preview, cancellation, unchanged JSON and STL, disabled exports');
  for(const style of ['counterbore','countersink','holes']){
    await select('new-style',style);
    await click('previewFixing');
    await click('commitPreview');
    await ready();
  }
  const mixed=await get('save');
  const blocks=JSON.parse(mixed).rail.blocks;
  assert.deepEqual(blocks.map(b=>b.id),['axial','axial-2','axial-3']);
  assert.deepEqual(blocks.map(b=>b.items.length),[2,2,2]);
  assert.equal(await p.locator('#groups .axial-report').count(),3);
  const exported=await get('download');
  await click('axial-2-edit');
  await loc('axial-2-p1-x').fill(blocks[0].items[0].x);
  assert(await loc('download').isDisabled());
  await click('axial-2-regenerate');
  await ready();
  assert(exported.equals(await get('download')));
  await load(mixed);
  assert(exported.equals(await get('download')));
  await select('cadFormat','step');
  assert.match((await get('download')).toString('ascii',0,30),/ISO-10303-21/);
  console.log('Three groups, conflict and independent regeneration, reload and STEP');
  await click('fresh');
  await ready();
  await select('new-style','nuts');
  assert(await loc('addFixing').isDisabled());
  await click('fixField');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'thickness');
  await loc('thickness').fill('8');
  await click('addFixing');
  await ready();
  await loc('thickness').fill('3');
  assert(await loc('download').isDisabled());
  assert.equal(await loc('axial-rule').textContent(),await loc('fixReason').textContent());
  await click('axial-review');
  await loc('thickness').fill('8');
  await ready();
  for(const style of ['inserts','slots']){
    await select('axial-style',style);
    await ready();
  }
  await loc('axial-travel').fill('6,5');
  await ready();
  assert.equal(JSON.parse(await get('save')).rail.blocks[0].travel,'6.5');
  await click('fresh');
  await p.check('[name=base][value=lugs]');
  await loc('tubeEnabled').check();
  await loc('tubeBand').check();
  await loc('tubeLoops').check();
  await ready();
  const bridge=await get('save');
  await load(bridge);
  assert.equal(await p.locator('.part-row').count(),2);
  assert(bridge.equals(await get('save')));
  console.log('Shared size correction, slot travel, custom lugs with bridge and straps');
  await click('fresh');
  await ready();
  await select('variant','axial');
  await select('new-style','slots');
  for(const [lang,width] of [['es',320],['en',390]]){
    await p.setViewportSize({width,height:844});
    await select('lang',lang);
    await click('previewFixing');
    await p.waitForSelector('#commitPreview:enabled');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.screenshot({path:out+'trial-'+width+'.png'});
    await click('cancelPreview');
    await ready();
    await loc('variant').scrollIntoViewIfNeeded();
    assert(await p.evaluate(()=>document.getElementById('jump').getBoundingClientRect().top>=-1));
    await p.screenshot({path:out+'fields-'+width+'.png'});
  }
  await click('clampTab');
  await click('addClamp');
  await ready();
  await select('obj-family','passage');
  await click('obj-previewFixing');
  await click('commitPreview');
  await ready();
  assert.equal(JSON.parse(await get('save')).clamp.blocks[0].kind,'band');
  assert.deepEqual(log,[]);
  console.log(engine,browser.version(),'mobile preview, Clamp and Rail, no external requests');
} catch(e){
  if(p) console.log((await p.locator('#errors').textContent({timeout:1000}).catch(()=>''))?.slice(0,480));
  throw e;
} finally {
  await browser?.close();
  await server.close();
}
