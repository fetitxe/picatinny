// P2-A. Isolate Playwright file transport from the app and from conversion.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile, utimes, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { webkit } from 'playwright';
const folder=resolve('artifacts/p2-0');
await mkdir(folder,{recursive:true});
const source=resolve('public/example-project.json');
const bytes=await readFile(source);
const results=[];
const browser=await webkit.launch();
try {
  const page=await browser.newPage();
  await page.setContent('<input id="f" type="file">');
  const times=[0,125,499,500,875];
  for (const ms of times) {
    const path=resolve(folder,'probe-'+ms+'.json');
    await writeFile(path,bytes);
    const instant=new Date(1700000000000+ms);
    await utimes(path,instant,instant);
    for(const mode of ['file','reset','buffer']) {
      const row={mode,ms,actual:(await stat(path)).mtimeMs,read:0,errors:[]};
      for(let j=0;j<4;j++) {
        await page.setInputFiles('#f',mode==='buffer'?{buffer:bytes,name:'same.json',mimeType:'application/json'}:path);
        const result=await page.locator('#f').evaluate(async(input,mode)=>{
          const file=input.files[0];
          if (mode==='reset') input.value='';
          try {return {text:await file.text()};}
          catch(e){return {name:e.name,message:e.message};}
        },mode);
        if(result.text!==undefined) {
          assert.equal(result.text,bytes.toString());
          row.read++;
        } else row.errors.push(result);
      }
      results.push(row);
      console.log(mode,ms,row.read,row.errors[0]?.name||'');
    }
  }
  await writeFile(resolve(folder,'webkit.json'),JSON.stringify(results,null,2)+'\n');
  assert(results.filter(r=>r.mode==='buffer').every(r=>r.read===4));
} finally { await browser.close(); }
