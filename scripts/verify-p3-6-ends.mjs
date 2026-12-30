// Browser checks of previously rejected rails. Compare each STEP to the independently read matrix.
import {chromium,webkit} from 'playwright';
import {preview} from 'vite';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {paceDownload} from './download-pacing.mjs';
import assert from 'node:assert/strict';
import {cases} from './step-cases.mjs';
import {serializeDesign} from '../src/project.js';

const root='artifacts/p3-6/';
const server=await preview({preview:{host:'127.0.0.1',port:4481,strictPort:true}});
const normal=bytes=>bytes.toString().replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/g,'TIME')
  .replace(/Open CASCADE STEP translator [0-9.]+ \d+'/g,"PRODUCT_ID'");
try{
  for(const engine of ['chrome','webkit']){
    const b=engine==='chrome'?await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']}):await webkit.launch();
    try{
      const dir=root+engine+'/';
      await mkdir(dir,{recursive:true});
      const p=await b.newPage({acceptDownloads:true,serviceWorkers:'block'}),errors=[];
      let downloads=0;
      p.on('download',()=>downloads++);
      p.setDefaultTimeout(90000);
      p.on('pageerror',e=>errors.push(String(e)));
      p.on('dialog',d=>d.accept());
      const base='http://127.0.0.1:4481/picatinny/';
      let block=false;
      await p.route('**/*',r=>{
        const url=r.request().url();
        if(block && /replicad.*wasm/.test(url))return r.abort();
        if(url.startsWith(base)||url.startsWith('blob:'))return r.continue();
        errors.push(url);return r.abort();
      });
      const get=async id=>{
        await paceDownload(engine);
        const [file]=await Promise.all([p.waitForEvent('download'),p.click('#'+id)]);
        return readFile(await file.path());
      };
      const run=[];
      for(const [key,d] of cases()){
        if(!key.startsWith('nose-')||!['92.4444','6.6144','5.0001'].includes(key.split('-').at(-1)))continue;
        await p.goto(base+'es/');
        await p.waitForSelector('#download:enabled');
        const input=key.endsWith('92.4444')?await readFile('docs/p3-0/C.json'):Buffer.from(serializeDesign(d));
        await p.setInputFiles('#file',{name:'rail.json',mimeType:'application/json',buffer:input});
        await p.waitForSelector('#fileNotice.good');await p.waitForSelector('#download:enabled');
        const stl=await get('download'),json=await get('save');
        assert.deepEqual(JSON.parse(json),JSON.parse(input));
        if(key.endsWith('92.4444')){
          await writeFile(root+engine+'-C.stl',stl);
          const before=downloads;
          await p.selectOption('#cadFormat','step');
          await p.click('#download');
          await p.click('#stepCancel');
          await p.waitForSelector('#download:enabled');
          assert(json.equals(await get('save')));
          await p.selectOption('#cadFormat','stl');
          assert(stl.equals(await get('download')));
          assert.equal(downloads,before+2);
          block=true;
          await p.selectOption('#cadFormat','step');
          await p.click('#download');
          await p.waitForSelector('#stepStatus:is([data-state="failedStep"],[data-state="stepCapacity"])');
          const message=await p.innerText('#stepText');
          await p.click('#sheet');
          assert((await p.innerText('#sheetBody')).includes(message));
          await p.click('#sheetClose');
          assert(json.equals(await get('save')));
          await p.selectOption('#cadFormat','stl');
          assert(stl.equals(await get('download')));
          assert.equal(downloads,before+4);
          block=false;
        }
        await p.selectOption('#cadFormat','step');
        const t=performance.now();
        const bytes=await get('download');
        const ms=performance.now()-t;
        await writeFile(dir+key+'.step',bytes);
        const ref=await readFile('artifacts/p1-11/matrix/'+key+'_rail.step');
        assert.equal(normal(bytes)===normal(ref),true,key);
        assert(json.equals(await get('save')));
        await p.selectOption('#cadFormat','stl');
        assert(stl.equals(await get('download')));
        run.push({key,ms,bytes:bytes.length,cancelAndFailureChecked:key.endsWith('92.4444')});
        console.log(engine,key,ms);
      }
      assert.equal(run.length,3);assert.deepEqual(errors,[]);
      await writeFile(dir+'ends.json',JSON.stringify(run,null,2));
    }finally{await b.close()}
  }
}finally{await server.close()}
