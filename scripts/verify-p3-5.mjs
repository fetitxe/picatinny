import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {preview} from 'vite';
import {chromium,webkit} from 'playwright';
import {paceDownload} from './download-pacing.mjs';

import {parseDesign,serializeDesign,newDesign} from '../src/project.js';
import {addBlock} from '../src/fixings.js';
import {createBlock} from '../src/fixing-catalog.js';
import {resolveDesign} from '../src/assembly.js';
import {stepTarget} from '../src/step-shapes.js';

// Replay the task cards. Automated runs provide no data about human autonomy.
const root='artifacts/p3-5/';
const models=[];
const engine=process.env.RAIL_BROWSER??'chrome';
const port=engine==='webkit'?4472:4471;
const url='http://127.0.0.1:'+port+'/picatinny/';
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
const report=[];
const errors=[];
const profiles=[[1440,'es'],[390,'en'],[320,'es'],[1440,'en'],[390,'es'],[320,'en']];
const server=await preview({configFile:false,publicDir:false,base:'/picatinny/',build:{outDir:resolve('dist')},preview:{host:'127.0.0.1',port,strictPort:true}});
try{
  for(const [width,lang] of profiles) await run(width,lang);
  assert.deepEqual(errors,[]);
  assert.equal(models.length,8);
  await writeFile(root+engine+'/report.json',JSON.stringify({engine,models,report,errors},null,2));
}finally{await browser.close();await server.close()}

async function run(width,lang){
  const touch=width!==1440, detailed=width===1440 && lang==='es';
  const id=[engine,width,lang].join('-');
  const dir=root+engine+'/'+width+'-'+lang+'/';
  await mkdir(dir,{recursive:true});
  const p=await browser.newPage({viewport:{width,height:touch?844:1000},hasTouch:touch,acceptDownloads:true,serviceWorkers:'block'});
  p.setDefaultTimeout(35000);
  p.on('dialog',d=>d.accept());
  p.on('pageerror',e=>errors.push(String(e)));
  const row={id,version:browser.version(),touch,width,lang};
  await p.context().route('**/*',r=>{
    const req=r.request();
    if(req.url().startsWith('blob:')||(req.method()==='GET' && req.url().startsWith(url) && !/[?#]/.test(req.url()))) return r.continue();
    errors.push(req.url());
    return r.abort();
  });
  const loc=n=>p.locator('#'+n);
  const act=n=>touch?loc(n).tap():loc(n).press('Enter');
  const ready=()=>p.waitForSelector('#download:enabled');
  const blocked=()=>p.waitForSelector('#errors button');
  const set=(n,v)=>loc(n).fill(v);
  const select=(n,v)=>loc(n).selectOption(v);
  const save=async (name,button='save')=>{
    await paceDownload(engine);
    const [download]=await Promise.all([p.waitForEvent('download'),loc(button).click()]);
    const bytes=await readFile(await download.path());
    if(name) await writeFile(dir+name,bytes);
    return button==='save'?JSON.parse(bytes):bytes;
  };
  const cad=name=>save(name,'download');
  async function exportPair(name,ids){
    await loc('sheet').click();
    const sheet=await loc('sheetBody').innerText();
    for(const id of ids)assert(sheet.includes('picatinny_'+id+'_mm.stl'),name+' '+id);
    await loc('sheetClose').click();
    if(!detailed)return;
    const dest=root+engine+'/'+name;
    const design=await save();
    const r=resolveDesign(parseDesign(JSON.stringify(design)));
    assert.deepEqual(r.inventory.parts.map(part=>part.id),ids);
    models.push({name,parts:r.inventory.parts.map(part=>({id:part.id,...stepTarget(r,part)}))});
    await writeFile(dest+'.txt',sheet);
    await writeFile(dest+'.json',JSON.stringify(design,null,2));
    for(const fmt of ['stl','step']){
      await select('cadFormat',fmt);
      const data=await cad();
      await writeFile(dest+'-'+fmt+'.'+(ids.length>1?'zip':fmt),data);
    }
    await select('cadFormat','stl');
  }
  const load=async file=>{
    await loc('file').setInputFiles({name:'project.json',mimeType:'application/json',buffer:await readFile(file)});
    await p.waitForSelector('#fileNotice.good');
  };
  const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const fresh=async()=>{await loc('fresh').click();await ready();};
  const manual=d=>{
    assert.equal(d.rail.blocks[0].mode,'manual');
    assert.deepEqual(d.rail.blocks[0].items.map(i=>Number(i.x)),[-19,1,21]);
    assert(d.clamp.secondBolt);
  };
  try {
    await p.goto(url+(lang==='es'?'es/':''));
    await ready();
    assert.equal(await loc('lang').inputValue(),lang);
    assert.equal(await p.locator('html').getAttribute('lang'),lang);
    await fit();
    const bare=await cad('bare.stl');
    await exportPair('bare',['rail']);
    await select('variant','axial');
    await select('new-grid','panel20');
    await select('new-metric','M4');
    await select('new-count','2');
    assert(bare.equals(await cad()));
    await act('addFixing');
    await ready();
    const panel=await cad('panel.stl');
    assert(!panel.equals(bare));
    const data=await save('panel.json');
    assert.equal(data.schema,23);
    const b=data.rail.blocks[0],x=b.items.map(i=>Number(i.x));
    assert.deepEqual([data.rail.value,b.metric,b.grid,x],['6','M4',20,[-20,20]]);
    await exportPair('panel',['rail']);
    await fresh();
    await p.context().setOffline(true);
    await load(dir+'panel.json');
    await ready();
    assert(panel.equals(await cad()));
    assert.deepEqual(await save(),data);
    await p.context().setOffline(false);
    row.T1={x,schema:data.schema,offlineReload:true};
    await fresh();
    await loc('tubeEnabled').check();
    await set('tubeDiameter','25');
    await loc('tubeBand').check();
    {
      await loc('tubeLoops').check();
      await ready();
      const {rail}=await save('tube.json');
      assert.equal(rail.base,'minimal');
      assert(rail.tube.band && rail.tube.loops.enabled);
      assert.equal(Number(rail.tube.loops.count),2);
      assert.equal(Number(rail.tube.diameter),25);
      await cad('tube.zip');
      await exportPair('tube',['rail','tube_bridge']);
      row.T2={bridge:true,loops:2};
    }
    await fit();
    await fresh();
    await act('clampTab');
    await act('onlyClamp');
    await select('appendage','hook');
    await loc('hookCover').check();
    await ready();
    await fit();
    await cad('hook.zip');
    const hook=await save('hook.json');
    assert(!hook.rail && hook.clamp && hook.clamp.hook.lid);
    assert.equal(Number(hook.clamp.hook.diameter),5.7);
    await exportPair('hook',['clamp_a','clamp_b','hook_lid']);
    row.T3={onlyClamp:true,cover:await loc('hookCover').isChecked()};
    await fresh();
    await load('docs/p3-0/ajuste.json');
    await ready();
    await loc('clampTab').click();
    const height=loc('clampHeight');
    await height.fill('16');
    await blocked();
    assert(await loc('download').isDisabled());
    await p.locator('#errors button').first().click();
    const focus=await p.evaluate(()=>document.activeElement.id);
    const message=await height.getAttribute('aria-errormessage');
    {
      assert.equal(focus,'clampHeight');
      assert.equal(await height.getAttribute('aria-invalid'),'true');
      assert(message && (await loc(message).textContent()).trim());
    }
    const draft=await save('draft.json');
    manual(draft);
    assert.equal(draft.clamp.clampHeight,'16');
    await fit();
    await height.fill('16.6');
    await ready();
    const corrected=await save('corrected.json');
    manual(corrected);
    assert.equal(corrected.clamp.clampHeight,'16.6');
    const assembly=await cad('assembly.zip');
    await fresh();
    await load(dir+'corrected.json');
    await ready();
    assert.deepEqual(await save(),corrected);
    await exportPair('corrected',['rail','clamp_left','clamp_center','clamp_right']);
    await cad('reloaded.zip');
    row.T4={focus,message,schema:corrected.schema,size:assembly.length};
    if(detailed){
      await fresh();
      const rail=addBlock({...newDesign().rail,adjustment:'-0.2'},
        {...createBlock('axial'),style:'slots',count:3,travel:'10'});
      await loc('file').setInputFiles({name:'slots.json',mimeType:'application/json',buffer:Buffer.from(serializeDesign({rail}))});
      await ready();
      await loc('expand').click();
      for(const [key,value] of [['low','-0.2'],['high','0.4'],['reset',null]]){
        if(!value) await loc('resetAdjustment').click();
        else await set('adjustment',value);
        await ready();
        const saved=await save();
        assert.equal(saved.rail.adjustment??null,value);
        await exportPair(key,['rail']);
      }
    }
    const storage=await p.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]);
    assert(storage[0].every(k=>k==='picatinny.language') && !storage[1].length);
    assert.deepEqual(errors,[]);
    report.push(row);
    console.log(id,'OK');
  }catch(e){
    console.error(id,Object.keys(row),errors,await loc('errors').innerText().catch(()=>''));throw e;
  }finally{await p.close();}

}
