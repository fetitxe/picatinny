import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium,webkit } from 'playwright';
import { lidCases } from './lid-cases.mjs';
import { serializeDesign } from '../src/project.js';
import { labels } from '../src/rail-strings.js';
import { paceDownload } from './download-pacing.mjs';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = 'artifacts/p2-4/'+engine;
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4222/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4222,strictPort:true}});
let browser;
try {
  browser = engine==='webkit'?await webkit.launch():await chromium.launch({
    channel:engine,args:['--enable-unsafe-swiftshader'],
  });
  const errors = [],checks = [];
  const page = await browser.newPage({viewport:{width:1440,height:1000},hasTouch:true,acceptDownloads:true});
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',route=>{
    const r = route.request(),href = r.url();
    if (href.startsWith('blob:') || (href.startsWith(url) && r.method()==='GET' && !/[?#]/.test(href)))
      return route.continue();
    errors.push(href);
    return route.abort();
  });
  const ready = ()=>page.waitForSelector('#download:enabled');
  const click = id=>page.click('#'+id);
  const input = (id,val)=>page.fill('#'+id,String(val));
  const select = (id,val)=>page.selectOption('#'+id,val);
  const load = async project=>{
    await page.setInputFiles('#file',{name:'draft.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
    await page.waitForSelector('#fileNotice.good');
  };
  const download = async(id='save')=>{
    await paceDownload(engine);
    const event = page.waitForEvent('download');
    await click(id);
    return readFile(await (await event).path());
  };
  const save = async()=>JSON.parse(await download());

  const value = id=>page.inputValue('#'+id);
  const samples = new Map(lidCases());
  const project = key=>JSON.parse(serializeDesign(samples.get(key)));
  await page.goto(url+'es/');
  await ready();
  await page.click('[data-context=clamp]');
  page.once('dialog',d=>d.accept());
  await click('onlyClamp');
  await ready();
  assert.equal(await value('appendage'),'none');
  await select('appendage','hook');
  await ready();
  assert.equal(await value('hookDiameter'),'5,7');
  assert.equal(await value('hookLength'),'12');
  assert((await page.textContent('#hookOpening')).includes('6,3'));
  assert(!await page.isChecked('#hookCover'));
  await click('hookCover');
  await ready();
  await input('hookX','');
  assert(await page.isDisabled('#save'));
  assert(await page.isDisabled('#download'));
  await input('hookX','-3');
  await ready();
  const manual=await save();
  assert.deepEqual(manual,project('lid-manual'));
  await page.waitForSelector('#cablePreview');
  assert(await page.isHidden('#controlPreview'));
  assert(await page.isHidden('#postPreview'));
  const picture=()=>page.locator('#viewport').screenshot();
  const seated=await picture();
  await writeFile(out+'/seat.png',seated);
  await input('cableTravel','50');
  assert.match(await page.textContent('#lidPosition'),/15/);
  const raised=await picture();
  assert.notDeepEqual(raised,seated);
  await writeFile(out+'/raised.png',raised);
  for(const ext of ['stl','step']) {
    await select('cadFormat',ext);
    await ready();
    await writeFile(out+'/hook_lid.'+ext,await download('stl-hook_lid'));
  }
  await page.locator('#cableTravel').press('End');
  assert.equal(await value('cableTravel'),'100');
  const entering=await picture();
  assert.notDeepEqual(entering,raised);
  await writeFile(out+'/entry.png',entering);
  await click('showCable');
  assert(await page.isDisabled('#cableTravel'));
  assert.notDeepEqual(await picture(),entering);
  await click('showCable');
  await page.locator('#cableTravel').press('Home');
  for (const [width,lang] of [[320,'es'],[390,'en'],[1440,'es']]) {
    await page.setViewportSize({width,height:844});
    await select('lang',lang);
    assert((await page.textContent('#appendages')).includes(labels[lang].hookTitle));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('#appendages').screenshot({path:out+'/hook-'+lang+width+'.png'});
  }
  checks.push('rigid lid, keyboard, sweep, seat and cable hidden, ES/EN at 320/390/1440');
  await select('appendage','none');
  await ready();
  const off=await save();
  assert.deepEqual(off.clamp.hook,{...manual.clamp.hook,enabled:false});
  await load(off);
  await page.click('[data-context=clamp]');
  await select('appendage','hook');
  await ready();
  await click('tripartite');
  assert(await page.isDisabled('#download'));
  assert((await page.textContent('#errors')).includes(labels.es.hookLayout));
  const pending=await save();
  await load(pending);
  await page.click('[data-context=clamp]');
  assert(await page.isDisabled('#download'));
  await click('bipartite');
  await ready();
  assert.equal(await value('hookX'),'-3');
  await click('segmented');
  assert(await page.isDisabled('#download'));
  await click('continuous');
  await select('appendage','bracket');
  await ready();
  assert.deepEqual((await save()).clamp.hook,{...manual.clamp.hook,enabled:false});
  await select('appendage','hook');
  await ready();
  assert.deepEqual((await save()).clamp.hook,manual.clamp.hook);
  for (const control of ['knob','cam']) {
    assert(await page.isDisabled('#control option[value='+control+']'));
    await select('appendage','none');
    await select('control',control);
    await select('appendage','hook');
    assert(await page.isDisabled('#download'));
    assert((await page.textContent('#errors')).includes(labels.es.hookControl));
    await select('control','standard');
  }
  await ready();
  await input('hookX','6');
  assert(await page.isDisabled('#download'));
  assert.equal((await save()).clamp.hook.x,'6');
  page.once('dialog',d=>d.dismiss());
  await click('hookReset');
  assert.equal(await value('hookX'),'6');
  page.once('dialog',d=>d.accept());
  await click('hookReset');
  await ready();
  assert.deepEqual((await save()).clamp.hook,project('lid-default').clamp.hook);
  checks.push('disabled, layout, bracket and control conflicts, reload, cancellation and reset');
  await load(JSON.parse(await readFile('docs/ejemplo-p2-3.json','utf8')));
  await ready();
  const prior=await save();
  assert.equal(prior.schema,23);
  assert.equal(prior.clamp.hook.lid,undefined);
  assert.deepEqual(prior.clamp.hook.x,'-3');
  for (const [name,key] of [['pair','lid-manual'],['assembly','lid-zip']]) {
    const sample=project(key);
    await load(sample);
    await ready();
    assert.deepEqual(await save(),sample);
    for (const ext of ['stl','step']) {
      await select('cadFormat',ext);
      await ready();
      await writeFile(out+'/'+name+'-'+ext+'.zip',await download('download'));
    }
  }
  checks.push('v18 to v23, pair and assembly ZIP in STL and STEP with guide');
  assert.deepEqual(errors,[]);
  console.log(engine,browser.version(),checks);
  await writeFile(out+'/checks.json',JSON.stringify({engine,version:browser.version(),checks,errors},null,2));
} finally {
  await browser?.close();
  await server.close();
}
