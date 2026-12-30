import {stepTarget} from '../src/step-shapes.js';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {preview} from 'vite';
import {chromium,webkit} from 'playwright';
import {paceDownload} from './download-pacing.mjs';
import {parseDesign,serializeDesign} from '../src/project.js';
import {resolveDesign} from '../src/assembly.js';
import {labels} from '../src/rail-strings.js';
import {tasks,taskCopy} from '../src/task-guide.js';
import {build} from '../artifacts/p3-2/reader/node_modules/esbuild/lib/main.js';

const reader=(await build({stdin:{contents:"import {virtual} from '@guidepup/virtual-screen-reader';window.reader=virtual",
  resolveDir:'artifacts/p3-2/reader'},bundle:true,write:false,define:{'process.env.NODE_ENV':'"production"'}})).outputFiles[0].text;
const engine=process.env.RAIL_BROWSER??'chrome', port=engine==='webkit'?4462:4461;
const url='http://127.0.0.1:'+port+'/picatinny/';
const root='artifacts/p3-4/'+engine+'/';
const models=[],errors=[],results=[],requests=new Set();
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
let browser;
try {
  await mkdir(root,{recursive:true});
  browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
  for(const [width,lang] of [[320,'es'],[1440,'es'],[390,'en'],[320,'en'],[390,'es'],[1440,'en']]){
    if(process.env.PROFILE && width+lang!==process.env.PROFILE) continue;
    await run(width,lang);
  }
  assert.deepEqual(errors,[]);
  if(!process.env.PROFILE) await writeFile(root+'report.json',JSON.stringify({engine,version:browser.version(),errors,results,models,requests:[...requests]},null,2));
}finally{await browser?.close();await server.close();}

async function run(width,lang){
  const touch=width<500, detailed=width===1440, all=detailed && lang==='es';
  const p=await browser.newPage({viewport:{width,height:touch?844:1000},hasTouch:touch,acceptDownloads:true,serviceWorkers:'block'});
  p.setDefaultTimeout(15500);
  const el=id=>p.locator('#'+id), t=key=>labels[lang][key];
  const act=async target=>{
    const loc=typeof target==='string'?el(target):target;
    if(touch) await loc.tap();else await loc.press('Enter');
  };
  const ready=()=>p.waitForSelector('#download:enabled');
  const focus=async id=>assert.equal(await p.evaluate(()=>document.activeElement.id),id);
  p.on('dialog',d=>d.accept());
  p.on('pageerror',e=>errors.push(String(e)));
  await p.context().route('**/*',r=>{
    const req=r.request();
    if(req.url().startsWith('blob:')) return r.continue();
    if(req.method()==='GET' && req.url().startsWith(url) && !/[?#]/.test(req.url())){
      requests.add(req.url().slice(url.length));return r.continue();
    }
    errors.push(req.url());return r.abort();
  });
  const row={width,lang,touch,projects:[],axe:[]};
  const sheet=el('sheetDialog'),body=el('sheetBody');
  const get=async id=>{
    await paceDownload(engine);
    const [download]=await Promise.all([p.waitForEvent('download',{timeout:50000}),el(id).click()]);
    return readFile(await download.path());
  };
  const open=async()=>{
    await act('sheet');
    await sheet.waitFor();
    await focus('sheetClose');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      ['sheetBody','sheetDialog'].every(id=>{const n=document.getElementById(id);return n.scrollWidth<=n.clientWidth;})));
    const text=await body.innerText();
    assert(!/undefined|NaN|\{\w+\}/.test(text));
    return text;
  };
  const close=async()=>{
    if(touch) await act('sheetClose');else await p.keyboard.press('Escape');
    await sheet.waitFor({state:'hidden'});await focus('sheet');
  };
  const audit=async()=>{
    if(!detailed)return;
    const issues=await p.evaluate(async()=>{
      const a=await window.axe.run({include:[['#sheetDialog']]},{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});
      return a.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]);
    });
    row.axe.push(...issues);assert.deepEqual(issues,[]);
  };
  const print=async name=>{
    const count=await p.evaluate(()=>window.printCount);
    await act('sheetPrint');
    assert.equal(await p.evaluate(()=>window.printCount),count+1);
    await p.emulateMedia({media:'print'});
    assert(await p.locator('main').isHidden() && await el('sheetPrint').isHidden() && await body.isVisible());
    assert(await sheet.evaluate(n=>n.scrollHeight<=n.clientHeight+1));
    if(engine==='chrome' && detailed)
      await p.pdf({path:root+name+'-'+lang+'.pdf',format:'A4',margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'}});
    await p.emulateMedia({media:'screen'});
  };
  try{
    await p.goto(url);await ready();
    await el('lang').selectOption(lang);
    await p.evaluate(()=>{window.printCount=0;window.print=()=>window.printCount++;});
    if(detailed){
      await p.addScriptTag({content:reader});
      await p.addScriptTag({path:'artifacts/p3-2/reader/node_modules/axe-core/axe.min.js'});
    }
    const original=await open();await close();
    await el('variant').selectOption('holes');await act('alternatives');await act('option-0');
    assert.equal(await open(),original);await close();
    await act('previewFixing');await p.waitForSelector('#commitPreview:enabled');
    for(const id of ['sheet','save','download'])assert(await el(id).isDisabled());
    await act('cancelPreview');await ready();
    assert.equal(await open(),original);await close();
    const cases=['rail','knob','bridge-false-0','p2-4','alternate','p2-5b','complete'];
    for(const name of (detailed?tasks.map(x=>x.id):cases)){
      const d=taskCopy(name),r=resolveDesign(d),ids=r.inventory.parts.map(x=>x.id);
      await el('file').setInputFiles({name:name+'.json',mimeType:'application/json',buffer:Buffer.from(serializeDesign(d))});
      await p.waitForSelector('#fileNotice.good');await ready();
      const text=await open();
      assert(text.includes(t('sheetCurrent')) && text.includes(t('sheetBuy')),name);
      assert.deepEqual(await body.locator('[data-part]').evaluateAll(ns=>ns.map(n=>n.dataset.part)),ids);
      for(const id of ids) for(const ext of ['stl','step'])assert(text.includes('picatinny_'+id+'_mm.'+ext));
      row.projects.push({name,ids});
      if(name==='p2-4'){
        await p.screenshot({path:root+width+lang+'.png'});
        await audit();await print(name);
        if(detailed){
          row.spoken=await sheet.evaluate(async node=>{
            const v=window.reader;
            await v.start({container:node});
            try{
              for(let i=0;i<140;i++){
                await v.next();
                if(!v.activeNode || v.activeNode===node || await v.lastSpokenPhrase()==='end of document')break;
              }
              return [...await v.spokenPhraseLog()];
            }finally{await v.stop();}
          });
          for(const key of ['sheetPrint','sheetClose','sheetCurrent','sheetBuy'])assert(row.spoken.join(' ').includes(t(key)),key);
        }
      }
      if(name==='complete')await print(name);
      await close();
      const exportCAD=all && cases.includes(name);
      if(exportCAD){
        const bytes=await get('save');
        assert.deepEqual(parseDesign(bytes.toString()),d);
        await writeFile(root+name+'.json',bytes);
        await writeFile(root+name+'.txt',text);
        models.push({name,parts:r.inventory.parts.map(part=>({id:part.id,...stepTarget(r,part)}))});
      }
      const baseline=exportCAD && name==='p2-4'?await get('download'):null;
      if(ids.length>1){
        await act('isolate-'+ids.at(-1));
        assert.equal(await el('toggle-'+ids[0]).getAttribute('aria-pressed'),'false');
        assert.equal(await open(),text);await close();
      }
      if(exportCAD){
        for(const format of ['stl','step']){
          await el('cadFormat').selectOption(format);
          const data=await get('download');
          if(baseline && format==='stl')assert(data.equals(baseline));
          await writeFile(root+name+'-'+format+'.'+(ids.length>1?'zip':format),data);
          if(name==='p2-4'){
            await writeFile(root+'clamp-'+format+'.zip',await get('clampZip'));
            await writeFile(root+'aux-'+format+'.zip',await get('auxZip'));
            await writeFile(root+'lid.'+format,await get('stl-hook_lid'));
          }
        }
        await el('cadFormat').selectOption('stl');
      }
    }
    await el('file').setInputFiles('docs/p3-0/B.json');await p.waitForSelector('#errors button');
    const invalid=await open();
    assert(invalid.includes(t('sheetDraft')) && !invalid.includes(t('sheetBuy')) && !invalid.includes('.stl'));
    for(const issue of await p.locator('#errors button').allTextContents()) assert(invalid.includes(issue));
    await audit();await print('draft');await close();
    assert(await el('download').isDisabled());
    await p.context().setOffline(true);
    assert.equal(await open(),invalid);await close();
    await el('file').setInputFiles('docs/ejemplo-p2-4.json');await ready();
    assert((await open()).includes('picatinny_hook_lid_mm.step'));await close();
    assert.deepEqual(parseDesign((await get('save')).toString()),taskCopy('p2-4'));
    results.push(row);console.log(width,lang,row.projects.length,'OK');
  }finally{await p.close();}
}
