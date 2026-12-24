// P2-I. The lid takes the seventh slot instead of a third Clamp body.
import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import init from 'manifold-3d';
import { guide } from './hook-cases.mjs';
import { references } from './step-cases.mjs';
import { parseDesign,serializeDesign } from '../src/project.js';
import { resolveDesign } from '../src/assembly.js';
import { generateDesign } from '../src/assembly-geometry.js';

const out='artifacts/p1-11/seven';
await mkdir(out,{recursive:true});
const original=parseDesign(await readFile('public/example-complete.json','utf8'));
const design={...original,clamp:guide({lid:true})};
const result=resolveDesign(design);
assert.deepEqual(result.errors,[]);
const expected=['rail','tube_bridge','clamp_a','clamp_b','hook_lid','stop_left','stop_right'];
assert.deepEqual(result.inventory.parts.map(p=>p.id),expected);
const wasm=await init();
wasm.setup();
const refs=references(design,generateDesign(wasm,design));
await writeFile(out+'/refs.json',JSON.stringify(refs,null,2));
await writeFile(out+'/project.json',serializeDesign(design));
const server=await preview({preview:{host:'127.0.0.1',port:4378,strictPort:true}});
let browser;
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage();
  page.setDefaultTimeout(75000);
  await page.goto('http://127.0.0.1:4378/picatinny/');
  await page.waitForSelector('#download:enabled');
  await page.setInputFiles('#file',out+'/project.json');
  await page.waitForSelector('#fileNotice.good');
  await page.waitForSelector('#download:enabled');
  assert.equal(await page.locator('.part-row').count(),7);
  for (const ext of ['stl','step']) {
    await page.selectOption('#cadFormat',ext);
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#download')]);
    assert.equal(download.suggestedFilename(),'picatinny_assembly'+(ext==='step'?'_step':'')+'_mm.zip');
    await download.saveAs(out+'/'+ext+'.zip');
  }
  console.log(browser.version(),expected);
} finally {
  await browser?.close();
  await server.close();
}
