import { addFixing } from './choose-fixing.mjs';
import assert from 'node:assert/strict';
import { paceDownload } from './download-pacing.mjs';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium,webkit } from 'playwright';
import { preview } from 'vite';
import { labels } from '../src/rail-strings.js';
import { parseDesign,serializeDesign,newDesign } from '../src/project.js';
import { tubeDefaults } from '../src/tube.js';
import { defaultZones } from '../src/zones.js';
import { defaultClamp } from '../src/assembly.js';
import { addBlock, changeGeneral, changeItem } from '../src/fixings.js';
import { parseLibrary } from '../src/library.js';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = resolve('artifacts/p1-9',engine);
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4212/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4212,strictPort:true}});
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
  await page.goto(url+'es/');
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

  const pair = ['clamp_a','clamp_b'];
  await tab('clamp');
  await click('addClamp');
  await ready();
  const before = await download('save'), p0 = await download('download');
  assert(await page.isHidden('#original'));
  await click('duplicate');
  await ready();
  const start = performance.now();
  await click('segmented');
  await ready();
  report.zoneMs = performance.now()-start;
  await count(3);
  assert.equal(await value('zoneX0'),'-6');
  assert.equal(await value('zoneX1'),'6');
  assert.match(await text('mountInfo'),/0,9962.*3 de 6.*5,0038/);
  assert.equal(await page.locator('#zoneDrawing rect').count(),2);
  await files(['rail',...pair],'mounted_');
  await download('download','picatinny_assembly_mm.zip','mounted.zip');
  await page.locator('#zoneLayout').scrollIntoViewIfNeeded();
  await page.screenshot({path:resolve(out,'editor.png'),animations:'disabled'});
  await click('continuous');
  await ready();
  same(p0,await download('download'));
  assert.equal(JSON.parse(await download('save')).clamp.zones.enabled,false);
  await answer(()=>click('zoneClear'),false);
  await answer(()=>click('zoneClear'),true);
  await ready();
  same(before,await download('save'));
  await click('original');
  await ready();
  same(p0,await download('download'));
  report.tests.push('explicit copy, offset mount, toggle, clear and original ZIP');

  const base = {...defaultClamp(),adjustment:null,zones:defaultZones()};
  const open = async clamp=>{
    await load(Buffer.from(serializeDesign({clamp})));
    await ready();
    await tab('clamp');
  };
  await open(base);
  await count(2);
  assert.match(await text('mountInfo'),/M4.*-6 mm/);
  await files(pair,'solo_');
  await download('download','picatinny_clamp_mm.zip','solo.zip');
  await download('save','picatinny_clamp_mm.json');
  await field('zoneSpan','');
  await click('continuous');
  assert(await page.isChecked('#segmented'));
  assert(await page.isDisabled('#save'));
  await field('zoneSpan','10');
  await ready();
  await addFixing(page,'holes','obj-');
  await ready();
  await click('obj-holes-edit');
  await field('obj-holes-p1-x','5,9');
  await ready();
  await field('zoneX1','4');
  await locked('zoneOverlap');
  await page.locator('#errors button').first().click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'zoneX1');
  await field('zoneX1','5');
  await locked('closureReserve');
  await field('obj-holes-p1-x','2');
  await locked('zoneFootprint');
  const draft = await download('save','picatinny_clamp_mm.json','conflicts.json');
  await load(draft);
  await locked('zoneFootprint');
  await tab('clamp');
  await choice('zoneCount',3);
  await locked('zoneMismatch');
  await click('zoneReset');
  assert.equal(await text('zoneNotice'),labels.es.zoneImpossible);
  await choice('zoneCount',2);
  same(draft,await download('save'));
  await answer(()=>click('zoneReset'),false);
  same(draft,await download('save'));
  await answer(()=>click('zoneReset'),true);
  await locked('zoneFootprint',1);
  const reset = JSON.parse(await download('save'));
  assert.deepEqual(reset.clamp.blocks,JSON.parse(draft).clamp.blocks);
  assert.equal(reset.clamp.zones.centers,null);
  await page.locator('#errors button').first().click();
  await field('obj-holes-p1-x','6');
  await ready();
  await field('zoneX1','5,9');
  await locked('closureReserve');
  await answer(()=>click('obj-holes-regenerate'),true);
  await ready();
  const edited = JSON.parse(await download('save'));
  assert.deepEqual(edited.clamp.zones.centers,['-6','5.9']);
  await click('continuous');
  await locked('closureReserve',2);
  const inactive = await download('save');
  await load(inactive);
  await locked('closureReserve',2);
  await tab('clamp');
  await click('segmented');
  await ready();
  assert.deepEqual(JSON.parse(await download('save')),edited);
  report.tests.push('incomplete input, focus, overlap, retained conflicts, independent reset and inactive reload');

  await open(addBlock({...base,clampWidth:'48',clampLength:'48',zones:{...base.zones,span:'12'}},'holes'));
  await files(pair,'mixed_');
  await download('download','picatinny_clamp_mm.zip','mixed.zip');
  await field('clampLength','80');
  await choice('zoneCount',6);
  await field('zoneSpan','10');
  await field('split','1,25');
  await answer(()=>click('obj-holes-regenerate'),true);
  await ready();
  assert.equal(await page.locator('#zoneDrawing rect').count(),6);
  await count(2);
  await files(pair,'six_');
  await download('download','picatinny_clamp_mm.zip','six.zip');
  const six = await download('save','picatinny_clamp_mm.json','six.json');
  assert.equal(JSON.parse(six).clamp.zones.count,6);
  report.tests.push('holes in a pad, six zones and asymmetry');

  const high = {...base,clampLength:'80',clampWidth:'80',clampHeight:'22.9'};
  const receiver = changeGeneral(addBlock(high,'pinlock'),'pinlock',{count:1});
  await open(changeItem(receiver,'pinlock','p1',{x:'0'}));
  assert.match(await text('obj-pinlock-sizes'),/huecos 1 mm/);
  await field('clampHeight','22,8999');
  await locked('zoneFloor',1);
  assert.match(await text('obj-pinlock-sizes'),/huecos 0,9999 mm/);
  await field('clampHeight','22,9');
  await ready();
  await download('save');
  report.tests.push('pocket floor above gap, cut-off to one tick');

  const tri = {...base,clampLength:'60',tripart:{active:true,pending:[]},zones:{...base.zones,count:3,span:'14'}};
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
    for (const key of [labels.es.segmented,labels.es.tripartite,labels.es.tubeBand,'v22']) assert(label.includes(key),label);
  }
  const library = parseLibrary((await download('saveLibrary')).toString());
  assert.deepEqual(library[0].project,JSON.parse(json));
  await page.click('#entryList button[data-action=openEntry]');
  await ready();
  same(full,await download('download'));
  await page.setInputFiles('#file',{name:'future.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({...JSON.parse(data),schema:23}))});
  await page.locator('#fileNotice').filter({hasText:labels.es.version}).waitFor();
  same(full,await download('download'));
  report.tests.push('v22 flat library, filtering and unknown version');

  await tab('clamp');
  await choice('lang','en');
  for (const width of [390,320]) {
    await page.setViewportSize({width,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await page.locator('#zoneLayout').screenshot({path:resolve(out,'mobile-'+width+'.png')});
    await page.tap('#bipartite');
    await ready();
    await count(6);
    await page.locator('#bipartite').press('ArrowRight');
    await ready();
    await page.tap('#continuous');
    await ready();
    await page.locator('#continuous').press('ArrowRight');
    assert(await page.getByRole('radio',{name:labels.en.segmented}).isChecked());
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
    report.tests.push('v22 WebGL interruption and recovery');
  }
  assert(await canvas.evaluate(n=>n===document.querySelector('#viewport canvas')));
  assert.equal(page.url(),url);
  assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[['picatinny.language'],[]]);
  if (engine==='chrome') assert.deepEqual(await page.evaluate(()=>indexedDB.databases()),[]);
  report.tests.push('single viewer, keyboard, touch, EN, 320/390 px, no external traffic or design storage');
  assert.deepEqual(report.errors,[]);
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(engine,report.version,report.tests.length,'groups',report.files.length,'files',report.readyMs,report.zoneMs);
} catch(error) {
  console.error(engine,report.errors,report.tests,await page?.textContent('#errors'),await page?.textContent('#fileNotice'));
  await page?.screenshot({path:resolve(out,'failure.png')});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
