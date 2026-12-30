import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFile,mkdir,writeFile,mkdtemp} from 'node:fs/promises';
import {preview} from 'vite';
import {chromium,webkit} from 'playwright';
import {paceDownload} from './download-pacing.mjs';
import {parseDesign} from '../src/project.js';
import {resolveDesign} from '../src/assembly.js';
import {labels} from '../src/rail-strings.js';
import {stepTarget} from '../src/step-shapes.js';
import {build} from '../artifacts/p3-2/reader/node_modules/esbuild/lib/main.js';

const reader=(await build({stdin:{contents:"import {virtual} from '@guidepup/virtual-screen-reader';window.reader=virtual",
  resolveDir:'artifacts/p3-2/reader'},bundle:true,write:false,define:{'process.env.NODE_ENV':'"production"'}})).outputFiles[0].text;
const engine=process.env.RAIL_BROWSER??'chrome', port=engine==='webkit'?4442:4441;
const url='http://127.0.0.1:'+port+'/picatinny/';
const output=process.env.P32_OUT??'artifacts/p3-2';
const root=output+'/'+engine+'/';
const errors=[],results=[],models=[];
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
let browser;
try {
  await mkdir(root,{recursive:true});
  browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader']});
  for(const [width,lang] of [[1440,'es'],[320,'en'],[390,'es'],[1440,'en'],[320,'es'],[390,'en'],[720,'es'],[720,'en']]){
    if(process.env.PROFILE && width+lang!==process.env.PROFILE) continue;
    await run(width,lang);
  }
  assert.deepEqual(errors,[]);
  if(!process.env.PROFILE) await writeFile(root+'report.json',JSON.stringify({engine,version:browser.version(),errors,results,models},null,2));
}finally{await browser?.close();await server.close();}

async function run(width,lang){
  const touch=width<500, zoom=width===720, full=width===1440, files=full && lang==='es';
  let profile;
  if(zoom && engine==='chrome'){
    const dir=await mkdtemp(resolve(output,'zoom-'));
    await mkdir(dir+'/Default');
    const level=Math.log(2)/Math.log(1.2);
    await writeFile(dir+'/Default/Preferences',JSON.stringify({partition:{default_zoom_level:{x:level}},profile:{default_zoom_level:level}}));
    profile=await chromium.launchPersistentContext(dir,{channel:'chrome',viewport:null,acceptDownloads:true,serviceWorkers:'block',
      args:['--window-size=1440,1000','--enable-unsafe-swiftshader']});
  }
  const p=profile?profile.pages()[0]:await browser.newPage({viewport:{width,height:touch?844:zoom?500:1000},deviceScaleFactor:zoom?2:1,hasTouch:touch,acceptDownloads:true,serviceWorkers:'block'});
  p.setDefaultTimeout(11000);
  const el=id=>p.locator('#'+id), t=key=>labels[lang][key];
  const act=id=>touch?el(id).tap():el(id).press('Enter');
  const ready=()=>p.waitForSelector('#download:enabled');
  const focus=async id=>assert.equal(await p.evaluate(()=>document.activeElement.id),id);
  const checkFit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const select=(id,val)=>el(id).selectOption(val);
  const summary=()=>el('downloadContents').innerText();
  const issue=p.locator('#errors button').first();
  const blocked=async()=>{await issue.waitFor();assert(await el('download').isDisabled());};
  const row={width,lang,touch,zoom,spoken:{},axe:[]};
  const listen=async(id,piece)=>{
    if(!full) return;
    const phrases=await el(id).evaluate(async node=>{
      const v=window.reader;
      await v.start({container:node});
      try{
        // A virtual cursor can wrap around a container. Stop after one pass.
        const first=await v.lastSpokenPhrase();
        for(let i=0;i<50;i++) {
          await v.next();
          const phrase=await v.lastSpokenPhrase();
          if(v.activeNode===node || !v.activeNode || phrase===first || phrase==='end of document') break;
        }
        return await v.spokenPhraseLog();
      }finally{await v.stop();}
    });
    row.spoken[id]=phrases;
    assert(phrases.join(' ').includes(piece),id+': '+phrases.join(' ').slice(0,350));
    if(id==='clampFields') assert(phrases.some(s=>s.includes('textbox') && s.includes(piece) && s.includes('invalid')));
    if(id==='proposalBar') assert(phrases.some(s=>s.includes('button') && s.includes(t('cancelPreview')) && s.includes(piece)));
  };
  const audit=async selectors=>{
    if(!full) return;
    const issues=await p.evaluate(async include=>{
      const r=await window.axe.run({include:include.map(s=>[s])},{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});
      return r.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]);
    },selectors);
    if(issues.length) console.log('axe',JSON.stringify(issues).slice(0,480));
    row.axe.push(...issues);
  };
  p.on('dialog',d=>d.accept());
  p.on('pageerror',e=>errors.push(String(e)));
  await p.context().route('**/*',r=>{
    const req=r.request();
    if(req.url().startsWith('blob:') || (req.method()==='GET' && req.url().startsWith(url) && !/[?#]/.test(req.url()))) return r.continue();
    errors.push(req.url());return r.abort();
  });
  const load=async path=>{
    await el('file').setInputFiles({name:'case.json',mimeType:'application/json',buffer:await readFile(path)});
    await p.waitForSelector('#fileNotice.good');
    await ready();
  };
  const get=async (id='save')=>{
    await paceDownload(engine);
    const [download]=await Promise.all([p.waitForEvent('download'),el(id).click()]);
    return readFile(await download.path());
  };
  async function compare(name){
    if(!files) return;
    const bytes=await get();
    const r=resolveDesign(parseDesign(bytes.toString()));
    assert.deepEqual(r.errors,[]);
    const ext=r.inventory.parts.length>1?'zip':null;
    await writeFile(root+name+'.json',bytes);
    for(const format of ['stl','step']){
      await select('cadFormat',format);
      await writeFile(root+name+'-'+format+'.'+(ext??format),await get('download'));
      if(name==='center'){
        await writeFile(root+'part.'+format,await get('stl-clamp_center'));
        await writeFile(root+'clamp-'+format+'.zip',await get('clampZip'));
      }
    }
    await select('cadFormat','stl');
    models.push({name,parts:r.inventory.parts.map(entry=>({id:entry.id,...stepTarget(r,entry)}))});
  }
  try{
    await p.goto(url);await ready();
    row.viewport=await p.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio]);
    if(zoom) assert(row.viewport[0]<=720 && row.viewport[2]===2);
    await select('lang',lang);
    if(full){
      await p.addScriptTag({content:reader});
      await p.addScriptTag({path:'artifacts/p3-2/reader/node_modules/axe-core/axe.min.js'});
    }
    const original=await get();
    const base=key=>p.locator('[name=base][value="'+key+'"]').check();
    await select('variant','holes');
    assert(await el('addFixing').isDisabled());
    await act('alternatives');
    assert((await el('option-0').innerText()).includes(t('axialLine')));
    await audit(['#options','#downloadContents','#download']);
    if(!touch){
      await p.keyboard.press('Tab');await focus('option-0');
      await p.keyboard.press('Enter');
    }else await act('option-0');
    await focus('variant');
    assert.equal(await el('new-style').inputValue(),'holes');
    assert(original.equals(await get()));
    await act('restoreProposal');
    assert.equal(await el('variant').inputValue(),'holes');
    await base('expanded');
    await el('width').fill('60');await ready();
    assert(await el('addFixing').isEnabled());
    await base('minimal');await ready();
    assert.equal(await el('variant').inputValue(),'holes');
    assert(await el('addFixing').isDisabled());
    await act('alternatives');await act('option-0');
    const before=await get();
    const stl=files?await get('download'):null;
    for(const style of ['holes','countersink']){
      await select('new-style',style);await select('new-count','2');
      assert((await summary()).includes(t('bare')));
      await act('previewFixing');await p.waitForSelector('#commitPreview:enabled');
      await focus('cancelPreview');
      assert((await el('trialSummary').innerText()).includes(t(style)));
      assert((await summary()).includes(t('previewOnly')));
      assert(await el('download').isDisabled() && await el('save').isDisabled());
      await checkFit();
      if(style==='holes'){
        await listen('proposalBar',t('holes'));
        await audit(['#proposalBar']);
        if(touch) await act('cancelPreview');else await p.keyboard.press('Escape');
        await ready();await focus('previewFixing');
        assert(before.equals(await get()));
        if(files) assert(stl.equals(await get('download')));
        await act('previewFixing');await p.waitForSelector('#commitPreview:enabled');
      }
      if(!touch){
        await p.keyboard.press('Tab');await focus('commitPreview');
        await p.keyboard.press('Enter');
      }else await act('commitPreview');
      await ready();await focus('axial-metric');
      const text=await summary();
      assert(text.includes(t(style)) && text.includes('M4 × 2') && text.includes(t('axialLine')),text);
      const r=resolveDesign(parseDesign((await get()).toString()));
      assert.deepEqual(r.spec.cuts.map(c=>[c.style,c.x,c.y]),[[-25.019],[25.019]].map(([x])=>[style,x,0]));
      await compare(style);
      if(style==='holes'){
        await act('axial-remove');await ready();
      }else{
        await listen('downloadContents',t(style));
        row.applied=text;
      }
    }
    await act('fresh');await ready();
    await select('right','stop');
    await el('rightRise').fill('1,');
    await select('right','none');await blocked();
    const consult=async(field,raw,value)=>{
      const open=()=>touch?issue.tap():issue.press('Enter');
      await open();await focus('storedValue');
      assert.equal(await el('storedValue').inputValue(),raw);
      assert(await el('inactiveMeasure').isVisible());
      await checkFit();
      if(field==='rightRise'){
        await audit(['#inactiveMeasure']);
        await listen('inactiveMeasure',t('inactiveValue'));
      }
      if(touch) await act('cancelStored');else await p.keyboard.press('Escape');
      assert.equal(await issue.evaluate(b=>b===document.activeElement),true);
      await open();await focus('storedValue');
      assert.equal(await el('storedValue').inputValue(),raw);
      await act('saveStored');
      assert.equal(await el('storedValue').getAttribute('aria-invalid'),'true');
      await el('storedValue').fill(value);
      await act('saveStored');await ready();
      assert.equal(await el('right').inputValue(),'none');
      assert(await p.locator('[name=base][value=minimal]').isChecked());
      const saved=JSON.parse(await get()).rail;
      assert.equal(saved[field],value);
      assert.equal(saved.right,'none');assert.equal(saved.base,'minimal');
    };
    await consult('rightRise',lang==='es'?'1,':'1.','4');
    await base('expanded');await el('width').fill('');await base('minimal');await blocked();
    await consult('width','','31');
    if(full){
      await base('expanded');await el('independent').check();
      await el('negative').fill('');await el('independent').uncheck();
      await base('minimal');await blocked();
      await consult('negative','','5');
    }
    await load('docs/p3-0/ajuste.json');
    await act('clampTab');await el('clampHeight').fill('16');await blocked();
    const conflict=await get();
    await act('railTab');
    if(touch) await issue.tap();else await issue.press('Enter');
    await focus('clampHeight');
    assert.equal(await el('clampHeight').getAttribute('aria-errormessage'),'issue-clampHeight');
    assert((await el('clampHeight').getAttribute('aria-describedby')).includes('issue-clampHeight'));
    await listen('clampFields',await el('issue-clampHeight').innerText());
    await audit(['#clampFields','#errors']);
    assert(conflict.equals(await get()));
    await el('clampHeight').fill('18');await ready();
    assert.equal(await el('clampHeight').getAttribute('aria-describedby'),null);
    await load('docs/ejemplo-p2-6.json');
    await act('isolate-clamp_center');
    const total=await summary(), cut=t('inserts')+' · M3 × 2';
    assert(total.includes(t('allParts')) && total.includes('(4)') && total.includes(cut));
    assert((await el('contents-clamp_center').innerText()).includes(cut));
    assert(!(await el('contents-clamp_left').textContent()).includes(cut));
    await audit(['#parts','#clampZip','#download']);
    await checkFit();
    await compare('center');
    if(full) await p.screenshot({path:root+'center-'+lang+'.png'});
    await act('showAll');assert.equal(await summary(),total);
    assert.deepEqual(errors,[]);
    assert.deepEqual(row.axe,[]);
    results.push(row);console.log(engine,width,lang,'OK');
  }catch(e){
    console.log(width,lang,errors,await p.evaluate(()=>[document.activeElement.id,document.querySelector('#errors').innerText.slice(0,110)]));
    await p.screenshot({path:root+'failure.png'});
    throw e;
  }finally{if(profile) await profile.close();else await p.close();}
}
