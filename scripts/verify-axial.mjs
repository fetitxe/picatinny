import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium,webkit } from 'playwright';
import { axialCases } from './step-cases.mjs';
import { serializeDesign } from '../src/project.js';
import { labels } from '../src/rail-strings.js';
import { paceDownload } from './download-pacing.mjs';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = 'artifacts/p2-1c/'+engine;
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4217/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4217,strictPort:true}});
let browser;
try {
  browser = engine==='webkit'?await webkit.launch():await chromium.launch({
    channel:engine,args:['--enable-unsafe-swiftshader'],
  });
  const errors = [],checks = [];
  const page = await browser.newPage({viewport:{width:1440,height:1000},hasTouch:true,acceptDownloads:true});
  page.setDefaultTimeout(15000);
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
  const input = (id,val)=>page.fill('#'+id,String(val));
  const select = (id,val)=>page.selectOption('#'+id,val);
  const focus = ()=>page.evaluate(()=>document.activeElement.id);
  const base = key=>page.check('[name=base][value='+key+']');
  const answer = async(id,yes)=>{
    page.once('dialog',d=>yes?d.accept():d.dismiss());
    await click(id);
  };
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
  await page.goto(url);
  await ready();
  await select('variant','axial');
  assert.equal(await page.inputValue('#new-datum'),'floor');
  assert.deepEqual(await page.locator('#new-metric option').allTextContents(),['M3','M4','M5']);
  assert.deepEqual(await page.locator('#new-count option').allTextContents(),['1','2','3','4','5','6','7','8']);
  await select('new-count','2');
  await select('new-datum','crest');
  for (const [width,lang] of [[320,'es'],[390,'en'],[1440,'es']]) {
    await page.setViewportSize({width,height:844});
    await select('lang',lang);
    const preview = await page.textContent('#axialPreview');
    assert(preview.includes(labels[lang].axialBlocks.replace('{metric}','M4')+' 1'));
    assert(preview.includes(labels[lang].axialBlocks.replace('{metric}','M4')+' 6'));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('#options').screenshot({path:out+'/preview-'+lang+width+'.png'});
  }
  await select('new-datum','floor');
  const preview=await page.textContent('#axialPreview');
  assert(preview.includes('−X  1  /  +X  6'));
  await click('addFixing');
  await ready();
  assert.equal(await page.textContent('#axial-report'),preview);
  assert(await page.isEnabled('#addFixing'));
  assert(await page.isHidden('#fixReason'));
  checks.push('ES/EN preview at 320/390/1440, both heights, count, thread and group limits');

  await click('axial-edit');
  assert(!await page.isEditable('#axial-p1-y'));
  await input('axial-p1-x',0);
  await ready();
  await select('axial-datum','crest');
  assert.match(await page.textContent('#axial-report'),/M4 en 3–4/);
  await select('axial-metric','M3');
  await ready();
  assert.match(await page.textContent('#axial-report'),/M4 en —/);
  const original=await save();
  assert.equal(original.schema,23);
  assert.equal(original.rail.blocks[0].items[0].x,'0');
  const stl=await download('download');
  await writeFile(out+'/between.stl',stl);
  await writeFile(out+'/between.json',JSON.stringify(original));
  await base('expanded');
  await ready();
  assert.deepEqual((await save()).rail.blocks,original.rail.blocks);
  await base('minimal');
  await ready();
  assert.deepEqual(await download('download'),stl);
  await input('axial-p1-x',26);
  assert(await page.isDisabled('#download'));
  await answer('axial-regenerate',false);
  assert.equal(await page.inputValue('#axial-p1-x'),'26');
  await answer('axial-regenerate',true);
  await ready();
  assert.equal((await save()).rail.blocks[0].mode,'auto');
  checks.push('manual X only, opening vs occupied slot, incompatible base, recovered STL, regeneration');

  const sample=new Map(axialCases()).get('axial-cam3');
  const project=JSON.parse(serializeDesign(sample));
  page.on('dialog',d=>d.accept());
  await load(project);
  await ready();
  assert.match(await page.textContent('#axial-report'),/Mordaza/);
  await select('axial-datum','crest');
  await ready();
  const adjusted=await save();
  assert.deepEqual(adjusted.rail.blocks[0].items.map(i=>i.x),['-30.0228','30.0228']);
  assert.deepEqual(adjusted.auxiliaries,project.auxiliaries);
  await select('axial-datum','floor');
  await ready();
  assert.deepEqual(await save(),project);
  await click('axial-edit');
  for(const item of project.rail.blocks[0].items) await input('axial-'+item.id+'-x',item.x);
  await select('axial-datum','crest');
  assert(await page.isDisabled('#download'));
  assert.equal(await page.locator('#errors button').count(),2);
  const conflict=await save();
  await load(conflict);
  assert.deepEqual(await save(),conflict);
  await select('axial-datum','floor');
  await click('axial-regenerate');
  await ready();
  assert.deepEqual(await save(),project);
  for (const ext of ['stl','step']) {
    await select('cadFormat',ext);
    await ready();
    await writeFile(out+'/assembly-'+ext+'.zip',await download('download'));
  }
  checks.push('two stop conflicts retained, six-piece project, JSON reload, STL and STEP archives');
  assert.deepEqual(errors,[]);
  console.log(engine,browser.version(),checks);
  await writeFile(out+'/checks.json',JSON.stringify({engine,version:browser.version(),checks,errors},null,2));
} finally {
  await browser?.close();
  await server.close();
}
