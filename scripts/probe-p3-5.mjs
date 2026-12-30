// Compare identical oblongs at the automatic and manually chosen centres.
// This is an observation about one slicing profile, not a geometry constraint.
import {chromium,webkit} from 'playwright';
import fs from 'node:fs/promises';
import {preview} from 'vite';
import assert from 'node:assert/strict';
import {parseDesign,serializeDesign} from '../src/project.js';
import {changeItem} from '../src/fixings.js';
import {resolveDesign} from '../src/assembly.js';
import {stepTarget} from '../src/step-shapes.js';
import {paceDownload} from './download-pacing.mjs';

const root='artifacts/p3-5/';
const server=await preview({preview:{host:'127.0.0.1',port:4473,strictPort:true}});
try{
  for(const engine of ['chrome','webkit']){
    const b=engine==='chrome'?await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']}):await webkit.launch();
    try{
      const p=await b.newPage({acceptDownloads:true,serviceWorkers:'block'}),errors=[];
      p.on('pageerror',e=>errors.push(String(e)));
      const base='http://127.0.0.1:4473/picatinny/';
      await p.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('blob:')?r.continue():r.abort());
      await p.goto(base+'es/');
      await p.waitForSelector('#download:enabled');
      const dir=root+engine+'/';
      const d=parseDesign(await fs.readFile(dir+'high.json','utf8'));
      for(const [i,x] of [-20,0,20].entries())d.rail=changeItem(d.rail,'axial','p'+(i+1),{x:String(x)});
      const r=resolveDesign(d);
      assert.deepEqual(r.errors,[]);
      const data=serializeDesign(d);
      await p.setInputFiles('#file',{name:'manual.json',mimeType:'application/json',buffer:Buffer.from(data)});
      await p.waitForSelector('#fileNotice.good');
      await p.waitForSelector('#download:enabled');
      await p.click('#expand');
      const get=async id=>{
        await paceDownload(engine);
        const [file]=await Promise.all([p.waitForEvent('download'),p.click('#'+id)]);
        return fs.readFile(await file.path());
      };
      for(const amount of ['-0.2001','0.4001']){
        await p.fill('#adjustment',amount);
        await p.waitForSelector('#errors button');
        assert(await p.isDisabled('#download'));
        const draft=JSON.parse(await get('save'));
        assert.equal(draft.rail.adjustment,amount);
        assert.deepEqual(draft.rail.blocks,JSON.parse(data).rail.blocks);
      }
      await p.fill('#adjustment','0.4');
      await p.waitForSelector('#download:enabled');
      assert.deepEqual(JSON.parse(await get('save')),JSON.parse(data));
      await fs.writeFile(dir+'manual.json',data);
      await p.click('#sheet');
      await fs.writeFile(dir+'manual.txt',await p.innerText('#sheetBody'));
      await p.click('#sheetClose');
      for(const fmt of ['stl','step']){
        await p.selectOption('#cadFormat',fmt);
        await fs.writeFile(dir+'manual-'+fmt+'.'+fmt,await get('download'));
      }
      assert.deepEqual(errors,[]);
      await fs.writeFile(dir+'manual-model.json',JSON.stringify({name:'manual',
        parts:r.inventory.parts.map(part=>({id:part.id,...stepTarget(r,part)}))},null,2));
      console.log(engine,'manual -20, 0, 20 mm. Limits and exports OK');
    }finally{await b.close()}
  }
}finally{await server.close()}
