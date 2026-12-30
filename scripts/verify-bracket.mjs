import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium,webkit } from 'playwright';
import { bracketCases } from './bracket-cases.mjs';
import { serializeDesign } from '../src/project.js';
import { labels } from '../src/rail-strings.js';
import { paceDownload } from './download-pacing.mjs';

const engine = process.env.RAIL_BROWSER || 'chrome';
const out = 'artifacts/p2-2/'+engine;
await mkdir(out,{recursive:true});
const url = 'http://127.0.0.1:4220/picatinny/';
const server = await preview({preview:{host:'127.0.0.1',port:4220,strictPort:true}});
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
  const samples = new Map(bracketCases());
  const project = key=>JSON.parse(serializeDesign(samples.get(key)));
  await page.goto(url);
  await ready();
  await page.click('[data-context=clamp]');
  page.once('dialog',d=>d.accept());
  await click('onlyClamp');
  await ready();
  assert.equal(await value('appendage'),'none');
  await select('appendage','bracket');
  await ready();
  assert(!await page.isChecked('#wallThrough'));
  assert(await page.isHidden('#postPreview'));
  await click('wallThrough');
  await ready();
  assert.equal(await value('wallZ'),'10');
  await input('wallX','2');
  await input('wallZ','9');
  await ready();
  const manual=await save();
  assert.deepEqual(manual,project('wall-manual'));
  await page.waitForSelector('#postPreview');
  assert(await page.isHidden('#controlPreview'));
  const picture=()=>page.locator('#viewport').screenshot();
  const withPost=await picture();
  await writeFile(out+'/post.png',withPost);
  await click('showPost');
  assert.notDeepEqual(await picture(),withPost);
  await click('showPost');
  for (const [width,lang] of [[320,'es'],[390,'en'],[1440,'es']]) {
    await page.setViewportSize({width,height:844});
    await select('lang',lang);
    assert((await page.textContent('#appendages')).includes(labels[lang].wallTitle));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('#appendages').screenshot({path:out+'/wall-'+lang+width+'.png'});
  }
  checks.push('solid, optional hole, post preview, bilingual editor at 320/390/1440');
  await click('wallThrough');
  await select('appendage','none');
  await ready();
  const off=await save();
  assert.deepEqual(off.clamp.bracket,{...manual.clamp.bracket,enabled:false,through:false});
  await load(off);
  await page.click('[data-context=clamp]');
  await select('appendage','bracket');
  await click('wallThrough');
  await ready();
  await click('tripartite');
  assert(await page.isDisabled('#download'));
  assert((await page.textContent('#errors')).includes(labels.es.wallLayout));
  const pending=await save();
  await load(pending);
  await page.click('[data-context=clamp]');
  assert(await page.isDisabled('#download'));
  await click('bipartite');
  await ready();
  assert.equal(await value('wallX'),'2');
  await click('segmented');
  assert(await page.isDisabled('#download'));
  await click('continuous');
  for (const control of ['knob','cam']) {
    assert(await page.isDisabled('#control option[value='+control+']'));
    await select('appendage','none');
    await select('control',control);
    await select('appendage','bracket');
    assert(await page.isDisabled('#download'));
    assert((await page.textContent('#errors')).includes(labels.es.wallControl));
    await select('control','standard');
  }
  await ready();
  await input('wallX','4');
  assert(await page.isDisabled('#download'));
  assert.equal((await save()).clamp.bracket.point.x,'4');
  page.once('dialog',d=>d.dismiss());
  await click('wallReset');
  assert.equal(await value('wallX'),'4');
  page.once('dialog',d=>d.accept());
  await click('wallReset');
  await ready();
  assert.deepEqual((await save()).clamp.bracket,project('wall-auto').clamp.bracket);
  checks.push('disabled data, layout conflict and reload, closure blockers, cancel and re-centre');
  await load(JSON.parse(await readFile('docs/ejemplo-p2-1e.json','utf8')));
  await ready();
  const prior=await save();
  assert.equal(prior.schema,23);
  assert.equal(prior.clamp?.bracket,undefined);
  for (const [name,key] of [['pair','wall-manual'],['assembly','wall-zip']]) {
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
  checks.push('v16 upgrade, Clamp and assembly ZIP in STL and STEP with guide enabled');
  assert.deepEqual(errors,[]);
  console.log(engine,browser.version(),checks);
  await writeFile(out+'/checks.json',JSON.stringify({engine,version:browser.version(),checks,errors},null,2));
} finally {
  await browser?.close();
  await server.close();
}
