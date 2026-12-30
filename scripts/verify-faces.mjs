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
import { addBlock } from '../src/fixings.js';
import { parseLibrary } from '../src/library.js';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = resolve('artifacts/p1-6',engine);
await mkdir(out,{recursive:true});
const port = ({chrome:4209,msedge:4239,webkit:4249})[engine] ?? 4209;
const url = 'http://127.0.0.1:'+port+'/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
let browser,page;
const report = {engine,errors:[],tests:[],files:[]};
const click = id=>page.click('#'+id);
const ready = ()=>page.waitForSelector('#download:enabled');
const text = id=>page.textContent('#'+id);
const same = (a,b)=>assert(a.equals(b),'download changed');
const count = async n=>assert.equal(await page.locator('.part-row').count(),n);
const shot = async name=>{
  await page.locator('#layout').scrollIntoViewIfNeeded();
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
  assert.equal(await page.locator('#errors button').count(),n,JSON.stringify(await page.locator('#errors button').allTextContents()));
  const expected = labels.es[code].split('{')[0];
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
  const identity = async()=>assert.equal(await page.evaluate(()=>document.activeElement.id),'thickness');
  assert(await page.isHidden('#original'));
  await click('duplicate');
  await ready();
  const started = performance.now();
  await addFixing(page,'tape');
  await ready();
  report.faceMs = performance.now()-started;
  assert.equal(await value('tape-span'),'30');
  assert.equal(await page.locator('#map .tape').count(),1);
  await railFile('tape');
  await field('thickness','4,2');
  await addFixing(page,'magnet');
  await field('thickness','3');
  assert((await page.textContent('#magnet-sizes')).includes(labels.es.faceMinimum));
  await locked('faceBase',1);
  await page.click('#errors button');
  await identity();
  assert.equal(await value('thickness'),'3');
  await field('thickness','4,1999');
  await locked('faceBase',1);
  await field('thickness','4,2');
  await ready();
  await count(1);
  const combo = await railFile('combo');
  const saved = await download('save','picatinny_rail_mm.json','combo.json');
  assert.equal(JSON.parse(saved).schema,23);
  await click('original');
  await ready();
  same(initial,await download('save'));
  await load(saved);
  await ready();
  same(combo,await download('download'));
  await answer(()=>click('magnet-remove'),true);
  await answer(()=>click('tape-remove'),true);
  await ready();
  assert.equal(JSON.parse(await download('save')).schema,23);
  report.tests.push('v23 copy, tape, insufficient floor, magnet, original and identical reload');

  const rail = {...newDesign().rail,base:'lugs',lugs:defaultLugs(),thickness:'7'};
  const mixed = addBlock(addBlock(addBlock(rail,'holes'),'tape'),'magnet');
  const data = draft=>Buffer.from(serializeDesign({rail:draft}));
  await load(data(mixed));
  await ready();
  const lugged = await railFile('lugs');
  await click('viewBottom');
  await shot('lugs');
  await click('magnet-edit');
  await field('magnet-p1-x','0');
  await locked('faceGap',1);
  await click('tape-edit');
  await field('tape-p1-x','40');
  await locked('faceGap',2);
  const bad = await download('save','picatinny_rail_mm.json','conflicts.json');
  await load(bad);
  await locked('faceGap',2);
  await page.locator('#errors button').filter({hasText:labels.es.magnet}).click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'magnet-p1-x');
  await answer(()=>click('tape-regenerate'),false);
  same(bad,await download('save'));
  await field('tape-span','100');
  await click('tape-regenerate');
  assert((await text('tape-failure')).includes(labels.es.noSpace));
  await field('tape-span','30');
  await answer(()=>click('tape-regenerate'),true);
  await locked('faceGap',1);
  assert.equal(await value('magnet-p1-x'),'0');
  await answer(()=>click('magnet-regenerate'),true);
  await ready();
  same(lugged,await download('download'));
  same(data(mixed),await download('save'));
  await field('tape-span','');
  assert(await page.isDisabled('#save'));
  await field('tape-span','30');
  await ready();
  await download('save');
  report.tests.push('P0 through holes, two errors, reload, focus, cancelled, failed and successful regeneration');

  await load(initial);
  await ready();
  await select('expanded');
  await field('thickness','17');
  await click('duplicate');
  await ready();
  await addFixing(page,'pinlock');
  await ready();
  assert.equal(await page.locator('#map .pinlock:not(.reserve)').count(),9);
  assert((await text('warnings')).includes(labels.es.machineReceiver));
  await click('viewBottom');
  assert.equal(await page.getAttribute('#viewBottom','aria-pressed'),'true');
  await shot('pinlock');
  const receiver = await railFile('receiver');
  const pilot = await download('save','picatinny_rail_mm.json','receiver.json');
  await click('original');
  await ready();
  await download('save');
  await load(pilot);
  await ready();
  await click('pinlock-edit');
  await field('pinlock-p1-y','1,99');
  await ready();
  assert((await text('warnings')).includes(labels.es.customReceiver));
  await field('pinlock-p1-y','1,9901');
  await locked('edgeConflict',1);
  await answer(()=>click('pinlock-regenerate'),true);
  await ready();
  same(receiver,await download('download'));
  await download('save');
  report.tests.push('lower receiver, contact circle, modified pattern and restoration');

  await load(initial);
  await ready();
  await click('clampTab');
  await answer(()=>click('onlyClamp'),true);
  await ready();
  await click('duplicate');
  await ready();
  await field('clampHeight','27');
  await field('clampWidth','48');
  await field('clampLength','46');
  await addFixing(page,'pinlock','obj-');
  await field('clampWidth','36');
  await field('clampLength','24');
  await field('clampHeight','18');
  await locked('faceRoof',3);
  for(const key of ['closureReserve','edgeConflict'])assert((await text('errors')).includes(labels.es[key]));
  await page.locator('#errors button').first().click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'clampHeight');
  await field('clampHeight','27');
  await locked('edgeConflict',1);
  await field('clampWidth','48');
  await field('clampLength','46');
  await ready();
  await choice('obj-pinlock-count',2);
  await ready();
  await count(2);
  assert.equal(await page.locator('#obj-map .pinlock:not(.reserve)').count(),18);
  await click('viewUpper');
  assert.equal(await page.getAttribute('[data-view=top]','aria-pressed'),'true');
  await page.locator('#obj-layout').scrollIntoViewIfNeeded();
  await page.screenshot({path:resolve(out,'upper.png'),animations:'disabled'});
  for (const id of ['clamp_a','clamp_b'])
    await download('stl-'+id,'picatinny_'+id+'_mm.stl',id+'.stl');
  await download('download','picatinny_clamp_mm.zip','receiver_pair.zip');
  await download('save','picatinny_clamp_mm.json','receiver_pair.json');
  await click('original');
  await ready();
  report.tests.push('two upper receivers, floor and thin half warnings, individual halves and ZIP');

  await download('save');
  const make = d=>['tape','magnet','pinlock'].reduce((draft,k)=>addBlock(draft,k),d);
  const all = {rail:make({...newDesign().rail,thickness:'17',base:'expanded',width:'64',value:'12'}),
    clamp:make({clampLength:'78',clampWidth:'64',clampHeight:'27',split:'0',adjustment:null}),
    auxiliaries:[{kind:'stop',side:'left'},{kind:'stop',side:'right'}]};
  const allJson = serializeDesign(all);
  await load(Buffer.from(allJson));
  await ready();
  await count(5);
  const json = await download('save','picatinny_assembly_mm.json');
  assert.equal(json.toString(),allJson);
  assert.deepEqual(parseDesign(allJson),all);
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
  await click('viewBottom');
  same(zip,await download('download'));
  await shot('assembly');
  assert.match(await page.getAttribute('#map','aria-label'),/\+Y/);
  assert(await page.getByRole('button',{name:labels.es.viewBottom}).isVisible());
  for (const span of ['22','31','0','30']) await field('tape-span',span);
  await ready();
  same(zip,await download('download'));
  same(json,await download('save'));
  if (engine==='chrome') {
    const loss = await canvas.evaluateHandle(n=>n.getContext('webgl2').getExtension('WEBGL_lose_context'));
    await loss.evaluate(ext=>ext.loseContext());
    await page.waitForSelector('#status[data-state=error]');
    assert(await page.isDisabled('#viewBottom'));
    assert(await page.isDisabled('#download'));
    same(json,await download('save'));
    await loss.evaluate(ext=>ext.restoreContext());
    await ready();
    same(zip,await download('download'));
    report.tests.push('v23 WebGL recovery, JSON accessible while geometry export is locked');
  }
  report.tests.push('all families on both faces, two stops, section, explosion, five individual files and identical ZIP');

  await click('library');
  await click('collectionTab');
  await click('addEntry');
  await field('entryTitle','Private faces 47931');
  await click('applyEntry');
  await choice('libraryScope','aux');
  assert.match(await text('entryList'),/Alojamientos de cara.*v23/);
  const library = parseLibrary((await download('saveLibrary')).toString());
  assert.deepEqual(library[0].project,JSON.parse(json));
  await page.click('#entryList button[data-action=openEntry]');
  await ready();
  same(zip,await download('download'));
  await page.setInputFiles('#file',{name:'future.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({...JSON.parse(allJson),schema:24}))});
  await page.locator('#fileNotice').filter({hasText:labels.es.version}).waitFor();
  same(zip,await download('download'));
  report.tests.push('library, filtering, unknown version keeps valid project');

  await choice('lang','en');
  for (const width of [390,320]) {
    await page.setViewportSize({width,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await page.locator('#layout').screenshot({path:resolve(out,'mobile-'+width+'.png')});
    await page.tap('#tape-edit');
    await page.locator('#tape-edit').press('Space');
    assert(await page.isHidden('#tape-points'));
    assert((await text('pinlock-sizes')).includes('Pilot'));
    await ready();
  }
  same(json,await download('save'));
  assert(await canvas.evaluate(n=>n===document.querySelector('#viewport canvas')));
  assert.equal(page.url(),url);
  assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[['picatinny.language'],[]]);
  if (engine==='chrome') assert.deepEqual(await page.evaluate(()=>indexedDB.databases()),[]);
  report.tests.push('single viewer, keyboard, touch, EN, 320/390 px, no external traffic or design storage');
  assert.deepEqual(report.errors,[]);
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(engine,report.version,report.tests.length,'groups',report.files.length,'files',report.readyMs,report.faceMs);
} catch(error) {
  console.error(engine,report.errors,report.tests,await page?.textContent('#errors'));
  await page?.screenshot({path:resolve(out,'failure.png')});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
