// Additional checks for competing editor actions. Run after the P3.3 matrix.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {preview} from 'vite';
import {chromium,webkit} from 'playwright';
import {labels} from '../src/rail-strings.js';
import {serializeLibrary} from '../src/library.js';
import {paceDownload} from './download-pacing.mjs';

const server=await preview({preview:{host:'127.0.0.1',port:4453,strictPort:true}});
try{
  for(const engine of ['chrome','webkit']){
    const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
    try{
      const p=await browser.newPage({acceptDownloads:true});
      const errors=[],actions=[];
      p.on('pageerror',e=>errors.push(String(e)));
      const el=id=>p.locator('#'+id);
      const ready=()=>p.waitForSelector('#download:enabled');
      const click=id=>el(id).click();
      const task=group=>p.locator('#taskStart [data-task='+group+']').click();
      const answer=async(id,key,yes)=>{
        const event=p.waitForEvent('dialog').then(async d=>{
          const message=d.message();
          await (yes?d.accept():d.dismiss());
          assert.equal(message,labels.es[key].replace('{title}','local'));
          actions.push([key,yes]);
        });
        await Promise.all([event,click(id)]);
      };
      const download=async()=>{
        await paceDownload(engine);
        const [file]=await Promise.all([p.waitForEvent('download'),click('saveLibrary')]);
        return readFile(await file.path(),'utf8');
      };
      await p.goto('http://127.0.0.1:4453/picatinny/es/');await ready();
      await el('count').fill('13');await ready();
      await task('surface');await answer('openTask','taskPause',false);
      await click('closeLibrary');
      assert.equal(await el('count').inputValue(),'13');
      await task('surface');await answer('openTask','taskPause',true);await ready();
      await el('tubeDiameter').fill('29');await ready();
      await task('object');await answer('openTask','taskSwitch',true);await ready();
      assert.equal(await el('clampTab').getAttribute('aria-pressed'),'true');
      await task('set');await click('openTask');await ready();
      await click('taskReturn');await ready();
      assert.equal(await el('count').inputValue(),'13');
      assert(await p.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true}))));
      await task('object');await answer('openTask','taskPause',true);await ready();
      await answer('fresh','taskReplace',true);await ready();
      assert.equal(await el('count').inputValue(),'6');
      assert(await el('taskSession').isHidden());
      await click('library');await click('collectionTab');await click('addEntry');
      await el('entryTitle').fill('local');await click('applyEntry');
      const first=await download();assert.equal(JSON.parse(first).entries.length,1);
      await answer('entryList button[data-action=removeEntry]','removeQuestion',true);
      const last=await download();assert.equal(last,serializeLibrary([]));
      assert(await el('saveLibrary').isDisabled());
      assert.deepEqual(errors,[]);
      await writeFile('artifacts/p3-3/'+engine+'/return.json',JSON.stringify({actions,errors,empty:JSON.parse(last)},null,2));
      console.log(engine,'modified project, two switches, confirmed replacement and empty library OK');
    }finally{await browser.close();}
  }
}finally{await server.close();}
