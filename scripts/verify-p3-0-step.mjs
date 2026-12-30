// Standalone cold engine, then verify availability of the other formats.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {preview} from 'vite';
import {chromium,webkit} from 'playwright';
import {paceDownload} from './download-pacing.mjs';

const root='artifacts/p3-0/';
const output=process.env.P3_C_OUT??root;
await mkdir(output,{recursive:true});
const server=await preview({configFile:false,publicDir:false,base:'/picatinny/',
  build:{outDir:resolve(process.env.P3_DIST??root+'reference/dist')},
  preview:{host:'127.0.0.1',port:4415,strictPort:true}});
try{
  for(const engine of ['chrome','webkit']){
    const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
    try{
      const p=await browser.newPage({acceptDownloads:true});
      const files=[];
      p.on('download',d=>files.push(d.suggestedFilename()));
      const get=async id=>{
        await paceDownload(engine);
        const [d]=await Promise.all([p.waitForEvent('download'),p.click('#'+id)]);
        return readFile(await d.path());
      };
      await p.goto('http://127.0.0.1:4415/picatinny/');
      await p.waitForSelector('#download:enabled');
      await p.setInputFiles('#file','docs/p3-0/C.json');
      await p.waitForSelector('#fileNotice.good');
      await p.waitForSelector('#download:enabled');
      const stl=await get('download');
      const json=await get('save');
      assert.deepEqual(JSON.parse(json),JSON.parse(await readFile('docs/p3-0/C.json','utf8')));
      await p.selectOption('#cadFormat','step');
      await p.click('#download');
      await p.waitForSelector('#stepStatus[data-state="failedStep"]',{timeout:45000});
      assert.equal(files.length,2);
      const message=await p.innerText('#stepText');
      if(await p.locator('#sheet').count()){
        await p.click('#sheet');
        assert((await p.innerText('#sheetBody')).includes(message));
        await p.click('#sheetClose');
      }
      assert(json.equals(await get('save')));
      await p.selectOption('#cadFormat','stl');
      assert(stl.equals(await get('download')));
      assert.equal(files.length,4);
      await writeFile(resolve(output,engine+'-C.stl'),stl);
      console.log(engine,message,files.join(' '));
    }finally{await browser.close();}
  }
}finally{await server.close();}
