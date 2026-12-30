import { addFixing } from './choose-fixing.mjs';
import assert from 'node:assert/strict';
import { paceDownload } from './download-pacing.mjs';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium,webkit } from 'playwright';
import { preview } from 'vite';
import { labels } from '../src/rail-strings.js';
import { parseDesign,serializeDesign,newDesign } from '../src/project.js';
import { defaultLugs } from '../src/lugs.js';
import { addBlock,changeItem } from '../src/fixings.js';
import { parseLibrary } from '../src/library.js';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = resolve('artifacts/p1-5',engine);
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4208/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4208,strictPort:true}});
let browser,page;
const report = {engine,errors:[],tests:[],files:[]};
const click = id=>page.click('#'+id);
const ready = ()=>page.waitForSelector('#download:enabled');
const text = id=>page.textContent('#'+id);
const same = (a,b)=>assert(a.equals(b),'download changed');
const count = async n=>assert.equal(await page.locator('.part-row').count(),n);
const shot = async name=>{
  await page.locator('#lugSettings').scrollIntoViewIfNeeded();
  await page.screenshot({path:resolve(out,name+'.png'),animations:'disabled'});
};
async function answer(run,accept,expected) {
  const pending = page.waitForEvent('dialog').then(async d=>{
    await (accept?d.accept():d.dismiss());
    return d.message();
  });
  const [message] = await Promise.all([pending,run()]);
  assert(message && (!expected || message.includes(expected)),message);
}
async function download(id,name,filename=name) {
  await paceDownload(engine);
  const event = page.waitForEvent('download');
  await click(id);
  const item = await event, data = await readFile(await item.path());
  if (name) {
    assert.equal(item.suggestedFilename(),name);
    await writeFile(resolve(out,filename),data);
    report.files.push(filename);
  }
  return data;
}
async function locked(code,n) {
  await page.waitForSelector('#status[data-state=error]');
  assert.equal(await page.locator('#errors button').count(),n);
  const expected = labels.es[code].replace('{min}','2').replace('{max}','4');
  assert((await text('errors')).includes(expected),await text('errors'));
  assert(await page.isEnabled('#save'));
  assert(await page.isDisabled('#download'));
  assert.equal(await page.locator('.part-row button:enabled,#clampZip:enabled,#auxZip:enabled').count(),0);
}
async function load(data) {
  await page.setInputFiles('#file',{name:'draft.json',mimeType:'application/json',buffer:data});
  await page.waitForFunction(msg=>document.querySelector('#fileNotice').textContent===msg,labels.es.loaded);
}
try {
  browser = engine==='webkit'?await webkit.launch():await chromium.launch({
    channel:engine,args:['--enable-unsafe-swiftshader'],
  });
  report.version = browser.version();
  const context = await browser.newContext({viewport:{width:1440,height:1100},hasTouch:true,acceptDownloads:true});
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>report.errors.push(String(e)));
  await context.route('**/*',route=>{
    const r = route.request(),href = r.url();
    if (href.startsWith('blob:')) return route.continue();
    if (!href.startsWith(url) || /[?#]/.test(href) || r.method()!=='GET') {
      report.errors.push(href);
      return route.abort();
    }
    return route.continue();
  });
  await page.goto(url+'es/');
  await ready();
  report.readyMs = await page.evaluate(()=>performance.now());
  const canvas = await page.locator('#viewport canvas').elementHandle();
  const initial = await download('save');
  const select = base=>page.click('[name=base][value='+base+']');
  const field = (id,val)=>page.fill('#'+id,val);
  const choice = (id,val)=>page.selectOption('#'+id,String(val));
  const value = id=>page.inputValue('#'+id);
  const railFile = name=>download('stl-rail','picatinny_rail_mm.stl',name+'.stl');
  assert(await page.isHidden('#original'));
  await click('duplicate');
  await ready();
  const started = performance.now();
  await select('lugs');
  await ready();
  report.lugMs = performance.now()-started;
  await count(1);
  assert.equal(await value('width'),'47,6718');
  assert.equal(await value('lug-negative-x0'),'-15,0114');
  assert.equal(await page.locator('#map .lug').count(),4);
  const bare = await railFile('bare');
  const saved = await download('save','picatinny_rail_mm.json','bare.json');
  assert.equal(JSON.parse(saved).schema,23);
  assert.equal(JSON.parse(saved).rail.base,'lugs');
  assert.deepEqual(JSON.parse(saved).rail.lugs,defaultLugs());
  await click('original');
  await ready();
  same(initial,await download('save'));
  await load(saved);
  await ready();
  same(bare,await download('download'));
  report.tests.push('v23 explicit copy, original, uncut solid and identical reload');

  await addFixing(page,'amps');
  await ready();
  assert.equal(await page.locator('#map circle.amps:not(.reserve)').count(),4);
  await shot('amps');
  await railFile('amps');
  await click('clampTab');
  await click('addClamp');
  await locked('mountBlocked',1);
  await click('auxTab');
  await click('stop_right');
  await click('stop_left');
  await locked('stopAccess',3);
  await click('railTab');
  await choice('amps-metric','M3');
  await ready();
  await count(5);
  await shot('assembly');
  const json = await download('save','picatinny_assembly_mm.json');
  assert.equal(serializeDesign(parseDesign(json.toString())),json.toString());
  for (const id of ['rail','clamp_a','clamp_b','stop_left','stop_right'])
    await download('stl-'+id,'picatinny_'+id+'_mm.stl');
  const zip = await download('download','picatinny_assembly_mm.zip');
  await click('sectionView');
  await click('isolate-rail');
  same(zip,await download('download'));
  await click('exploded');
  same(json,await download('save'));
  await click('mounted');
  await load(json);
  await ready();
  same(zip,await download('download'));
  report.tests.push('AMPS M4, interference, M3, five pieces, inspection and ZIP');

  await click('library');
  await click('collectionTab');
  await click('addEntry');
  await field('entryTitle','Private lugs 4753');
  await click('applyEntry');
  await choice('libraryScope','aux');
  assert.equal(await page.locator('#entryList article').count(),1);
  assert.match(await text('entryList'),/Orejetas.*v23/);
  const library = parseLibrary((await download('saveLibrary')).toString());
  assert.deepEqual(library[0].project,JSON.parse(json));
  await page.click('#entryList button[data-action=openEntry]');
  await ready();
  same(zip,await download('download'));
  report.tests.push('v23 in library, lugs plus stops');

  await load(saved);
  await ready();
  await click('lug-negative-enabled');
  await ready();
  await railFile('positive');
  await choice('lug-positive-count',1);
  await addFixing(page,'holes');
  await ready();
  await click('holes-edit');
  assert.equal(await value('holes-p1-x'),'-4,5');
  assert.equal(await value('holes-p2-x'),'4,5');
  await answer(()=>click('holes-remove'),true);
  await choice('lug-positive-count',2);
  await ready();
  await click('lug-positive-enabled');
  await locked('lugEmpty',1);
  await click('lug-negative-enabled');
  await ready();
  await railFile('negative');
  await click('lug-positive-enabled');
  await choice('lug-negative-count',3);
  await field('lug-negative-span','12');
  await field('lug-negative-reach','10,25');
  await field('lug-negative-x0','-21');
  await field('lug-positive-x0','-17');
  await ready();
  assert.equal(await value('width'),'41,9218');
  assert.equal(await page.locator('#map .lug').count(),5);
  const asym = await railFile('asymmetric');
  const both = await download('save','picatinny_rail_mm.json','asymmetric.json');
  await choice('lug-positive-count',4);
  await locked('lugCount',1);
  const failed = await download('save');
  await click('lug-positive-reset');
  assert.equal(await text('lug-positive-notice'),labels.es.lugSpace);
  same(failed,await download('save'));
  await choice('lug-positive-count',2);
  await ready();
  await answer(()=>click('lug-positive-reset'),false,'+Y');
  same(both,await download('save'));
  await answer(()=>click('lug-positive-reset'),true,'+Y');
  await ready();
  assert.equal(await value('lug-negative-x0'),'-21');
  assert.equal(await value('lug-positive-x0'),'-15,0114');
  await answer(()=>load(both),true,labels.es.discard);
  await ready();
  await select('minimal');
  await ready();
  const off = await download('save');
  assert.equal(JSON.parse(off).rail.base,'minimal');
  assert.deepEqual(JSON.parse(off).rail.lugs,JSON.parse(both).rail.lugs);
  await load(off);
  await ready();
  await select('lugs');
  await ready();
  same(asym,await download('download'));
  await field('count','4');
  await page.waitForSelector('#status[data-state=error]');
  assert.equal(await value('lug-negative-x0'),'-21');
  await field('count','6');
  await ready();
  same(both,await download('save'));
  report.tests.push('single sides, asymmetry, failed and cancelled row regeneration, preserved centres');

  await load(saved);
  await ready();
  await addFixing(page,'holes');
  await ready();
  await click('holes-edit');
  await field('holes-p1-x','0');
  await locked('lugFootprint',1);
  assert.equal(await page.locator('#map .bad').count(),2);
  const draft = await download('save');
  await load(draft);
  await locked('lugFootprint',1);
  await page.click('#errors button');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'holes-p1-x');
  await page.locator('#layout').screenshot({path:resolve(out,'gap.png')});
  await field('holes-p1-x','-15,0114');
  await ready();
  await field('lug-positive-x0','-8');
  await locked('lugFootprint',1);
  assert.equal(await value('holes-p1-x'),'-15,0114');
  await answer(()=>click('holes-regenerate'),true);
  await ready();
  assert.equal(await value('lug-positive-x0'),'-8');
  await field('lug-positive-span','');
  assert(await page.isDisabled('#save'));
  await select('expanded');
  assert(await page.isChecked('[name=base][value=lugs]'));
  await field('lug-positive-span','18');
  await ready();
  await download('save');
  report.tests.push('gap inside bounding box, focus, manual correction, regeneration and incomplete field');

  const rail = {...newDesign().rail,base:'lugs',lugs:defaultLugs(),thickness:'7'};
  const mixed = addBlock(addBlock(rail,'nuts'),'straps');
  const data = draft=>Buffer.from(serializeDesign({rail:draft}));
  await load(data(changeItem(mixed,'straps','p1',{x:'-15',y:'22'})));
  await locked('collision',1);
  await download('save');
  await load(data(mixed));
  await ready();
  same(data(mixed),await download('save'));
  // Losing +Y invalidates the automatic band layout. Restoring that side
  // keeps the complete replacement if still valid (P3.1).
  const relocated=JSON.parse(data(mixed));
  relocated.rail.blocks.find(b=>b.id==='straps').items.forEach((p,i)=>{
    p.x=['15.0114','-15.0114'][i];
    p.y=['-17.2202','-11.6145'][i];
  });
  await railFile('channels');
  await page.selectOption('#lang','en');
  for (const width of [390,320]) {
    await page.setViewportSize({width,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await page.locator('#lugSettings').screenshot({path:resolve(out,'mobile-'+width+'.png')});
    await page.tap('#lug-positive-enabled');
    await page.locator('#lug-positive-enabled').press('Space');
    await ready();
    assert.deepEqual(JSON.parse(await download('save')),relocated);
    assert.equal(await page.getAttribute('#lug-positive-span','aria-label'),'Side +Y · Length X');
  }
  assert(await page.isChecked('#lug-positive-enabled'));
  assert(await canvas.evaluate(n=>n===document.querySelector('#viewport canvas')));
  assert.equal(page.url(),url);
  assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[['picatinny.language'],[]]);
  if (engine==='chrome') assert.deepEqual(await page.evaluate(()=>indexedDB.databases()),[]);
  report.tests.push('side nut service, strap, EN, touch, keyboard, 320/390 px, local-only');
  assert.deepEqual(report.errors,[]);
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(engine,report.version,report.tests.length,'groups',report.files.length,'files',report.readyMs,report.lugMs);
} catch(error) {
  console.error(engine,report.errors,report.tests);
  await page?.screenshot({path:resolve(out,'failure.png')});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
