import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {preview} from 'vite';
import {chromium,webkit} from 'playwright';
import {paceDownload} from './download-pacing.mjs';

const engine=process.env.RAIL_BROWSER??'chrome';
const out='artifacts/pre-p3/'+engine+'/';
await mkdir(out,{recursive:true});
const port=engine==='webkit'?4376:4375;
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
let browser,p;
const log=[];
try {
  browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
  p=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
  p.setDefaultTimeout(14000);
  p.on('pageerror',e=>{log.push(e);console.error(String(e));});
  p.on('dialog',d=>d.accept());
  const loc=id=>p.locator('#'+id);
  const ready=()=>p.waitForSelector('#download:enabled');
  const get=async id=>{
    await paceDownload(engine);
    const started=p.waitForEvent('download');
    await loc(id).click();
    return readFile(await (await started).path());
  };
  const shot=async name=>loc('viewport').screenshot({path:out+name+'.png',animations:'disabled'});
  await p.goto('http://127.0.0.1:'+port+'/picatinny/es/');
  await ready();
  assert.equal(await loc('variant').inputValue(),'axial');
  assert.match(await loc('downloadContents').innerText(),/× 0/);
  const stl=await get('download');
  const opaque=await shot('solid');
  await loc('edgesOnly').check();
  await p.waitForTimeout(300);
  assert(await loc('edges').isDisabled());
  assert(!(await shot('edges')).equals(opaque));
  assert(stl.equals(await get('download')));
  await loc('new-style').selectOption('countersink');
  await loc('addFixing').click();
  await ready();
  assert.match(await loc('appliedSummary').innerText(),/Avellanados/);
  assert.match(await loc('downloadContents').innerText(),/× 1/);
  assert(!(await get('download')).equals(stl));
  console.log('Edge toggle preserves STL, central countersink changes it');
  await loc('fresh').click();
  await loc('tubeEnabled').check();
  await loc('tubeDiameter').fill('120');
  await loc('tubeBand').check();
  await loc('tubeLoops').check();
  await ready();
  assert.equal(await p.locator('.part-row').count(),2);
  assert(await loc('tubeAuto').isChecked());
  await shot('tube');
  await loc('tubeDiameter').fill('15');
  await ready();
  assert.equal(await loc('tubeChord').inputValue(),'12');
  await loc('fresh').click();
  await p.setViewportSize({width:320,height:844});
  await loc('clampTab').click();
  const bounds=await loc('addClamp').boundingBox();
  assert(bounds.y>=0 && bounds.y+bounds.height<=844);
  await p.setViewportSize({width:1440,height:1000});
  await loc('addClamp').click();
  await loc('clampLength').fill('45');
  await loc('boltCount').selectOption('3');
  await ready();
  await loc('boltEdit').click();
  await loc('boltX1').fill('1');
  await p.waitForSelector('#boltX1[aria-invalid=true]');
  assert(await loc('download').isDisabled());
  await p.locator('#errors button').first().click();
  assert.equal(await p.evaluate(()=>document.activeElement.id),'boltX1');
  await loc('boltReset').click();
  await ready();
  await loc('appendage').selectOption('hook');
  await ready();
  await loc('appendage').selectOption('bracket');
  await ready();
  await loc('appendage').selectOption('hook');
  await ready();
  const saved=JSON.parse(await get('save'));
  assert.equal(saved.schema,23);
  await loc('sectionView').click();
  await shot('section');
  await loc('edgesOnly').uncheck();
  await shot('section-solid');
  console.log('Combined tube, clamp, manual error, regeneration, attachment, section, v23');
  for(const lang of ['en','es']) {
    await loc('lang').selectOption(lang);
    for(const width of [320,390,1440]) {
      await p.setViewportSize({width,height:950});
      for(const tab of ['rail','clamp','aux']){
        await loc(tab+'Tab').click();
        const actual=await p.evaluate(()=>document.documentElement.scrollWidth);
        assert(actual<=width,lang+' '+tab+' '+width+' → '+actual);
        if(tab==='clamp'&&lang==='es') {
          await p.screenshot({path:out+'navigation-'+width+'.png'});
          if(width<800) {
            await loc('jumpSection').selectOption('0');
            assert.equal(await p.evaluate(()=>document.activeElement.tagName),'FIELDSET');
          } else await p.locator('#jump button').first().click();
          await p.screenshot({path:out+'editor-'+width+'.png'});
          await p.locator('#jump button').last().click();
          if(width<800) await loc('goEdit').click();
        }
      }
    }
  }
  assert.deepEqual(log,[]);
  console.log(engine,browser.version(),'ES/EN × 320/390/1440 passed');
} catch(e){
  if(p) console.log((await p.locator('#errors').textContent({timeout:1000}).catch(()=>''))?.slice(0,480));
  throw e;
} finally {
  await browser?.close();
  await server.close();
}
