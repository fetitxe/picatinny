import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium,webkit } from 'playwright';
import { centerCases } from './center-cases.mjs';
import { serializeDesign } from '../src/project.js';
import { labels } from '../src/rail-strings.js';
import { paceDownload } from './download-pacing.mjs';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = 'artifacts/p2-6/'+engine;
await mkdir(out,{recursive:true});
const port = {chrome:4234,msedge:4235,webkit:4236}[engine];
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
  const samples = new Map(centerCases());
  const project = key=>JSON.parse(serializeDesign(samples.get(key)));
  await page.goto(url+'es/');
  await ready();
  page.on('dialog',d=>d.accept());
  const invalid=async()=>{
    await page.waitForSelector('#status[data-state=error]');
    assert(await page.isDisabled('#download'));
    assert(await page.isEnabled('#save'));
  };
  await load(JSON.parse(await readFile('docs/ejemplo-p2-5b.json','utf8')));
  await ready();
  await page.click('[data-context=clamp]');
  assert(!await page.isChecked('#vJoint'));
  assert.equal((await save()).schema,22);
  await load(project('guide-1standard'));
  await ready();
  await page.click('[data-context=clamp]');
  assert(await page.isChecked('#vJoint'));
  await click('vJoint');
  await ready();
  assert(!(await save()).clamp.vJoint);
  await click('vJoint');
  await page.fill('#clampHeight','17.7999');
  await invalid();
  assert((await page.textContent('#errors')).includes(labels.es.jointHeight));
  await page.fill('#clampHeight','18');
  await ready();
  await select('obj-variant','inserts');
  await select('obj-new-target','center');
  await select('obj-new-metric','M3');
  await click('obj-addFixing');
  await ready();
  const group=(await save()).clamp.blocks[0];
  assert.equal(group.target,'center');
  assert.deepEqual(group.items.map(i=>i.x),['-11','11']);
  await click('obj-inserts-edit');
  await page.fill('#obj-inserts-p1-x','-10');
  await page.fill('#obj-inserts-p2-x','10');
  await page.fill('#obj-inserts-p1-y','3');
  await invalid();
  assert((await page.textContent('#errors')).includes(labels.es.centerMargin));
  await page.fill('#obj-inserts-p1-y','0');
  await ready();
  const before=await save();
  await click('bipartite');
  await invalid();
  const draft=await save();
  assert.deepEqual(draft.clamp.blocks,before.clamp.blocks);
  await load(draft);
  await invalid();
  await page.click('[data-context=clamp]');
  assert.equal(await value('obj-inserts-target'),'center');
  await click('tripartite');
  await ready();
  assert.deepEqual(await save(),before);
  await select('obj-inserts-target','sideLane');
  await invalid();
  assert.deepEqual((await save()).clamp.blocks[0].items,before.clamp.blocks[0].items);
  await select('obj-inserts-target','center');
  await ready();
  await click('obj-inserts-regenerate');
  await ready();
  assert.deepEqual((await save()).clamp.blocks[0],group);
  checks.push('v21, V, height and wall limits, manual face loss, JSON draft, return, explicit target and regeneration');
  for(const [width,lang] of [[320,'es'],[390,'en'],[1440,'es']]) {
    await page.setViewportSize({width,height:900});
    await select('lang',lang);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert((await page.textContent('#obj-inserts-sizes')).includes(labels[lang].centerRemaining));
    assert.equal(labels[lang].center,lang==='es'?'Centrar vista':'Fit to view');
    for(const id of ['architecture','obj-groups']) {
      const area=page.locator('#'+id);
      await area.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      assert(await area.isVisible(),id);
      const path=out+'/'+id+'-'+lang+width+'.png';
      if(engine==='webkit') await page.screenshot({path});
      else await area.screenshot({path});
    }
  }
  checks.push('ES/EN widths and section');
  for (const key of ['center-plate','guide-0standard','guide-dual3m3','center-1camM5']) {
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
  checks.push('both architectures, M3, M4, cam and M5 inserts, STL and STEP ZIP');
  assert.deepEqual(errors,[]);
  console.log(engine,browser.version(),checks);
  await writeFile(out+'/checks.json',JSON.stringify({engine,version:browser.version(),checks,errors},null,2));
} finally {
  await browser?.close();
  await server.close();
}
