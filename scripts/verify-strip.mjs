import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium,webkit } from 'playwright';
import { stripCases,fixAt,stripRail } from './strip-cases.mjs';
import { addFixing } from './choose-fixing.mjs';
import { serializeDesign } from '../src/project.js';
import { labels } from '../src/rail-strings.js';
import { paceDownload } from './download-pacing.mjs';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = 'artifacts/p2-1d/'+engine;
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4218/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4218,strictPort:true}});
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
  const focus = ()=>page.evaluate(()=>document.activeElement.id);
  const base = key=>page.check('[name=base][value='+key+']');
  const answer = async(id,yes)=>{
    page.once('dialog',d=>yes?d.accept():d.dismiss());
    await click(id);
  };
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

  await page.goto(url+'es/');
  await ready();
  await base('lugs');
  await ready();
  const value = id=>page.inputValue('#'+id);
  assert.equal(await value('lugStrip'),'minimal');
  assert.equal(await value('width'),'47,6718');
  assert(!await page.isEditable('#width'));
  await select('lugStrip','expanded');
  await ready();
  assert.equal(await value('width'),'26');
  assert(await page.isEditable('#width'));
  assert.match(await page.textContent('#lugWidths'),/26.*58/s);
  await input('thickness',7);
  for (const side of ['negative','positive']) await input('lug-'+side+'-reach',6);
  await ready();
  await addFixing(page,'amps');
  await ready();
  const samples=new Map(stripCases());
  const project=d=>JSON.parse(serializeDesign(d));
  const amps=await save();
  assert.deepEqual(amps,project(samples.get('strip-amps')));
  await writeFile(out+'/amps.stl',await download('download'));
  for (const [width,lang] of [[320,'es'],[390,'en'],[1440,'es']]) {
    await page.setViewportSize({width,height:844});
    await select('lang',lang);
    const label=labels[lang].lugContinuous;
    assert.equal(await page.getAttribute('#width','aria-label'),label);
    assert((await page.textContent('#lugWidths')).includes(label));
    assert.match(await page.textContent('#lugWidths'),/26.*38/s);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('#lugStripOption').screenshot({path:out+'/strip-'+lang+width+'.png'});
    await page.locator('#lugSettings').screenshot({path:out+'/lugs-'+lang+width+'.png'});
  }
  checks.push('default core, extended strip, shared AMPS, ES/EN at 320/390/1440');
  await click('independent');
  await input('negative','94,0001');
  assert(await page.isDisabled('#download'));
  assert((await page.textContent('#errors')).includes(labels.es.lugBudget));
  assert.equal((await save()).rail.negative,'94.0001');
  await input('negative','94');
  await ready();
  await input('positive','0');
  await click('lug-positive-enabled');
  assert(await page.isDisabled('#download'));
  await input('positive','14');
  await ready();
  assert.equal(await value('width'),'123,6718');
  await click('lug-positive-enabled');
  await click('independent');
  await ready();
  await input('lug-negative-x0','-16');
  await input('lug-positive-x0','-16');
  await ready();
  const customized=await save();
  await base('expanded');
  assert(await page.isDisabled('#download'));
  assert.deepEqual((await save()).rail.lugs,customized.rail.lugs);
  await base('lugs');
  await ready();
  await answer('lug-positive-reset',false);
  assert.deepEqual(await save(),customized);
  await answer('lug-positive-reset',true);
  await ready();
  const reset=await save();
  assert.deepEqual(reset.rail.lugs.negative,customized.rail.lugs.negative);
  assert.equal(reset.rail.lugs.positive.centers,null);
  checks.push('100 mm boundary, one-sided extension, switch base and reset one row');
  page.on('dialog',d=>d.accept());
  const conflict=project({rail:fixAt(stripRail('50'),'nuts',6.0114,17.2202)});
  await load(conflict);
  assert(await page.isDisabled('#download'));
  assert.deepEqual(await save(),conflict);
  assert((await page.textContent('#errors')).includes(labels.es.lugMouth));
  await page.locator('#errors button').first().click();
  assert.equal(await focus(),'nuts-p1-x');
  await input('nuts-p1-x','0');
  await ready();
  assert.deepEqual(await save(),project(samples.get('strip-gap-positive')));
  await load(amps);
  await ready();
  assert.deepEqual(await download('download'),await readFile(out+'/amps.stl'));
  checks.push('stepped mouth, conflict reload, manual repair, repeatable STL');
  const assembly=project(samples.get('strip-cam'));
  await load(assembly);
  await ready();
  assert.deepEqual(await save(),assembly);
  for (const ext of ['stl','step']) {
    await select('cadFormat',ext);
    await ready();
    await writeFile(out+'/assembly-'+ext+'.zip',await download('download'));
  }
  checks.push('cam, two stops, six parts in STL and STEP archives');
  assert.deepEqual(errors,[]);
  console.log(engine,browser.version(),checks);
  await writeFile(out+'/checks.json',JSON.stringify({engine,version:browser.version(),checks,errors},null,2));
} finally {
  await browser?.close();
  await server.close();
}
