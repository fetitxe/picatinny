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
const engine=process.env.RAIL_BROWSER??'chrome', port=engine==='webkit'?4452:4451;
const url='http://127.0.0.1:'+port+'/picatinny/';
const root='artifacts/p3-3/'+engine+'/';
const errors=[],results=[],requests=new Set();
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
  if(!process.env.PROFILE) await writeFile(root+'report.json',JSON.stringify({engine,version:browser.version(),errors,results,requests:[...requests]},null,2));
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
  const fit=async()=>assert(await p.evaluate(()=>[document.documentElement,document.querySelector('#libraryDialog')]
    .every(n=>n.scrollWidth<=n.clientWidth)),'overflow');
  const row={width,lang,touch,projects:[],dialogs:[],axe:[]};
  const get=async (id='save')=>{
    await paceDownload(engine);
    const [download]=await Promise.all([p.waitForEvent('download'),el(id).click()]);
    return readFile(await download.path());
  };
  const file=buffer=>({name:'local.json',mimeType:'application/json',buffer});
  const load=async data=>{
    await el('file').setInputFiles(file(data));
    await p.waitForSelector('#fileNotice.good');
  };
  const enter=async group=>{
    await act(p.locator('#taskStart [data-task='+group+']'));
    await p.waitForSelector('#libraryDialog[open] #taskChoice');
    await focus('taskChoice');await fit();
  };
  const answer=async(id,key,yes)=>{
    const dialog=p.waitForEvent('dialog').then(async d=>{
      const msg=d.message();
      await (yes?d.accept():d.dismiss());
      assert.equal(msg,t(key));row.dialogs.push([key,yes]);
    });
    await Promise.all([dialog,act(id)]);
  };
  const dirty=()=>p.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
  const audit=async selectors=>{
    const issues=await p.evaluate(async include=>{
      const r=await window.axe.run({include:include.map(s=>[s])},{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});
      return r.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]);
    },selectors);
    row.axe.push(...issues);
    assert.deepEqual(issues,[]);
  };
  const inspect=async task=>{
    await el('taskChoice').selectOption(task.id);
    for(const [i,id] of ['taskName','taskResult','taskInputs'].entries())
      assert.equal(await el(id).innerText(),task[lang][i]);
    const d=taskCopy(task.id), r=resolveDesign(d), n=r.inventory.parts.length;
    const caption=t(r.inventory.scope)+' · '+(n===1?t('taskOne'):t('taskMany').replace('{n}',n));
    assert.equal(await el('taskParts').innerText(),caption);
    await fit();
    return {d,r};
  };
  let stage='start';
  p.on('pageerror',e=>errors.push(String(e)));
  await p.context().route('**/*',r=>{
    const req=r.request();
    if(req.url().startsWith('blob:')) return r.continue();
    if(req.method()==='GET' && req.url().startsWith(url) && !/[?#]/.test(req.url())){
      requests.add(req.url().slice(url.length));return r.continue();
    }
    errors.push(req.url());return r.abort();
  });
  try {
    await p.goto(url);await ready();
    assert(await el('libraryDialog').isHidden() && await el('taskSession').isHidden());
    await el('lang').selectOption(lang);
    const canvas=await p.locator('#viewport canvas').elementHandle();
    if(detailed){
      await p.addScriptTag({content:reader});
      await p.addScriptTag({path:'artifacts/p3-2/reader/node_modules/axe-core/axe.min.js'});
      await audit(['#taskStart']);
    }
    stage='guide';
    await act(p.locator('summary[data-text=guide]'));await act('guideTasks');
    await focus('taskChoice');
    if(touch) await act('closeLibrary');else {
      await p.keyboard.press('Escape');await focus('guideTasks');
    }
    await act('library');await act('collectionTab');await act('addEntry');
    await el('entryTitle').fill('Private project 33');
    await act('applyEntry');await el('librarySearch').fill('Private');
    await act('closeLibrary');
    assert(await el('libraryMark').isVisible());
    await el('count').fill('9');await ready();
    await act('duplicate');await el('count').fill('10');await ready();
    stage='duplicate';
    await enter('surface');
    await el('libraryDialog').screenshot({path:root+width+lang+'.png'});
    if(detailed){
      await audit(['#librarySources','#taskPane']);
      const speak=async id=>el(id).evaluate(async node=>{
        const v=window.reader;
        await v.start({container:node});
        try {
          const first=await v.lastSpokenPhrase();
          for(let i=0;i<100;i++){
            await v.next();
            const phrase=await v.lastSpokenPhrase();
            if(i>0 && (phrase===first && first || phrase==='end of document')) break;
          }
          return [...await v.spokenPhraseLog()];
        }finally{await v.stop();}
      });
      row.spoken=[...await speak('taskCard'),...await speak('taskChoices')];
      const speech=row.spoken.join(' ');
      await writeFile(root+lang+'-spoken.json',JSON.stringify(row.spoken,null,2));
      assert(speech.includes(t('taskMeasure')) && speech.includes(t('openEntry')) && speech.includes(t('taskSurface')),speech.slice(0,800));
      assert((await el('taskCard').ariaSnapshot()).includes(t('taskMeasure')));
    }
    await answer('openTask','taskPause',false);
    assert(await el('libraryDialog').isVisible());
    assert.equal(await el('count').inputValue(),'10');
    await answer('openTask','taskPause',true);
    await ready();await focus('taskSession');
    if(detailed) await audit(['#taskSession']);
    assert(await el('libraryMark').isVisible() && await dirty());
    await el('tubeDiameter').fill('32');await ready();
    await answer('taskReturn','taskLeave',false);
    assert.equal(await el('tubeDiameter').inputValue(),'32');
    await enter('object');
    await answer('openTask','taskSwitch',false);await act('closeLibrary');
    await answer('taskReturn','taskLeave',true);await ready();await focus('setup');
    assert.equal(await el('count').inputValue(),'10');
    await answer('original','backConfirm',true);await ready();
    assert.equal(await el('count').inputValue(),'9');
    await get();
    stage='collection';
    await act('library');
    assert(await el('collectionPane').isVisible());
    assert.equal(await el('librarySearch').inputValue(),'Private');
    assert.equal(await el('entryCount').innerText(),'1');
    const collection=await get('saveLibrary');
    assert.equal(JSON.parse(collection).entries[0].title,'Private project 33');
    await act('tasksTab');await focus('taskChoice');await act('closeLibrary');
    stage='conflict';
    const conflict=await readFile('docs/p3-0/B.json');
    await load(conflict);await p.waitForSelector('#errors button');
    await act('clampTab');
    const saved=await get();
    await enter('set');await answer('openTask','taskPause',true);await ready();
    await answer('fresh','taskReplace',false);
    await el('file').setInputFiles(file(Buffer.from('{')));
    await p.waitForSelector('#fileNotice:not(.good):visible');
    assert(await el('taskSession').isVisible());
    await act('taskReturn');await p.waitForSelector('#errors button');
    assert.equal(await el('clampTab').getAttribute('aria-pressed'),'true');
    assert(await el('download').isDisabled() && saved.equals(await get()));
    await act('railTab');await el('count').fill('');
    await enter('object');await answer('openTask','taskPause',true);await ready();
    await act('taskReturn');assert.equal(await el('count').inputValue(),'');
    assert(await el('save').isDisabled());
    await answer('fresh','discard',true);await ready();
    stage='offline';
    await p.context().setOffline(true);
    for(const task of tasks.filter(x=>all || ['bridge-false-0','p2-4','assembly'].includes(x.id))){
      stage='offline '+task.id;
      await enter(task.group);
      const {d,r}=await inspect(task);
      if(!touch){
        await p.keyboard.press('Tab');await focus('openTask');await p.keyboard.press('Enter');
      }else await act('openTask');
      await ready();await focus('taskSession');await fit();
      assert.equal(await p.locator('.part-row').count(),r.inventory.parts.length);
      assert.equal(await el(task.group==='object'?'clampTab':'railTab').getAttribute('aria-pressed'),'true');
      const data=await get();
      assert.equal(data.toString(),serializeDesign(d),task.id);
      assert.deepEqual(resolveDesign(parseDesign(data.toString())).errors,[]);
      assert(await canvas.evaluate(n=>n===document.querySelector('#viewport canvas')));
      row.projects.push({id:task.id,parts:r.inventory.parts.map(q=>q.id)});
      await act('taskReturn');await ready();
      assert.equal(await el('count').inputValue(),'6');
    }
    await p.context().setOffline(false);
    stage='reload';
    await act('library');await act('collectionTab');
    assert(collection.equals(await get('saveLibrary')));
    await act('closeLibrary');
    await enter('object');await el('taskChoice').selectOption('p2-4');
    await act('openTask');await ready();const copy=await get();
    assert.equal(await dirty(),false);
    await p.reload();await ready();
    assert(await el('taskSession').isHidden());
    assert.equal(await el('entryCount').textContent(),'0');
    await load(copy);await ready();assert(copy.equals(await get()));
    await act('library');await act('collectionTab');await el('libraryFile').setInputFiles(file(collection));
    await p.waitForSelector('#entryList article');
    assert(collection.equals(await get('saveLibrary')));
    await act('closeLibrary');
    assert(await p.evaluate(()=>!sessionStorage.length && !document.cookie && Object.keys(localStorage).every(k=>k==='picatinny.language')));
    assert.deepEqual(errors,[]);
    results.push(row);console.log(engine,width,lang,row.projects.length,'OK');
  }catch(e){
    console.log(stage,errors,await p.evaluate(()=>[document.activeElement.id,document.querySelector('#errors').innerText.slice(0,110)]));
    await p.screenshot({path:root+'failure.png'});
    throw e;
  }finally{await p.close();}
}
