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
const out = resolve('artifacts/p1-10',engine);
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4213/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4213,strictPort:true}});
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

  const pair = ['clamp_a','clamp_b'];
  await tab('clamp');
  await click('addClamp');
  await ready();
  const before = await download('save'), p0 = await download('download');
  await answer(()=>choice('control','knob'),false,labels.es.controlConfirm);
  assert.equal(await value('control'),'standard');
  same(before,await download('save'));
  const start = performance.now();
  await answer(()=>choice('control','knob'),true,labels.es.controlConfirm);
  await ready();
  report.controlMs = performance.now()-start;
  await count(3);
  assert.match(await text('controlHardware'),/40.*5,3/);
  const closed = await download('download');
  const knobFile = await download('save','picatinny_assembly_mm.json','knob.json');
  assert.equal(JSON.parse(knobFile).control,'knob');
  await page.locator('#controlTravel').press('End');
  assert.equal(await text('controlAngle'),'360°');
  await shot('knob');
  same(closed,await download('download','picatinny_assembly_mm.zip','mounted.zip'));
  same(knobFile,await download('save'));
  await files(['rail',...pair],'mounted_');
  await choice('control','cam');
  await ready();
  assert.match(await text('warnings'),/1,85 mm/);
  assert.equal(await text('controlAngle'),'0°');
  await field('controlTravel','45');
  await page.locator('#controlTravel').press('End');
  assert.equal(await text('controlAngle'),'90°');
  same(closed,await download('download'));
  await field('clampWidth','37,2001');
  await locked('boltLength',1);
  assert.equal(JSON.parse(await download('save')).control,'cam');
  await field('clampWidth','36');
  await ready();
  await choice('control','standard');
  await ready();
  assert(await page.isHidden('#controlPreview'));
  same(before,await download('save'));
  same(p0,await download('download'));
  await click('original');
  await ready();
  same(p0,await download('download'));
  report.tests.push('cancel, seat, turn, overhang, length conflict, standard and original ZIP');

  const base = {...defaultClamp(),adjustment:null};
  const stepped = {tripart:{active:true,pending:[]}};
  for (const control of ['knob','cam']) {
    for (const [i,clampWidth] of ['36','44','52','68'].entries()) {
      const clamp = {...base,control,clampWidth,...(i%2?stepped:{}),...(i>=2?{zones:defaultZones()}:{})};
      const source = Buffer.from(serializeDesign({clamp}));
      await load(source);
      await ready();
      const parts = i%2?ids:pair;
      await count(parts.length);
      assert((await text('controlHardware')).includes('× '+[40,45,50,60][i]));
      await files(parts,control+i+'_');
      await download('download','picatinny_clamp_mm.zip',control+i+'.zip');
      same(source,await download('save'));
    }
    report.tests.push(control+' on all four layouts and lengths');
  }

  const wing = {...newDesign().rail,base:'expanded',width:'150',value:'3'};
  const ties = changeGeneral(addBlock(wing,'ties'),'ties',{count:1});
  const rail = changeItem(ties,'ties','p1',{x:'11',y:'-55'});
  const conflict = Buffer.from(serializeDesign({rail,clamp:{...base,control:'cam'}}));
  await load(conflict);
  await locked('armBlocked',1);
  assert(await page.isHidden('#controlPreview'));
  await page.locator('#errors button').first().click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'control');
  const draft = await download('save','picatinny_assembly_mm.json','conflicts.json');
  same(conflict,draft);
  await load(draft);
  await locked('armBlocked',1);
  await tab('clamp');
  await choice('control','knob');
  await ready();
  assert(await page.isDisabled('#control option[value=cam]'));
  assert((await text('controlLimits')).includes(labels.es.armBlocked));
  assert.deepEqual(parseDesign((await download('save')).toString()).rail,rail);
  await tab('rail');
  await click('ties-edit');
  await field('ties-p1-x','-11');
  await ready();
  await tab('clamp');
  await choice('control','cam');
  await ready();
  assert.equal(parseDesign((await download('save')).toString()).rail.blocks[0].items[0].x,'-11');
  report.tests.push('intermediate sweep conflict, draft, disabled choice and manual repair');

  const holes = changeGeneral(addBlock({...base,control:'cam'},'holes'),'holes',{count:1});
  const bad = changeItem(holes,'holes','p1',{x:'0'});
  const crossed = Buffer.from(serializeDesign({rail,clamp:bad}));
  await load(crossed);
  await locked('armBlocked',2);
  await tab('clamp');
  await click('obj-holes-regenerate');
  assert((await text('obj-holes-failure')).includes(labels.es.mountBlocked));
  same(crossed,await download('save'));
  await tab('rail');
  await answer(()=>click('ties-regenerate'),false);
  same(crossed,await download('save'));
  await answer(()=>click('ties-regenerate'),true);
  await locked('closureReserve',1);
  const partial = parseDesign((await download('save')).toString());
  assert.deepEqual(partial.clamp,bad);
  await tab('clamp');
  await answer(()=>click('obj-holes-regenerate'),true);
  await ready();
  assert.deepEqual(parseDesign((await download('save')).toString()),{rail:partial.rail,clamp:holes});
  report.tests.push('dual conflict, failed and cancelled regeneration, isolated corrections');

  const tri = {...base,...stepped,control:'cam',clampLength:'60',zones:{...defaultZones(),count:3,span:'14'}};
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
  await page.click('[data-view=top]');
  await page.fill('#controlTravel','45');
  await shot('sweep');
  await click('toggle-clamp_left');
  assert(await page.isHidden('#controlPreview'));
  same(full,await download('download'));
  await click('toggle-clamp_left');
  assert(await page.isVisible('#controlPreview'));
  assert.equal(await text('controlAngle'),'45°');
  await click('isolateClamp');
  const group = await download('clampZip','picatinny_clamp_mm.zip');
  await click('showAll');
  await click('exploded');
  assert(await page.isHidden('#controlPreview'));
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
  assert(await page.isVisible('#controlPreview'));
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
    for (const key of [labels.es.quickCam,labels.es.segmented,labels.es.tripartite,labels.es.tubeBand,'v11']) assert(label.includes(key),label);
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
  report.tests.push('v11 nested library, filtering and unknown version');

  await tab('clamp');
  await choice('lang','en');
  assert((await text('controlNote')).includes(labels.en.mounted));
  for (const width of [390,320]) {
    await page.setViewportSize({width,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await page.locator('#closure').screenshot({path:resolve(out,'mobile-'+width+'.png')});
    await page.tap('#showControl');
    assert(await page.isDisabled('#controlTravel'));
    await page.tap('#showControl');
    await page.locator('#controlTravel').press('End');
    assert.equal(await text('controlAngle'),'90°');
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
    report.tests.push('v11 WebGL interruption and recovery');
  }
  assert(await canvas.evaluate(n=>n===document.querySelector('#viewport canvas')));
  assert.equal(page.url(),url);
  assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[['picatinny.language'],[]]);
  if (engine==='chrome') assert.deepEqual(await page.evaluate(()=>indexedDB.databases()),[]);
  report.tests.push('single viewer, keyboard, touch, EN, 320/390 px, no external traffic or design storage');
  assert.deepEqual(report.errors,[]);
  if (engine==='chrome') {
    await choice('lang','es');
    let interrupted = false;
    await page.route('**/*.wasm',route=>{ interrupted=true; return route.abort(); });
    await page.reload();
    await page.waitForSelector('#status[data-state=error]');
    await load(json);
    await page.waitForSelector('#status[data-state=error]');
    assert(interrupted && await page.isDisabled('#download'));
    same(json,await download('save'));
    await page.unroute('**/*.wasm');
    await click('retry');
    await ready();
    same(full,await download('download'));
    report.tests.push('reopen v11 with interrupted WASM and retry');
    assert.deepEqual(report.errors,[]);
  }
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(engine,report.version,report.tests.length,'groups',report.files.length,'files',report.readyMs,report.controlMs);
} catch(error) {
  console.error(engine,report.errors,report.tests,await page?.textContent('#errors'),await page?.textContent('#fileNotice'));
  await page?.screenshot({path:resolve(out,'failure.png')});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
