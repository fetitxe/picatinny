import assert from 'node:assert/strict';
import { paceDownload } from './download-pacing.mjs';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium,webkit } from 'playwright';
import { preview } from 'vite';
import { labels } from '../src/rail-strings.js';
import { parseDesign,serializeDesign,newDesign } from '../src/project.js';
import { withStop } from '../src/auxiliary.js';
import { addBlock,changeItem } from '../src/fixings.js';
import { parseLibrary } from '../src/library.js';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = resolve('artifacts/p1-4',engine);
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4207/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4207,strictPort:true}});
let browser,page;
const report = {engine,errors:[],tests:[],files:[]};
const click = id=>page.click('#'+id);
const ready = ()=>page.waitForSelector('#download:enabled');
const text = id=>page.textContent('#'+id);
const same = (a,b)=>assert(a.equals(b),'download changed');
const count = async n=>assert.equal(await page.locator('.part-row').count(),n);
const shot = async name=>{
  await page.evaluate(()=>window.scrollTo(0,0));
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
async function download(id,name) {
  await paceDownload(engine);
  const event = page.waitForEvent('download');
  await click(id);
  const item = await event, data = await readFile(await item.path());
  if (name) {
    assert.equal(item.suggestedFilename(),name);
    await writeFile(resolve(out,name),data);
    report.files.push(name);
  }
  return data;
}
async function locked(code,n) {
  await page.waitForSelector('#status[data-state=error]');
  assert.equal(await page.locator('#errors button').count(),n);
  assert((await text('errors')).includes(labels.es[code]),await text('errors'));
  assert(await page.isEnabled('#save'));
  assert(await page.isDisabled('#download'));
  assert.equal(await page.locator('.part-row button:enabled,#clampZip:enabled,#auxZip:enabled').count(),0);
}
async function load(data) {
  await page.setInputFiles('#file',{name:'draft.json',mimeType:'application/json',buffer:data});
  await page.locator('#fileNotice.good').waitFor();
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
  const initial = await download('save'), rail = await download('download');
  await click('auxTab');
  await answer(()=>click('stop_left'),false,labels.es.auxConfirm);
  await count(1);
  same(initial,await download('save'));
  await answer(()=>click('stop_left'),true,labels.es.auxConfirm);
  await ready();
  await count(2);
  assert(await page.isHidden('#auxZip'));
  const left = await download('stl-stop_left');
  await answer(()=>click('original'),true);
  await ready();
  same(initial,await download('save'));
  await click('duplicate');
  await click('auxTab');
  await answer(()=>click('stop_right'),true,labels.es.auxCopyConfirm);
  await ready();
  const right = await download('stl-stop_right');
  await click('stop_left');
  await ready();
  await count(3);
  assert(await page.isHidden('#clampZip'));
  same(rail,await download('stl-rail'));
  const pair = await download('auxZip','picatinny_aux_mm.zip');
  await download('download','picatinny_assembly_mm.zip');
  report.tests.push('cancel, original, copy, both insertion orders and unchanged Rail');
  await click('clampTab');
  const started = performance.now();
  await click('addClamp');
  await ready();
  report.fiveMs = performance.now()-started;
  await count(5);
  assert.match(await text('mountInfo'),/3.*6.*-5,0038/);
  await click('auxTab');
  const json = await download('save','picatinny_assembly_mm.json');
  assert.equal(JSON.parse(json).schema,5);
  assert.equal(serializeDesign(parseDesign(json.toString())),json.toString());
  assert.equal(JSON.parse(json).support.schema,4);
  for (const id of ['rail','clamp_a','clamp_b','stop_left','stop_right']) {
    const file = await download('stl-'+id,'picatinny_'+id+'_mm.stl');
    if (id.startsWith('stop_')) same(file,id==='stop_left'?left:right);
    if (id==='rail') same(file,rail);
  }
  await download('clampZip','picatinny_clamp_mm.zip');
  const zip = await download('download');
  await writeFile(resolve(out,'five.zip'),zip);
  report.files.push('five.zip');
  await shot('assembly');
  await click('exploded');
  await shot('exploded');
  await click('isolateAux');
  assert.equal(await page.locator('.part-row button:nth-child(2)[aria-pressed=true]').count(),2);
  await click('isolate-stop_right');
  assert.equal(await page.getAttribute('#select-stop_right','aria-pressed'),'true');
  await click('sectionView');
  same(pair,await download('auxZip'));
  same(zip,await download('download'));
  same(json,await download('save'));
  await click('mounted');
  await answer(()=>click('fresh'),true);
  await ready();
  await load(json);
  await ready();
  same(zip,await download('download'));
  await count(5);
  report.tests.push('five bodies, three archives, isolated section and identical reload');
  await click('library');
  await click('collectionTab');
  await click('addEntry');
  await page.fill('#entryTitle','Dos topes');
  await click('applyEntry');
  await page.selectOption('#libraryScope','aux');
  assert.equal(await page.locator('#entryList article').count(),1);
  assert.match(await text('entryList'),/v5/);
  const library = parseLibrary((await download('saveLibrary')).toString());
  assert.deepEqual(library[0].project,JSON.parse(json));
  await page.click('#entryList button[data-action=openEntry]');
  await ready();
  same(zip,await download('download'));
  report.tests.push('collection, auxiliary filter and exact project copy');
  for (const side of ['left','right']) for (const end of ['free','stop']) {
    await page.selectOption('#'+side,end);
    await locked('stopEnd',1);
    await page.click('#errors button');
    assert(await page.isVisible('#auxPanel'));
    assert.equal(await page.getAttribute('#stop_'+side,'aria-pressed'),'true');
    await click('railTab');
    await page.selectOption('#'+side,'none');
    await ready();
  }
  await page.fill('#count','4');
  await locked('stopClamp',1);
  assert.match(await text('mountInfo'),/2.*4.*-5,0038/);
  await page.fill('#count','6');
  await ready();
  same(zip,await download('download'));
  await answer(()=>click('removeRail'),true,labels.es.stopLoseRail);
  await locked('stopNeedsRail',2);
  await count(4);
  const noRail = await download('save');
  await load(noRail);
  await locked('stopNeedsRail',2);
  await click('railTab');
  await click('addRail');
  await ready();
  same(zip,await download('download'));
  await click('clampTab');
  await answer(()=>click('removeClamp'),true);
  await ready();
  await click('railTab');
  await page.fill('#count','1');
  await locked('stopShared',2);
  const draft = await download('save');
  await load(draft);
  await locked('stopShared',2);
  same(draft,await download('save'));
  await click('auxTab');
  await shot('conflict');
  await click('stop_left');
  await ready();
  await count(2);
  assert.match(await text('stop_right_info'),/1.*0 mm/);
  await click('stop_right');
  await ready();
  assert.equal(JSON.parse(await download('save')).schema,4);
  report.tests.push('each end, fixed Clamp, missing Rail, single slot, reload and explicit removal');
  const base = {...newDesign().rail,base:'expanded',width:'64'};
  const manual = changeItem(addBlock(base,'ties'),'ties','p1',{x:'-25',y:'20'});
  const blocked = withStop({rail:manual},'left',true);
  const saved = Buffer.from(serializeDesign(blocked));
  await load(saved);
  await locked('stopAccess',1);
  await answer(()=>click('ties-regenerate'),false);
  same(saved,await download('save'));
  await answer(()=>click('ties-regenerate'),true);
  await ready();
  const fixed = withStop({rail:addBlock(base,'ties')},'left',true);
  assert.equal((await download('save')).toString(),serializeDesign(fixed));
  await click('auxTab');
  await page.locator('#stop_left').press('Enter');
  await ready();
  await count(1);
  assert(await page.isEnabled('#stop_left'));
  await click('railTab');
  await page.selectOption('#left','free');
  await ready();
  await click('auxTab');
  assert(await page.isDisabled('#stop_left'));
  assert(await page.isEnabled('#stop_right'));
  await download('save');
  report.tests.push('blocked side, cancelled and confirmed regeneration, keyboard and applicability');
  await load(json);
  await ready();
  await page.selectOption('#lang','en');
  await page.tap('#auxTab');
  assert.equal(await text('select-stop_left'),labels.en.stop_left);
  assert.match(await text('stop_right_info'),/Slot 6.*25.019/);
  for (const width of [390,320]) {
    await page.setViewportSize({width,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await shot('mobile-'+width);
    await page.tap('#stop_right');
    await ready();
    await count(4);
    await page.tap('#stop_right');
    await ready();
    await count(5);
  }
  same(zip,await download('download'));
  assert(await canvas.evaluate(n=>n===document.querySelector('#viewport canvas')));
  assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[['picatinny.language'],[]]);
  report.tests.push('EN, 390/320 px, touch, single viewer, language-only storage');
  assert.deepEqual(report.errors,[]);
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(engine,report.version,report.tests.length,'groups',report.files.length,'files',report.readyMs,report.fiveMs);
} catch(error) {
  console.error(engine,report.errors,report.tests);
  await page?.screenshot({path:resolve(out,'failure.png')});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
