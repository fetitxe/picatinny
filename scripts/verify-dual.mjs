import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium,webkit } from 'playwright';
import { dualCases } from './dual-cases.mjs';
import { serializeDesign } from '../src/project.js';
import { labels } from '../src/rail-strings.js';
import { paceDownload } from './download-pacing.mjs';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = 'artifacts/p2-5b/'+engine;
await mkdir(out,{recursive:true});
const port = {chrome:4226,msedge:4227,webkit:4228}[engine];
const url = 'http://127.0.0.1:'+port+'/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
let browser;
try {
  browser = engine==='webkit'?await webkit.launch():await chromium.launch({
    channel:engine,args:['--enable-unsafe-swiftshader'],
  });
  const errors = [],checks = [];
  const page = await browser.newPage({viewport:{width:1440,height:1000},hasTouch:true,acceptDownloads:true});
  page.setDefaultTimeout(30000);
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
  const samples = new Map(dualCases());
  const project = key=>JSON.parse(serializeDesign(samples.get(key)));
  await page.goto(url+'es/');
  await ready();
  page.on('dialog',d=>d.accept());
  await select('variant','axial');
  await select('new-grid','panel20');
  assert.deepEqual(await page.locator('#new-count option').allTextContents(),['2','3','4','5','6','7','8']);
  assert.match(await page.textContent('#axialPreview'),/-20 \/ 20/);
  await select('new-count','4');
  assert(await page.isDisabled('#addFixing'));
  await select('new-count','3');
  assert.match(await page.textContent('#axialPreview'),/-20 \/ 0 \/ 20/);
  await click('addFixing');
  await ready();
  const initial=await save();
  assert.equal(initial.rail.blocks[0].grid,20);
  await writeFile(out+'/panel.json',JSON.stringify(initial));
  for (const ext of ['stl','step']) {
    await select('cadFormat',ext);
    await ready();
    await writeFile(out+'/panel.'+ext,await download('download'));
  }
  await select('cadFormat','stl');
  await click('axial-edit');
  await page.fill('#axial-p2-x','1');
  await page.waitForSelector('#status[data-state=error]');
  assert(await page.isDisabled('#download'));
  assert((await page.textContent('#errors')).includes(labels.es.panelAlignment));
  const conflict=await save();
  assert.equal(conflict.rail.blocks[0].items[1].x,'1');
  await load(conflict);
  await page.waitForSelector('#status[data-state=error]');
  await click('axial-regenerate');
  await ready();
  assert.deepEqual(await save(),initial);
  checks.push('panel pitch, end positions, disabled count, manual conflict, regeneration, CAD');
  await load(JSON.parse(await readFile('docs/ejemplo-p2-5a.json','utf8')));
  await ready();
  await page.click('[data-context=clamp]');
  assert(!await page.isChecked('#secondBolt'));
  assert.equal((await save()).schema,22);
  await load(project('dual-alone0'));
  await ready();
  await page.click('[data-context=clamp]');
  assert(await page.isChecked('#secondBolt'));
  assert.equal(await page.locator('#zoneDrawing circle').count(),2);
  await click('secondBolt');
  await ready();
  assert.equal(await page.locator('#zoneDrawing circle').count(),1);
  await click('secondBolt');
  await ready();
  for(const [width,lang] of [[320,'es'],[390,'en'],[1440,'es']]) {
    await page.setViewportSize({width,height:900});
    await select('lang',lang);
    assert.match(await page.textContent('#secondHelp'),/6[,.]5 mm/);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('#closure').screenshot({path:out+'/second-'+lang+width+'.png'});
  }
  await click('continuous');
  await page.waitForSelector('#status[data-state=error]');
  assert((await page.textContent('#errors')).includes(labels.es.secondZones));
  assert.equal((await save()).clamp.secondBolt,true);
  await click('segmented');
  await ready();
  for(const mode of ['knob','cam']) {
    await select('control',mode);
    await page.waitForSelector('#status[data-state=error]');
    assert((await page.textContent('#errors')).includes(labels.es.secondControl));
    assert(await page.isDisabled('#download'));
    await select('control','standard');
    await ready();
  }
  await page.fill('#clampHeight','16');
  await page.waitForSelector('#status[data-state=error]');
  assert.match(await page.textContent('#errors'),/16,6/);
  assert.equal((await save()).clamp.secondBolt,true);
  await select('control','m3');
  await ready();
  assert.equal(await value('clampHeight'),'16');
  checks.push('v20 to v22, single and double, ES/EN, retained conflicts, M4 and M3');
  for (const key of ['dual-alone0','dual-panel1','dual-end2','dual-manual3']) {
    const name=key;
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
  checks.push('both architectures and both metrics, STL and STEP ZIP');
  assert.deepEqual(errors,[]);
  console.log(engine,browser.version(),checks);
  await writeFile(out+'/checks.json',JSON.stringify({engine,version:browser.version(),checks,errors},null,2));
} finally {
  await browser?.close();
  await server.close();
}
