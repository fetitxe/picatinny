// Run against the local production build. The P3.0 report and fixtures stay immutable.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {preview} from 'vite';
import {chromium,webkit} from 'playwright';
import {paceDownload} from './download-pacing.mjs';
import {parseDesign,serializeDesign,newDesign} from '../src/project.js';
import {addBlock,changeItem} from '../src/fixings.js';
import {createBlock} from '../src/fixing-catalog.js';
import {resolveDesign} from '../src/assembly.js';
import {stepTarget} from '../src/step-shapes.js';

const engine=process.env.RAIL_BROWSER??'chrome';
const port=engine==='webkit'?4436:4435;
const url='http://127.0.0.1:'+port+'/picatinny/';
const root=(process.env.P31_OUT??'artifacts/p3-1')+'/'+engine+'/';
const errors=[],results=[],models=[];
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
let browser;
try {
  await mkdir(root,{recursive:true});
  browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
  for(const [width,lang] of [[1440,'es'],[320,'en'],[390,'es'],[1440,'en'],[320,'es'],[390,'en']]){
    if(process.env.PROFILE && width+lang!==process.env.PROFILE) continue;
    await run(width,lang);
  }
  assert.deepEqual(errors,[]);
  if(!process.env.PROFILE) await writeFile(root+'report.json',JSON.stringify({engine,version:browser.version(),errors,results,models},null,2));
}finally{await browser?.close();await server.close();}

async function run(width,lang){
  const touch=width<1000;
  const p=await browser.newPage({viewport:{width,height:touch?844:1000},hasTouch:touch,acceptDownloads:true,serviceWorkers:'block'});
  p.setDefaultTimeout(20000);
  const el=id=>p.locator('#'+id);
  const act=id=>touch?el(id).tap():el(id).press('Enter');
  const ready=()=>p.waitForSelector('#download:enabled');
  const blocked=async()=>{
    await p.waitForSelector('#errors button');
    assert.equal(await el('errors').getAttribute('role'),'alert');
    assert(await el('download').isDisabled() && await el('save').isEnabled());
  };
  let cancel=false,dialogs=0;
  p.on('dialog',d=>{dialogs++;return cancel?d.dismiss():d.accept();});
  p.on('pageerror',e=>errors.push(String(e)));
  await p.context().route('**/*',r=>{
    const req=r.request();
    if(req.url().startsWith('blob:') || (req.method()==='GET' && req.url().startsWith(url) && !/[?#]/.test(req.url()))) return r.continue();
    errors.push(req.url());
    return r.abort();
  });
  const load=async buffer=>{
    await el('fresh').click();
    await ready();
    await el('file').setInputFiles({name:'case.json',mimeType:'application/json',buffer});
    await p.waitForSelector('#fileNotice.good');
  };
  const get=async (id='save')=>{
    await paceDownload(engine);
    const [download]=await Promise.all([p.waitForEvent('download'),el(id).click()]);
    return readFile(await download.path());
  };
  async function compare(name,bytes){
    const r=resolveDesign(parseDesign(bytes.toString()));
    assert.deepEqual(r.errors,[]);
    const ext=r.inventory.parts.length>1?'zip':null;
    await writeFile(root+name+'.json',bytes);
    for(const format of ['stl','step']){
      await el('cadFormat').selectOption(format);
      const data=await get('download');
      await writeFile(root+name+'-'+format+'.'+(ext??format),data);
    }
    await el('cadFormat').selectOption('stl');
    models.push({name,parts:r.inventory.parts.map(entry=>({id:entry.id,...stepTarget(r,entry)}))});
  }
  const extended=width===1440 && lang==='es';
  const base=await readFile('docs/p3-0/A.json'), both=await readFile('docs/p3-0/B.json');
  const shape=bytes=>JSON.parse(bytes).rail.blocks[0].items.map(i=>[Number(i.x),Number(i.y)]);
  try{
    await p.goto(url);
    await ready();
    await el('lang').selectOption(lang);
    const paths=[['40'],['','4','40'],['39','40']];
    let direct;
    for(const path of paths){
      await load(base);
      await ready();
      if(path.length===3){
        await el('tubeDiameter').fill('');
        await el('tubeDiameter').pressSequentially('40');
      }else for(const value of path) await el('tubeDiameter').fill(value);
      await ready();
      const saved=await get();
      assert.deepEqual(shape(saved),[[0,-26],[0,26]]);
      direct??=saved;
      assert(saved.equals(direct));
    }
    await p.context().setOffline(true);
    await load(direct);
    await ready();
    assert(direct.equals(await get()));
    await p.context().setOffline(false);
    if(extended){
      await compare('diameter',direct);
      await load(base);
      await el('tubeDiameter').fill('55');
      await blocked();
      assert.deepEqual(shape(await get()),shape(base));
      await el('tubeDiameter').fill('40');
      await ready();
      const source=parseDesign(base.toString());
      source.rail=changeItem(source.rail,'holes','p1',{x:'2'});
      await load(Buffer.from(serializeDesign(source)));
      await el('tubeDiameter').fill('40');
      await blocked();
      const manual=await get();
      assert.deepEqual(JSON.parse(manual).rail.blocks,source.rail.blocks);
      await load(manual);
      await blocked();
      await el('holes-regenerate').click();
      await ready();
      assert(direct.equals(await get()));
      await load(base);
      await el('tubeBand').check();
      await el('tubeX').fill('-14');
      await ready();
      const bridge=await get();
      assert.deepEqual(shape(bridge),shape(base));
      await compare('bridge',bridge);
      await load(base);
      await el('tubeLoops').check();
      await el('tubeCount').selectOption('1');
      await ready();
      const loops=await get();
      assert.notDeepEqual(shape(loops),shape(base));
      await compare('loops',loops);
      const rail=addBlock({...newDesign().rail,adjustment:'-0.2'},
        {...createBlock('axial'),style:'slots',count:3,travel:'10'});
      await load(Buffer.from(serializeDesign({rail})));
      await el('expand').click();
      await el('adjustment').fill('0.4');
      await ready();
      const slots=await get();
      assert.deepEqual(shape(slots),[[-22.5628,0],[-7.6528,0],[22.5628,0]]);
      await compare('adjusted',slots);
    }
    let final;
    const partial=[];
    for(const first of ['rail','clamp']){
      await load(both);
      await blocked();
      let previous=both;
      for(const part of [first,first==='rail'?'clamp':'rail']){
        await act(part+'Tab');
        const id=part==='rail'?'axial-2-regenerate':'boltReset';
        const n=dialogs;
        cancel=true;
        await act(id);
        cancel=false;
        assert.equal(dialogs,n+1);
        await blocked();
        assert.deepEqual(JSON.parse(await get()),JSON.parse(previous));
        await act(id);
        assert.equal(dialogs,n+2);
        if(first===part){
          await blocked();
          previous=await get();
          const d=parseDesign(previous.toString());
          const other=part==='rail'?'clamp':'rail';
          assert.deepEqual(d[other],parseDesign(both.toString())[other]);
          const issues=resolveDesign(d).errors.map(e=>e.code);
          assert.deepEqual(issues,part==='rail'?['boltMotion','boltPitch','noMount']:['collision']);
          partial.push(issues);
          await load(previous);
          await blocked();
        }else{
          await ready();
          const saved=await get();
          final??=saved;
          assert(final.equals(saved));
          assert.deepEqual(resolveDesign(parseDesign(saved.toString())).clamp.axes,[-15.0114,15.0114]);
        }
      }
    }
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(extended) await compare('assembly',final);
    assert.deepEqual(errors,[]);
    console.log(engine,width,lang,'OK');
    results.push({width,lang,touch,paths,partial,cancelled:4});
  }catch(e){
    console.error(width,lang,errors,(await el('errors').innerText()).slice(0,350));
    throw e;
  }finally{await p.close();}
}
