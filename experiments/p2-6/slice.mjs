import {chromium} from 'playwright';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const engine=fs.readFileSync('artifacts/stage2/tmp/kiri-engine.js'),worker=fs.readFileSync('artifacts/p2-6/kiri-worker.js');
const dir='artifacts/p2-6/relief/';
for(const [data,hash] of [[engine,'98fbe23d9a39a668e0c667aefb9c2224df6da0c10ce2c8b32c546a971f03fd5a'],[worker,'f4244ef5a77aca962bc27c1100352f7bb6819062f83d6124fc19443ed761a78a']])
  assert.equal(createHash('sha256').update(data).digest('hex'),hash);
const results=[];
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.stl'))) {
 const page=await browser.newPage({serviceWorkers:'block'}),base='http://127.0.0.1:4198/';
 await page.context().route('**/*',r=>{
 const u=r.request().url();
 if(u===base)return r.fulfill({contentType:'text/html',body:'<meta charset=utf-8>'});
 if(u===base+'engine.js'||u===base+'worker.js')return r.fulfill({contentType:'text/javascript',body:u===base+'engine.js'?engine:worker});
 return r.abort()});

 await page.goto(base);
 const a=await page.evaluate(async data=>{
 const {newEngine}=await import('./engine.js');
 const s=newEngine({workURL:'/worker.js'}).setController({threaded:false}).setProcess({sliceHeight:.2,firstSliceHeight:.2,sliceFillSparse:.2,sliceShells:3,sliceTopLayers:4,sliceBottomLayers:4,sliceSupportEnable:true,sliceSupportDensity:.2,outputBrimCount:0});
 let report;
 s.setListener(v=>{if(v.export?.done)report=v.export.done;if(v.slice?.error)console.error(v.slice.error)});
 await s.parse(Uint8Array.from(data).buffer);
 s.setTopOffset(0);
 await s.slice();console.log('sliced');await s.prepare();console.log('done');const text=await s.export();return {version:text.split('\n')[0].trim(),filament:report.distance,seconds:report.time,extruder:report.settings.device.extruders[0]};
 },[...fs.readFileSync(dir+file)]);
 assert(a.filament>0&&a.seconds>0&&a.version.includes('4.7.4'));
 results.push({file,...a});
 await page.context().close();
 }
 fs.writeFileSync(dir+'slice.json',JSON.stringify(results,null,2));
 for(let i=0;i<4;i++) for(const mode of ['plain','cut']){
   const parts=results.filter(p=>p.file.startsWith(i+'_'+mode+'_'));
   assert.equal(parts.length,2+i%2);
   console.log(i,mode,...['filament','seconds'].map(k=>parts.reduce((n,p)=>n+p[k],0)));
 }
}finally{await browser.close()}
