import { legacySTL } from './legacy-stl.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium,webkit } from 'playwright';
import { preview } from 'vite';
import { labels } from '../src/rail-strings.js';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = resolve('artifacts/p1-2',engine);
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4204/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4204,strictPort:true}});
let browser,page;
const errors = [],requests = new Set();
let requestCount = 0;
const report = {engine,errors,files:{},tests:[]};
try {
  browser = engine==='webkit'?await webkit.launch():await chromium.launch({
    channel:engine,args:['--enable-unsafe-swiftshader'],
  });
  report.version = browser.version();
  page = await browser.newPage({viewport:{width:1440,height:1000},hasTouch:true,acceptDownloads:true});
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',route=>{
    const r = route.request(),href = r.url();
    if (href.startsWith('blob:')) return route.continue();
    if (!href.startsWith(url) || /[?#]/.test(href) || r.method()!=='GET') {
      errors.push(href);
      return route.abort();
    }
    requests.add(href);
    requestCount++;
    return route.continue();
  });
  const click = id=>page.click('#'+id);
  const ready = ()=>page.waitForSelector('#status[data-state=ready] + .views #center:enabled');
  const pressed = async (id,on=true)=>assert.equal(await page.getAttribute('#'+id,'aria-pressed'),String(on),id);
  const canvas = page.locator('#viewport canvas');
  const shot = name=>page.locator('.preview').screenshot({path:resolve(out,name+'.png')});
  const revision = async ()=>(await page.textContent('#timing')).match(/\d+/)[0];
  const range = page.locator('#viewRange'), field = page.locator('#viewValue');
  const position = async value=>{
    await field.fill(String(value));
    assert.equal(await field.getAttribute('aria-invalid'),'false');
    await field.press('Enter');
  };
  const top = ()=>page.click('[data-view=top]');
  const checkFiles = async phase=>{
    const files = {};
    for (const id of ['save','stl-rail','stl-clamp_a','stl-clamp_b','clampZip','download']) {
      const event = page.waitForEvent('download');
      await click(id);
      const file = await event, data = await readFile(await file.path());
      files[file.suggestedFilename()] = createHash('sha256').update(id==='download'?legacySTL(data):data).digest('hex');
    }
    assert.equal(Object.keys(files).length,6);
    assert.equal(files['picatinny_assembly_mm.zip'],'c1fa9829a0fe87c09979670db7e00dd4bc687f001bf61fcb84ac9b1be4635665');
    if (phase!=='before') assert.deepEqual(files,report.files.before);
    report.files[phase] = files;
  };
  const fit = async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // Orthographic top projection, measured in the nominal frame of the visible group.
  async function pick(x,y,isolated=false) {
    await canvas.scrollIntoViewIfNeeded();
    const rect = await canvas.boundingBox();
    const scale = Math.min(rect.width/(isolated?50:100.076),rect.height/(isolated?23.7:104))/1.24;
    await page.mouse.click(rect.x+rect.width/2+(x+(isolated?5.0038:0))*scale,
      rect.y+rect.height/2-(y+(isolated?12.15:0))*scale);
  }

  const started = performance.now();
  await page.goto(url+'es/');
  await ready();
  report.firstReadyMs = performance.now()-started;
  assert(await page.isDisabled('#exploded'));
  await click('sectionView');
  await pressed('sectionView');
  await range.press('Home');
  assert.equal(await page.textContent('#viewHint'),labels.es.emptyCut);
  await click('flipCut');
  assert.equal(await page.textContent('#viewHint'),labels.es.sectionHint);
  await range.press('End');
  assert.equal(await page.textContent('#viewHint'),labels.es.emptyCut);
  await range.press('Escape');
  await pressed('mounted');
  report.tests.push('single rail, both extremes and reversal');

  // WebKit on Windows can report NotFoundError on an existing Playwright
  // path. Exercise the same File input and reader with the unmodified bytes.
  // The separate P2-A transport probe also exercises native paths.
  const projectFile = resolve('public/example-project.json');
  await page.setInputFiles('#file',engine==='webkit' && process.platform==='win32' ?
    {name:'example-project.json',mimeType:'application/json',buffer:await readFile(projectFile)} :
    projectFile);
  await page.locator('#fileNotice.good').waitFor();
  await ready();
  const original = await canvas.elementHandle();
  const rev = await revision();
  const timing = await page.textContent('#timing');
  report.projectTiming = timing;
  const height = (await canvas.boundingBox()).height;
  async function isoImage(name) {
    // Keep sticky layout and subpixel raster alignment identical for both captures.
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.click('[data-view=iso]');
    await page.mouse.move(1,1);
    const box = await canvas.boundingBox();
    // Exclude the fractional border row shared with the camera toolbar.
    const clip = {x:Math.ceil(box.x),y:Math.ceil(box.y)+1,width:Math.floor(box.width)-1,height:Math.floor(box.height)-3};
    // The browser dithers the CSS radial gradient differently across scroll
    // positions (±2 levels). Compare exact pixels on a uniform backdrop.
    return page.screenshot({clip,style:'#viewport {background:none!important}',path:resolve(out,name+'.png')});
  }
  const before = await isoImage('before');
  const numberOfRequests = requestCount;
  await shot('mounted');
  await checkFiles('before');
  await page.locator('#exploded').press('Enter');
  await pressed('exploded');
  assert.equal((await canvas.boundingBox()).height,height);
  assert(!before.equals(await isoImage('separated')));
  await range.press('Home');
  assert.equal(await field.inputValue(),'0');
  await range.press('End');
  assert.equal(await field.inputValue(),'100');
  for (const invalid of ['-0.0001','100,0001','0.00001','', '1e2']) {
    await field.fill(invalid);
    assert.equal(await field.getAttribute('aria-invalid'),'true');
    await field.press('Enter');
    assert.equal(await field.inputValue(),'100');
  }
  await position(12);
  await range.press('ArrowRight');
  assert.equal(await field.inputValue(),'13');
  await position('18,5');
  await shot('exploded');
  await top();
  await pick(-8,-33);
  await pressed('select-clamp_a');
  await click('toggle-clamp_b');
  await click('isolateClamp');
  await pressed('toggle-rail',false);
  await pressed('toggle-clamp_b');
  await click('isolate-clamp_a');
  await click('clampTab');
  await page.selectOption('#lang','en');
  await click('auxTab');
  await pressed('exploded');
  assert.equal(await field.inputValue(),'18.5');
  assert.equal(await page.textContent('#viewMeasure'),labels.en.explodeDistance);
  await checkFiles('exploded');
  await click('showAll');
  await pressed('exploded');
  report.tests.push('explosion, projected picking, hiding, isolation, ES/EN and tabs');

  await click('sectionView');
  await pressed('exploded',false);
  await position(3.6);
  await click('isolate-clamp_a');
  await shot('channel');
  await pick(-19.5823,-17.4523,true);
  await pressed('select-clamp_a'); // Through hole in the channel must not receive a hit.
  await pick(-14,-21,true);
  await pressed('select-clamp_a',false);
  await position(10);
  await shot('bore');
  await pick(-19.5823,-17.4523,true);
  await pressed('select-clamp_a',false);
  await pick(9.5747,-17.4523,true);
  await pressed('select-clamp_a'); // The blind pocket still has a visible floor.
  await click('showAll');
  await pick(-19.5823,-17.4523);
  await pressed('select-rail'); // The Rail is visible through the hole.
  await position(-1);
  await pick(0,-5);
  await pressed('select-rail',false); // The clipped roof cannot intercept this click.
  await click('toggle-rail');
  await pick(0,-5);
  await pressed('select-clamp_a',false);
  await click('showAll');
  await position(-11);
  await shot('base');
  await click('edges');
  await click('edges');
  await page.click('[data-axis="0"]');
  await position(-19.5823);
  await page.click('[data-view=end]');
  await shot('transverse');
  await page.selectOption('#lang','es');
  await click('railTab');
  await pressed('sectionView');
  assert.equal(await field.inputValue(),'-19,5823');
  assert.equal(await page.getAttribute('#cutAxes','aria-label'),labels.es.sectionAxis);
  await checkFiles('section');
  await page.click('[data-axis="1"]');
  await position(-17.4523);
  await page.click('[data-view=front]');
  await shot('longitudinal');
  assert.match(await page.textContent('#flipCut'),/\+Y/);
  await click('flipCut');
  assert.match(await page.textContent('#flipCut'),/−Y/);
  await range.press('ArrowLeft');
  assert.equal(await field.inputValue(),'-17,5523');
  await field.fill('105');
  assert.equal(await field.getAttribute('aria-invalid'),'true');
  await field.press('Enter');
  assert.equal(await field.inputValue(),'-17,5523');
  for (const id of ['rail','clamp_a','clamp_b']) await click('toggle-'+id);
  assert.equal(await page.textContent('#viewHint'),labels.es.hiddenParts);
  await canvas.press('Escape');
  await pressed('mounted');
  await page.click('[data-view=iso]');
  for (const id of ['rail','clamp_a','clamp_b']) await pressed('toggle-'+id);
  assert(before.equals(await isoImage('after')),'mounted pixels');
  assert.equal(await page.textContent('#timing'),timing);
  assert.equal(await revision(),rev);
  assert(await original.evaluate(n=>n===document.querySelector('canvas')));
  await checkFiles('after');
  assert.equal(requestCount,numberOfRequests);
  report.tests.push('X/Y/Z, cap and open channel, drilling, clipping, revision and identical downloads');

  // Repeat the same path across part boundaries to detect retained cap geometry.
  await click('sectionView');
  await page.click('[data-axis="2"]');
  report.sweeps = await range.evaluate(slider=>{
    const counts = [], times = [];
    for (let pass=0;pass<4;pass++) {
      const start = performance.now(), row = [];
      for (let z=-16;z<=11;z++) {
        slider.value = String(z);
        slider.dispatchEvent(new Event('input',{bubbles:true}));
        row.push(Number(document.querySelector('#timing').textContent.split(' · ').at(-1).split(' ')[0]));
      }
      counts.push(row);
      times.push(performance.now()-start);
    }
    return {counts,times};
  });
  const [first,...rest] = report.sweeps.counts;
  assert(first.every(n=>n>0) && Math.max(...first)>Math.min(...first));
  for (const row of rest) assert.deepEqual(row,first);
  await click('mounted');
  assert.equal(await page.textContent('#timing'),timing);
  assert.equal(requestCount,numberOfRequests);
  report.tests.push('112 quick plane moves, stable renderer geometry counts and timing after reset');

  for (const width of [390,320]) {
    await page.setViewportSize({width,height:844});
    await page.tap('#exploded');
    await fit();
    await page.tap('#sectionView');
    await page.tap('[data-axis="2"]');
    await position(3.6);
    await page.tap('#isolate-clamp_a');
    await top();
    await fit();
    await shot('mobile-'+width);
    await page.tap('#mounted');
    await pressed('mounted');
    await fit();
  }
  assert.equal(await revision(),rev);
  report.tests.push('touch, 390 and 320 px');
  await page.setViewportSize({width:1440,height:1000});
  await click('exploded');
  await page.fill('#count','9');
  await ready();
  await pressed('mounted');
  const edited = await revision();
  assert.notEqual(edited,rev);
  await click('sectionView');
  await click('clampTab');
  await page.selectOption('#lang','en');
  await click('railTab');
  await page.selectOption('#lang','es');
  await pressed('sectionView');
  let confirmed = false;
  page.once('dialog',async dialog=>{
    confirmed = dialog.type()==='confirm' && dialog.message()===labels.es.discard;
    await dialog.dismiss();
  });
  await click('fresh');
  assert(confirmed);
  assert.equal(await page.inputValue('#count'),'9');
  assert.equal(await revision(),edited);
  report.tests.push('unsaved edit survives view, tab and language changes');
  await page.fill('#count','0');
  await page.waitForSelector('#status[data-state=error]');
  for (const id of ['sectionView','exploded','download','stl-rail']) assert(await page.isDisabled('#'+id));
  await page.fill('#count','10');
  await ready();
  await pressed('mounted');
  report.tests.push('new revision, error lock and recovery');

  page.once('dialog',dialog=>dialog.accept());
  await click('removeRail');
  await ready();
  assert.equal(await page.locator('#parts [id^="toggle-"]').count(),2);
  await click('exploded');
  await pressed('exploded');
  await click('sectionView');
  await position(3);
  await click('isolate-clamp_b');
  await top();
  await shot('tangent');
  await click('mounted');
  await pressed('toggle-clamp_a');
  await pressed('toggle-clamp_b');
  report.tests.push('standalone clamp and tangent section');

  if (engine==='chrome') {
    await click('sectionView');
    const old = await revision();
    const loss = await canvas.evaluateHandle(n=>n.getContext('webgl2').getExtension('WEBGL_lose_context'));
    await loss.evaluate(ext=>ext.loseContext());
    await page.waitForSelector('#status[data-state=error]');
    assert(await page.isDisabled('#download'));
    assert(await page.isDisabled('#sectionView'));
    await loss.evaluate(ext=>ext.restoreContext());
    await ready();
    await pressed('mounted');
    assert.equal(await revision(),old);
    await click('sectionView');
    await shot('restored');
    report.tests.push('WebGL loss, export lock and restoration');
  }
  await page.route('**/*.wasm',r=>r.abort());
  await page.reload();
  await page.waitForSelector('#status[data-state=error]');
  assert(await page.isDisabled('#sectionView'));
  assert(await page.isDisabled('#download'));
  await page.unroute('**/*.wasm');
  await click('retry');
  await ready();
  await click('sectionView');
  await pressed('sectionView');
  report.tests.push('WASM load interrupted and retried');
  assert.deepEqual(errors,[]);
  report.revision = rev;
  report.requests = [...requests];
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(engine,report.version,report.tests,errors);
} catch(error) {
  console.error(engine,errors);
  await page?.screenshot({path:resolve(out,'failure.png')});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
