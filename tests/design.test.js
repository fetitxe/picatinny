import test from 'node:test';
import assert from 'node:assert/strict';
import { blank } from '../src/rail.js';
import { readFileSync } from 'node:fs';
import { addBlock, changeItem } from '../src/fixings.js';
import { serializeDesign, parseDesign, readDesign, canSaveDesign, byteLimit } from '../src/project.js';

const clamp = {clampLength:'24',clampWidth:'35',clampHeight:'18',split:'-1.3125'};
test('AC-12 rail examples keep their settings, including inactive fields',()=>{
  for (const example of ['rail','fixings']) {
    const file = readFileSync(new URL('../public/example-'+example+'.json',import.meta.url),'utf8');
    const recovered = parseDesign(file);
    assert.ok(!recovered.clamp);
    const saved = JSON.parse(serializeDesign(recovered));
    assert.equal(saved.schema,13);
    assert.deepEqual(saved,JSON.parse(file));
  }
});
test('AC-12 v13 keeps both valid data and representable conflicts in either component',()=>{
  const expanded = { ...blank(),base:'expanded',width:'50' };
  const rail = changeItem(addBlock(expanded,'ties'),'ties','p1',{x:'200',angle:90});
  for (const design of [{clamp},{clamp,rail:blank()},{rail,clamp:{...clamp,split:'-100'}}]) {
    const text = serializeDesign(design);
    assert.equal(JSON.parse(text).schema,13);
    assert.ok(Buffer.byteLength(text)<byteLimit);
    const copy = parseDesign(text);
    assert.deepEqual(copy,design);
    copy.clamp.split = '0';
    assert.notEqual(design.clamp.split,'0');
    assert.equal(serializeDesign(design),text);
  }
  assert.equal(parseDesign(serializeDesign({clamp:{...clamp,split:'-1,3125'}})).clamp.split,'-1.3125');
  for (const split of ['','-','0.00001','1e2','NaN']) assert.equal(canSaveDesign({clamp:{...clamp,split}}),false);
});
test('AC-01/12 reject empty, duplicated, misplaced or unsupported components before replacing work',async()=>{
  assert.equal(canSaveDesign({}),false);
  const valid = serializeDesign({clamp,rail:addBlock(blank(),'ties')});
  for (const mutate of [f=>{delete f.clamp;delete f.rail;},f=>delete f.rail.finish,f=>f.clamp=[clamp,clamp],
    f=>f.rail=[blank(),blank()],f=>f.clamp.split=0,f=>f.clamp.extra=true,f=>f.mount=100,
    f=>f.rail.blocks.push(f.rail.blocks[0]),f=>f.schema=4,f=>f.reference='unknown',f=>f.rules='other',
    f=>f.catalog='unknown',f=>f.unit='cm',f=>f.product='other']) {
    const f = JSON.parse(valid);
    mutate(f);
    assert.throws(()=>parseDesign(JSON.stringify(f)),/invalidFile|version|foreign/);
  }
  await assert.rejects(readDesign({size:byteLimit+1,text:()=>assert.fail()}),/tooLarge/);
});
