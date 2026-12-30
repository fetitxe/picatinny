// Historical characterization only. A and B are open product defects.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {preview} from 'vite';
import {chromium,webkit} from 'playwright';
import {paceDownload} from './download-pacing.mjs';

const root='artifacts/p3-0/';
const engine=process.env.RAIL_BROWSER??'chrome';
const port=engine==='webkit'?4412:4411;
const url='http://127.0.0.1:'+port+'/picatinny/';
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
const report=[];
const errors=[];
const profiles=[[1440,'es'],[390,'en'],[320,'es'],[1440,'en'],[390,'es'],[320,'en']];
try {
  for(const [rev,dist] of [['local',process.env.P3_DIST??root+'reference/dist'],['p2',process.env.P2_DIST??'artifacts/p2-8/pages-p2/online']]){
    const server=await preview({configFile:false,publicDir:false,base:'/picatinny/',build:{outDir:resolve(dist)},preview:{host:'127.0.0.1',port,strictPort:true}});
    try {
      for(const [width,lang] of profiles){
        if(process.env.PROFILE && process.env.PROFILE!==width+lang) continue;
        await run(rev,width,lang);
      }
    } finally {await server.close();}
  }
  assert.deepEqual(errors,[]);
  if(!process.env.PROFILE) await writeFile(root+engine+'.json',JSON.stringify(report,null,2)+'\n');
} finally {await browser.close();}

async function run(rev,width,lang){
  const local=rev==='local', touch=width!==1440;
  const id=[engine,rev,width,lang].join('-');
  const dir=root+'runs/'+id+'/';
  await mkdir(dir,{recursive:true});
  const p=await browser.newPage({viewport:{width,height:touch?844:1000},hasTouch:touch,acceptDownloads:true,serviceWorkers:'block'});
  p.setDefaultTimeout(11000);
  p.on('dialog',d=>d.accept());
  p.on('pageerror',e=>errors.push(String(e)));
  const row={id,version:browser.version(),touch,rev,width,lang};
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
    await p.goto(url);
    await ready();
    await select('lang',lang);
    assert.equal(await p.locator('html').getAttribute('lang'),lang);
    await fit();
    const bare=await cad('bare.stl');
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
    assert.equal(data.schema,local?23:22);
    const b=data.rail.blocks[0],x=b.items.map(i=>Number(i.x));
    assert.deepEqual([data.rail.value,b.metric,b.grid,x],['6','M4',20,[-20,20]]);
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
    if(local){
      await loc('tubeLoops').check();
      await ready();
      const {rail}=await save('tube.json');
      assert.equal(rail.base,'minimal');
      assert(rail.tube.band && rail.tube.loops.enabled);
      assert.equal(Number(rail.tube.loops.count),2);
      await cad('tube.zip');
      row.T2={bridge:true,loops:2};
    }else{
      assert.equal(await loc('tubeLoops').count(),0);
      assert(await loc('download').isDisabled());
      row.T2={bridgeOnMinimal:false,loops:'unavailable'};
    }
    await fit();
    await fresh();
    await act('clampTab');
    await act('onlyClamp');
    if(local) await select('appendage','hook');
    else await loc('hookEnabled').check();
    await loc('hookCover').check();
    await ready();
    await fit();
    await cad('hook.zip');
    const hook=await save('hook.json');
    assert(!hook.rail && hook.clamp);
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
    if(local){
      assert.equal(focus,'clampHeight');
      assert.equal(await height.getAttribute('aria-invalid'),'true');
      assert(message && (await loc(message).textContent()).trim());
    }
    const draft=await save('draft.json');
    manual(draft);
    assert.equal(draft.clamp.clampHeight,'16');
    await fit();
    await height.fill('18');
    await ready();
    const corrected=await save('corrected.json');
    manual(corrected);
    assert.equal(corrected.clamp.clampHeight,'18');
    const assembly=await cad('assembly.zip');
    await fresh();
    await load(dir+'corrected.json');
    await ready();
    manual(await save());
    await cad('reloaded.zip');
    row.T4={focus,message,schema:corrected.schema,size:assembly.length};
    if(local) await defects();
    const storage=await p.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]);
    assert(storage[0].every(k=>k==='picatinny.language') && !storage[1].length);
    assert.deepEqual(errors,[]);
    report.push(row);
    console.log(id,'OK');
  }catch(e){
    console.error(id,Object.keys(row),errors,await loc('errors').innerText().catch(()=>''));throw e;
  }finally{await p.close();}

  async function defects(){
    for(const direct of [true,false]){
      await fresh();
      await load('docs/p3-0/A.json');
      await ready();
      if(!direct) for(const v of ['','4']) await set('tubeDiameter',v);
      await set('tubeDiameter','40');
      if(direct) await blocked();else await ready();
      const {rail}=await save(direct?'direct.json':'typed.json');
      const block=rail.blocks[0];
      const y=block.items.map(i=>Number(i.y));
      assert.equal(block.mode,'auto');
      assert.deepEqual(y,direct?[-22.25,22.25]:[-26,26]);
      assert.equal(await loc('download').isDisabled(),direct);
      if(direct){
        row.A={direct:y};
        await loc('holes-regenerate').click();
        await ready();
        row.A.reset=(await save()).rail.blocks[0].items.map(i=>Number(i.y));
        assert.deepEqual(row.A.reset,[-26,26]);
      }else row.A.typed=y;
    }
    const original=JSON.parse(await readFile('docs/p3-0/B.json','utf8'));
    row.B=[];
    for(const order of [['bolt','group'],['group','bolt']]){
      await fresh();
      await load('docs/p3-0/B.json');
      await blocked();
      for(const action of order){
        const bolt=action==='bolt';
        await loc(bolt?'clampTab':'railTab').click();
        await loc(bolt?'boltReset':'axial-2-regenerate').click();
        const text=await loc(bolt?'boltResult':'axial-2-failure').innerText();
        assert(text.trim());
        assert(await loc('download').isDisabled());
        assert(await loc('save').isEnabled());
        row.B.push({action,text});
      }
      const after=await save(order[0]+'.json');
      assert.deepEqual(after,original);
    }
  }
}
