// Stress the portable size budget without shipping provisional catalogue data.
import assert from 'node:assert/strict';
import { byteLimit, newDesign, serializeDesign } from '../../src/project.js';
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
for (const part of [design.rail,design.clamp]) part.blocks = kinds.map(k=>edited(createBlock(k)));
const text = serializeDesign(withStop(withStop(design,'left',true),'right',true));
const data = JSON.parse(text);
assert.equal(data.schema,6);
assert(Buffer.byteLength(text)<=byteLimit);
// The expanded object is a sizing fixture and intentionally not a valid project.
const report = [];
for (let added=0;added<=3;added++) {
  if (added) for (const part of [data.support.rail,data.support.clamp])
    part.blocks.push(edited({kind:'synthetic-'+added,count:8,angle:90,span:mm}));
  const size = spaces=>Buffer.byteLength(JSON.stringify(data,null,spaces)+'\n');
  report.push({extraGroupsPerPart:added,formatted:size(2),compact:size(0)});
}
console.table(report);
assert(report.at(-1).formatted>byteLimit);
assert(report.at(-1).compact<=byteLimit);
