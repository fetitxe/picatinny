import assert from 'node:assert/strict';
import { paceDownload } from './download-pacing.mjs';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium,webkit } from 'playwright';
import { preview } from 'vite';
import { labels } from '../src/rail-strings.js';
import { parseDesign,serializeDesign,newDesign } from '../src/project.js';
import { tubeDefaults } from '../src/tube.js';
import { addBlock } from '../src/fixings.js';
import { parseLibrary } from '../src/library.js';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = resolve('artifacts/p1-7',engine);
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4210/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4210,strictPort:true}});
let browser,page;
const report = {engine,errors:[],tests:[],files:[]};
const click = id=>page.click('#'+id);
const ready = ()=>page.waitForSelector('#download:enabled');
const text = id=>page.textContent('#'+id);
const same = (a,b)=>assert(a.equals(b),'download changed');
const count = async n=>assert.equal(await page.locator('.part-row').count(),n);
const shot = async name=>{
  await page.locator('#tubeSection').scrollIntoViewIfNeeded();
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
  const initial = await download('save');
  const select = base=>page.click('[name=base][value='+base+']');
  const field = (id,val)=>page.fill('#'+id,val);
  const choice = (id,val)=>page.selectOption('#'+id,String(val));
  const value = id=>page.inputValue('#'+id);
  const railFile = name=>download('stl-rail','picatinny_rail_mm.stl',name+'.stl');


  assert(await page.isHidden('#original'));
  await click('duplicate');
  await ready();
  const start = performance.now();
  await click('tubeEnabled');
  await ready();
  report.tubeMs = performance.now()-start;
  await count(1);
  assert.equal(await value('tubeDiameter'),'25');
  assert.equal(await value('tubeChord'),'15,6718');
  assert.match(await text('tubeDetail'),/2,761/);
  assert.equal(await page.locator('#tubeSection circle').count(),1);
  await page.click('[data-view=end]');
  await shot('seat');
  const seat = await railFile('seat');
  const saved = await download('save','picatinny_rail_mm.json','seat.json');
  assert.equal(JSON.parse(saved).schema,23);
  await click('original');
  await ready();
  same(initial,await download('save'));
  await load(saved);
  await ready();
  same(seat,await download('download'));
  report.tests.push('v23 copy, original, seat alone, measured sagitta, identical reload');

  await field('tubeDiameter','');
  assert(await page.isDisabled('#save'));
  await field('tubeDiameter','14,9999');
  await locked('range',1);
  await field('tubeDiameter','15');
  await ready();
  assert.equal(await value('tubeChord'),'12');
  await click('tubeAuto');
  await field('tubeChord','15,6718');
  await locked('tubeTangent',1);
  await page.click('#errors button');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'tubeChord');
  assert.equal(await value('tubeChord'),'15,6718');
  await field('tubeChord','12');
  await field('thickness','5');
  await ready();
  await railFile('rod');
  await field('tubeDiameter','80');
  await ready();
  await field('tubeDiameter','40');
  await field('tubeChord','8');
  await ready();
  await railFile('wide');
  await download('save');
  report.tests.push('out of range, Ø15 with reduced chord, Ø40 and five mm floor');

  await load(saved);
  await ready();
  await click('tubeBand');
  await ready();
  await count(2);
  await select('expanded');
  await field('width','55,9999');
  await ready();
  await count(2);
  await field('width','56');
  await ready();
  await count(2);
  await field('tubeX','20,0229');
  await locked('tubeLength',1);
  await field('tubeX','20,0228');
  await ready();
  await click('tubeCenter');
  await ready();
  assert.equal(await value('tubeX'),'0');
  await page.click('[data-view=iso]');
  await shot('bridge');
  const rail = await railFile('paired');
  const bridge = await download('stl-tube_bridge','picatinny_tube_bridge_mm.stl','bridge.stl');
  const zip = await download('download','picatinny_rail_mm.zip','pair.zip');
  const pair = await download('save','picatinny_rail_mm.json','pair.json');
  await click('exploded');
  await shot('exploded');
  same(zip,await download('download'));
  await click('isolate-tube_bridge');
  same(bridge,await download('stl-tube_bridge'));
  await click('showAll');
  await click('sectionView');
  await page.click('[data-axis="0"]');
  await field('viewValue','0');
  await page.click('[data-view=end]');
  await shot('section');
  same(rail,await download('stl-rail'));
  same(pair,await download('save'));
  await click('mounted');
  report.tests.push('wing and X limits, paired Rail, bridge, section, explosion, isolation and ZIP');

  await click('tubeEnabled');
  await locked('tubeNeedsSeat',1);
  await click('tubeEnabled');
  await ready();
  await select('lugs');
  await ready();
  await count(2);
  await select('expanded');
  await ready();
  same(zip,await download('download'));
  await answer(()=>click('tubeClear'),false);
  assert(JSON.parse(await download('save')).rail.tube);
  await answer(()=>click('tubeClear'),true);
  await ready();
  assert(!JSON.parse(await download('save')).rail.tube);
  report.tests.push('disabled seat, retained bridge and lugs, explicit removal retains v23');

  const make = (width='104',thickness='7')=>({...newDesign().rail,base:'expanded',width,thickness,value:'12',
    tube:{...tubeDefaults(),band:true,x:'-22'}});
  const mixed = addBlock(addBlock(make(),'magnet'),'holes');
  await load(Buffer.from(serializeDesign({rail:mixed})));
  await ready();
  const clean = await railFile('mixed');
  await click('magnet-edit');
  await field('magnet-p1-y','0');
  await locked('tubeCurve',1);
  await click('holes-edit');
  await field('holes-p1-x','-22');
  await field('holes-p1-y','22');
  await locked('tubeBolt',2);
  const conflict = await download('save','picatinny_rail_mm.json','conflicts.json');
  await load(conflict);
  await locked('tubeBolt',2);
  await answer(()=>click('magnet-regenerate'),false);
  same(conflict,await download('save'));
  await answer(()=>click('magnet-regenerate'),true);
  await locked('tubeBolt',1);
  await page.locator('#errors button').first().click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'holes-p1-x');
  await answer(()=>click('holes-regenerate'),true);
  await ready();
  same(clean,await download('stl-rail'));
  await download('save');
  report.tests.push('curved footprint and access obstruction, cancellation, saved conflicts and repair');

  const all = {rail:make('64','3'),clamp:{clampLength:'24',clampWidth:'36',clampHeight:'18',split:'0',adjustment:null},
    auxiliaries:[{kind:'stop',side:'left'},{kind:'stop',side:'right'}]};
  const data = serializeDesign(all);
  await load(Buffer.from(data));
  await ready();
  await count(6);
  const json = await download('save','picatinny_assembly_mm.json');
  assert.deepEqual(parseDesign(json.toString()),all);
  for (const id of ['rail','tube_bridge','clamp_a','clamp_b','stop_left','stop_right'])
    await download('stl-'+id,'picatinny_'+id+'_mm.stl');
  const full = await download('download','picatinny_assembly_mm.zip');
  await click('isolateRail');
  const group = await download('railZip','picatinny_rail_mm.zip','group.zip');
  await click('showAll');
  await click('exploded');
  await page.click('[data-view=iso]');
  await shot('assembly');
  same(group,await download('railZip'));
  same(full,await download('download'));
  await click('mounted');
  await load(json);
  await ready();
  same(full,await download('download'));
  report.tests.push('six parts with two stops and Clamp, individual and grouped downloads, identical reload');

  await click('library');
  await click('collectionTab');
  await click('addEntry');
  await field('entryTitle','Private tube 58473');
  await click('applyEntry');
  await choice('libraryScope','aux');
  assert.match(await text('entryList'),/Puente inferior.*v23/);
  const library = parseLibrary((await download('saveLibrary')).toString());
  assert.deepEqual(library[0].project,JSON.parse(json));
  await page.click('#entryList button[data-action=openEntry]');
  await ready();
  same(full,await download('download'));
  await page.setInputFiles('#file',{name:'future.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({...JSON.parse(data),schema:24}))});
  await page.locator('#fileNotice').filter({hasText:labels.es.version}).waitFor();
  same(full,await download('download'));
  report.tests.push('v23 library, filtering and unknown version');

  await choice('lang','en');
  for (const width of [390,320]) {
    await page.setViewportSize({width,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await page.locator('.tube-option').screenshot({path:resolve(out,'mobile-'+width+'.png')});
    await page.tap('#tubeBand');
    await ready();
    await count(5);
    await page.locator('#tubeBand').press('Space');
    await ready();
    await count(6);
    assert(await page.getByRole('checkbox',{name:labels.en.tubeEnabled}).isChecked());
  }
  for (const diameter of ['15','32','40','25']) await field('tubeDiameter',diameter);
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
    report.tests.push('v23 WebGL interruption and recovery');
  }
  assert(await canvas.evaluate(n=>n===document.querySelector('#viewport canvas')));
  assert.equal(page.url(),url);
  assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[['picatinny.language'],[]]);
  if (engine==='chrome') assert.deepEqual(await page.evaluate(()=>indexedDB.databases()),[]);
  report.tests.push('single viewer, keyboard, touch, EN, 320/390 px, no external traffic or design storage');
  assert.deepEqual(report.errors,[]);
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(engine,report.version,report.tests.length,'groups',report.files.length,'files',report.readyMs,report.tubeMs);
} catch(error) {
  console.error(engine,report.errors,report.tests,await page?.textContent('#errors'));
  await page?.screenshot({path:resolve(out,'failure.png')});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
