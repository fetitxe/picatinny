import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {preview} from 'vite';
import {chromium,webkit} from 'playwright';

const root='artifacts/p3-0/';
const report=[];
for(const [rev,dist] of [['local',process.env.P3_DIST??root+'reference/dist'],['p2',process.env.P2_DIST??'artifacts/p2-8/pages-p2/online']]){
  const server=await preview({configFile:false,publicDir:false,base:'/picatinny/',
    build:{outDir:resolve(dist)},preview:{host:'127.0.0.1',port:4417,strictPort:true}});
  try{
    for(const engine of ['chrome','webkit']){
      const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
      try{
        const p=await browser.newPage({viewport:{width:320,height:844},hasTouch:true});
        for(const lang of ['es','en']){
          if(rev==='local'){
            await p.goto(pathToFileURL(resolve('docs/p3-0/'+lang+'.html')).href);
            assert.equal(await p.locator('article').count(),4);
            assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
            if(engine==='chrome'){
              const data=await p.pdf({preferCSSPageSize:true,printBackground:true});
              assert.equal(data.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,2);
              await writeFile(root+lang+'.pdf',data);
            }
          }
          await p.goto('http://127.0.0.1:4417/picatinny/');
          await p.waitForSelector('#download:enabled');
          await p.selectOption('#lang',lang);
          await p.tap('#clampTab');
          const box=await p.locator('#addClamp').boundingBox();
          const visible=box.y>=0 && box.y+box.height<=844;
          if(rev==='local') assert(visible);
          report.push({engine,rev,lang,y:box.y,visible});
        }
      }finally{await browser.close();}
    }
  }finally{await server.close();}
}
console.log(report);
await writeFile(root+'nav.json',JSON.stringify(report,null,2)+'\n');
