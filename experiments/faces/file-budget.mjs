// Compare the largest edited P1-F and P1-G inventories without any meshes.
import assert from 'node:assert/strict';
import { faceKinds } from '../../src/face-catalog.js';
import { byteLimit, newDesign, parseDesign, serializeDesign } from '../../src/project.js';
import { defaultClamp } from '../../src/assembly.js';
import { createBlock, kinds } from '../../src/fixing-catalog.js';
import { defaultLugs } from '../../src/lugs.js';
import { withStop } from '../../src/auxiliary.js';

const mm = '-999999.9999';
const edited = b=>({...b,mode:'manual',items:Array.from({length:16},(_,i)=>
  ({id:'u'+(i+1),x:mm,y:mm,angle:0,removed:i>1}))});
const lugs = defaultLugs();
for (const row of Object.values(lugs))
  Object.assign(row,{count:4,span:mm,reach:mm,centers:[mm,mm,mm,mm]});
const design = {...newDesign(),clamp:{...defaultClamp(),adjustment:null}};
Object.assign(design.rail,{base:'lugs',lugs});
for (const schema of [6,7]) {
  const keys = schema===6 ? kinds : [...kinds,...faceKinds];
  for (const part of [design.rail,design.clamp]) part.blocks = keys.map(k=>edited(createBlock(k)));
  const full = withStop(withStop(design,'left',true),'right',true);
  const text = serializeDesign(full);
  const data = JSON.parse(text);
  assert.equal(data.schema,schema);
  assert.deepEqual(parseDesign(text),full);
  const formatted = Buffer.byteLength(JSON.stringify(data,null,2)+'\n');
  const bytes = Buffer.byteLength(text);
  assert(bytes<=byteLimit);
  if (schema===7) assert(formatted>byteLimit);
  console.log({schema,groups:keys.length*2,formatted,bytes});
}
