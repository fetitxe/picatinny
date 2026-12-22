import assert from 'node:assert/strict';
import { paceDownload } from './download-pacing.mjs';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium,webkit } from 'playwright';
import { preview } from 'vite';
import { labels } from '../src/rail-strings.js';
import { parseDesign,serializeDesign,newDesign } from '../src/project.js';
import { tubeDefaults } from '../src/tube.js';
import { defaultClamp } from '../src/assembly.js';
import { addBlock, changeItem, changeGeneral } from '../src/fixings.js';
import { parseLibrary } from '../src/library.js';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = resolve('artifacts/p1-8',engine);
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4211/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4211,strictPort:true}});
let browser,page;
const report = {engine,errors:[],tests:[],files:[]};
const click = id=>page.click('#'+id);
const ready = ()=>page.waitForSelector('#download:enabled');
const text = id=>page.textContent('#'+id);
const same = (a,b)=>assert(a.equals(b),'download changed');
const count = async n=>assert.equal(await page.locator('.part-row').count(),n);
const shot = async name=>{
  await page.locator('#viewport').evaluate(n=>n.scrollIntoView({block:'start'}));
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
  await page.locator('#'+id).scrollIntoViewIfNeeded();
  await paceDownload(engine);
  const event = page.waitForEvent('download');
  const [,item] = await Promise.all([click(id),event]);
  const data = await readFile(await item.path());
  if (name) {
    assert.equal(item.suggestedFilename(),name);
    await writeFile(resolve(out,filename),data);
    report.files.push(filename);
  }
  return data;
}
async function locked(code,n) {
  await page.waitForSelector('#status[data-state=error]');
  if (n!=null) assert.equal(await page.locator('#errors button').count(),n);
  const expected = labels.es[code].split('{')[0];
  assert((await text('errors')).includes(expected),await text('errors'));
  assert(await page.isEnabled('#save'));
  assert(await page.isDisabled('#download'));
  assert.equal(await page.locator('.part-row button:enabled,#railZip:enabled,#clampZip:enabled,#auxZip:enabled').count(),0);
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
  await page.goto(url);
  await ready();
  report.readyMs = await page.evaluate(()=>performance.now());
  const canvas = await page.locator('#viewport canvas').elementHandle();
  const field = (id,val)=>page.fill('#'+id,val);
  const choice = (id,val)=>page.selectOption('#'+id,String(val));
  const value = id=>page.inputValue('#'+id);
  const tab = component=>page.click('[data-context='+component+']');
  const ids = ['clamp_left','clamp_center','clamp_right'];
  const files = async (parts,prefix='')=>{
    for (const id of parts) {
      const file = 'picatinny_'+id+'_mm.stl';
      await download('stl-'+id,file,prefix?prefix+id+'.stl':file);
    }
  };

  await tab('clamp');
  await click('addClamp');
  await field('split','');
  await click('tripartite');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'split');
  assert(await page.isChecked('#bipartite'));
  await field('split','1,25');
  await ready();
  const before = await download('save'), p0 = await download('download');
  await answer(()=>click('tripartite'),false,labels.es.tripartConfirm);
  assert(await page.isChecked('#bipartite'));
  same(before,await download('save'));
  const start = performance.now();
  await answer(()=>click('tripartite'),true,labels.es.tripartConfirm);
  await ready();
  report.tripartMs = performance.now()-start;
  await count(4);
  assert(await page.isHidden('#splitFields'));
  assert.equal(await page.locator('#splitDiagram polygon').count(),3);
  assert.equal(JSON.parse(await download('save')).schema,9);
  await page.click('[data-view=end]');
  await shot('profile');
  await files(['rail',...ids],'mounted_');
  const mounted = await download('download','picatinny_assembly_mm.zip','mounted.zip');
  await click('bipartite');
  await ready();
  assert.equal(await value('split'),'1,25');
  same(before,await download('save'));
  same(p0,await download('download'));
  await click('original');
  await ready();
  same(p0,await download('download'));
  report.tests.push('cancel, four pieces, return to v4 and exact original ZIP');

  await tab('clamp');
  await answer(()=>click('tripartite'),true);
  await ready();
  same(mounted,await download('download'));
  await tab('rail');
  await answer(()=>click('removeRail'),true);
  await ready();
  await count(3);
  await files(ids,'solo_');
  await download('download','picatinny_clamp_mm.zip','solo.zip');
  const solo = await download('save','picatinny_clamp_mm.json');
  await click('original');
  await ready();
  await load(solo);
  await ready();
  await count(3);
  await click('isolate-clamp_center');
  await page.click('[data-view=iso]');
  await shot('center');
  await click('showAll');
  await tab('rail');
  await click('addRail');
  await ready();
  same(mounted,await download('download'));
  await download('save');
  report.tests.push('standalone Clamp, separate STL, isolate, reload and remount');
  const tri = {...defaultClamp(),adjustment:null,tripart:{active:true,pending:[]}};
  const base = {...defaultClamp(),adjustment:null,split:'6',clampWidth:'48',clampLength:'46'};
  const one = changeGeneral(addBlock(base,'magnet'),'magnet',{count:1});
  const manual = changeItem(one,'magnet','p1',{x:'0',y:'0'});
  const both = changeItem(addBlock(manual,'holes'),'holes','p1',{x:'12'});
  const old = Buffer.from(serializeDesign({clamp:both}));
  await load(old);
  await ready();
  await tab('clamp');
  await answer(()=>click('tripartite'),true);
  await locked('pendingFace',1);
  await page.locator('#errors button').first().click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'obj-magnet-p1-assign');
  assert.match(await text('obj-magnet-p1-assign'),/central/);
  await field('obj-magnet-p1-y','6,45');
  await locked('faceSeam',2);
  assert(await page.isDisabled('#obj-magnet-p1-assign'));
  await page.locator('#errors button').first().click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'obj-magnet-p1-y');
  await field('obj-magnet-p1-y','0');
  await locked('pendingFace',1);
  await click('obj-holes-edit');
  await field('obj-holes-p1-x','0');
  await locked('closureReserve',2);
  const draft = await download('save','picatinny_clamp_mm.json','conflicts.json');
  await click('original');
  await ready();
  same(old,await download('save'));
  await load(draft);
  await locked('pendingFace',2);
  await tab('clamp');
  await field('clampLength','10');
  await click('obj-holes-regenerate');
  assert.match(await text('obj-holes-failure'),/./);
  await field('clampLength','46');
  same(draft,await download('save'));
  await answer(()=>click('obj-holes-regenerate'),false);
  same(draft,await download('save'));
  await answer(()=>click('obj-holes-regenerate'),true);
  await locked('pendingFace',1);
  await page.locator('#errors button').first().click();
  await click('obj-magnet-p1-assign');
  await ready();
  await files(ids,'mixed_');
  const mixed = await download('download','picatinny_clamp_mm.zip','mixed.zip');
  const edited = await download('save','picatinny_clamp_mm.json','mixed.json');
  const design = parseDesign(edited.toString());
  assert.deepEqual(design.clamp.blocks[0],manual.blocks[0]);
  assert.equal(design.clamp.blocks[1].mode,'auto');
  assert.equal(await page.locator('#obj-map .seam').count(),2);
  await click('bipartite');
  await locked('pendingFace',1);
  await click('tripartite');
  await ready();
  same(mixed,await download('download'));
  await click('bipartite');
  await page.locator('#errors button').first().click();
  await click('obj-magnet-p1-assign');
  await ready();
  assert.equal(JSON.parse(await download('save')).schema,7);
  report.tests.push('lost face, conflict reload, cancel, regenerate independently and explicit assignment both ways');

  const all = {rail:{...newDesign().rail,base:'expanded',width:'64',value:'12',
    tube:{...tubeDefaults(),band:true,x:'-22'}},clamp:tri,
    auxiliaries:[{kind:'stop',side:'left'},{kind:'stop',side:'right'}]};
  const data = serializeDesign(all);
  await load(Buffer.from(data));
  await ready();
  await tab('clamp');
  await count(7);
  const json = await download('save','picatinny_assembly_mm.json');
  assert.deepEqual(parseDesign(json.toString()),all);
  await files(['rail','tube_bridge',...ids,'stop_left','stop_right']);
  const full = await download('download','picatinny_assembly_mm.zip');
  await click('isolateClamp');
  const group = await download('clampZip','picatinny_clamp_mm.zip');
  await click('showAll');
  await click('exploded');
  await page.click('[data-view=iso]');
  await shot('assembly');
  same(group,await download('clampZip'));
  same(full,await download('download'));
  await click('sectionView');
  await page.click('[data-axis="0"]');
  await field('viewValue','-5,0038');
  await page.click('[data-view=end]');
  await click('select-clamp_center');
  assert.equal(await page.getAttribute('#select-clamp_center','aria-pressed'),'true');
  await shot('section');
  same(full,await download('download'));
  await click('mounted');
  await load(json);
  await ready();
  same(full,await download('download'));
  report.tests.push('seven parts, stops, bridge, Clamp ZIP, exploded, section, nominal reload');

  await click('library');
  await click('collectionTab');
  await click('addEntry');
  await field('entryTitle','Private tripart 38473');
  await click('applyEntry');
  for (const scope of ['assembly','aux']) {
    await choice('libraryScope',scope);
    const label = await text('entryList');
    for (const key of [labels.es.tripartite,labels.es.tubeBand,'v9']) assert(label.includes(key),label);
  }
  const library = parseLibrary((await download('saveLibrary')).toString());
  assert.deepEqual(library[0].project,JSON.parse(json));
  await page.click('#entryList button[data-action=openEntry]');
  await ready();
  same(full,await download('download'));
  await page.setInputFiles('#file',{name:'future.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({...JSON.parse(data),schema:12}))});
  await page.locator('#fileNotice').filter({hasText:labels.es.version}).waitFor();
  same(full,await download('download'));
  report.tests.push('v9 nested library, filtering and unknown version');

  await tab('clamp');
  await choice('lang','en');
  for (const width of [390,320]) {
    await page.setViewportSize({width,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await page.locator('#architecture').screenshot({path:resolve(out,'mobile-'+width+'.png')});
    await page.tap('#bipartite');
    await ready();
    await count(6);
    await answer(()=>page.locator('#bipartite').press('ArrowRight'),true);
    await ready();
    await count(7);
    assert(await page.getByRole('radio',{name:labels.en.tripartite}).isChecked());
  }
  for (const height of ['11','22','80','18']) await field('clampHeight',height);
  await ready();
  same(json,await download('save'));
  same(full,await download('download'));
  if (engine==='chrome') {
    const loss = await canvas.evaluateHandle(n=>n.getContext('webgl2').getExtension('WEBGL_lose_context'));
    await loss.evaluate(ext=>ext.loseContext());
    await page.waitForSelector('#status[data-state=error]');
    assert(await page.isDisabled('#railZip'));
    same(json,await download('save'));
    await loss.evaluate(ext=>ext.restoreContext());
    await ready();
    same(full,await download('download'));
    report.tests.push('v9 WebGL interruption and recovery');
  }
  assert(await canvas.evaluate(n=>n===document.querySelector('#viewport canvas')));
  assert.equal(page.url(),url);
  assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[['picatinny.language'],[]]);
  if (engine==='chrome') assert.deepEqual(await page.evaluate(()=>indexedDB.databases()),[]);
  report.tests.push('single viewer, keyboard, touch, EN, 320/390 px, no external traffic or design storage');
  assert.deepEqual(report.errors,[]);
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(engine,report.version,report.tests.length,'groups',report.files.length,'files',report.readyMs,report.tripartMs);
} catch(error) {
  console.error(engine,report.errors,report.tests,await page?.textContent('#errors'),await page?.textContent('#fileNotice'));
  await page?.screenshot({path:resolve(out,'failure.png')});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
