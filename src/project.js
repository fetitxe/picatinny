import validate from './generated/validate1.js';
import validateBlocks from './generated/validate2.js';
import validateAssembly from './generated/validate3.js';
import { normalize, ticks } from './rail.js';
import { pattern, requested } from './fixing-catalog.js';
import { revision, toMM } from './reference.js';

export const byteLimit = 16384;
const header = Object.freeze({ product: 'alpha-tactical.picatinny', schema: 1,
  reference: revision, rules: 'rail-1', catalog: 'bare-1', unit: 'mm' });

const withFixings = { ...header,schema:2,rules:'rail-2',catalog:'fixings-1' };
const assembly = { ...header,schema:3,rules:'assembly-1',catalog:'civil-1' };

// Automatic anchors are retained to keep independent groups stationary.
// Check identity, inventory and pattern invariants, then recheck geometry at use.
function consistent(blocks) {
  if (new Set(blocks.map(b=>b.kind)).size!==blocks.length) return false;
  return blocks.every(b=>{
    if (new Set(b.items.map(i=>i.id)).size!==b.items.length) return false;
    if (b.kind!=='ties' && b.items.some(i=>i.angle!==0)) return false;
    if (b.mode==='manual') return b.items.length>0;
    if (b.items.length===0) return true;
    if (b.items.length!==requested(b)) return false;
    return b.items.every((item,index)=>{
      if (item.id!=='p'+(index+1) || item.removed) return false;
      if (b.kind==='ties') return item.angle===b.angle;
      if (b.kind!=='amps') return true;
      const [x,y] = pattern(b.angle)[index];
      return Number(item.x)===x && Number(item.y)===y;
    });
  });
}

function decimal(value) {
  const n = ticks(value);
  return n===null ? null : String(toMM(n));
}
function canonical(blocks) {
  return blocks.map(b=>({...b,
    ...(b.kind==='ties'?{span:decimal(b.span),gap:decimal(b.gap)}:{}),
    items:b.items.map(i=>({...i,x:decimal(i.x),y:decimal(i.y)})),
  }));
}
function definition({blocks,...rail}) {
  const body = normalize(rail);
  if (!blocks) {
    const data = { ...header,rail:body };
    return validate(data) ? data : null;
  }
  const data = { ...withFixings,rail:body,blocks:canonical(blocks) };
  return validateBlocks(data) && consistent(data.blocks) ? data : null;
}
export const canSerialize = draft => definition(draft)!==null;

export function serialize(draft) {
  const data = definition(draft);
  if (!data) throw new Error('incomplete');
  return JSON.stringify(data,null,2)+'\n';
}

function decode(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > byteLimit) throw new Error('tooLarge');
  let file;
  try { file = JSON.parse(text); } catch { throw new Error('syntax'); }
  if (file?.product !== header.product) throw new Error('foreign');
  return file;
}
function readRail(file) {
  const v2 = file.schema===2;
  const expected = v2 ? withFixings : header;
  if (['schema','reference','rules','catalog'].some(k => file[k] !== expected[k])) throw new Error('version');
  if (!v2) {
    if (!validate(file)) throw new Error('invalidFile');
    return normalize(file.rail);
  }
  if (!validateBlocks(file) || !consistent(file.blocks)) throw new Error('invalidFile');
  return {...normalize(file.rail),blocks:canonical(file.blocks)};
}

export const parseProject = text=>readRail(decode(text));
export async function readProject(file) {
  if (file.size > byteLimit) throw new Error('tooLarge');
  return parseProject(await file.text());
}

function normalizeClamp(clamp) {
  return Object.fromEntries(Object.entries(clamp).map(([k,v])=>[k,decimal(v)]));
}
function designFile({rail,clamp}) {
  if (!clamp) return rail ? definition(rail) : null;
  const data = {...assembly,clamp:normalizeClamp(clamp)};
  if (rail) {
    const saved = definition(rail);
    if (!saved) return null;
    data.rail = saved.rail;
    if (saved.blocks) data.blocks = saved.blocks;
  }
  return validateAssembly(data) ? data : null;
}
export const canSaveDesign = design=>designFile(design)!==null;
export function serializeDesign(design) {
  const data = designFile(design);
  if (!data) throw new Error('incomplete');
  return JSON.stringify(data,null,2)+'\n';
}
export function parseDesign(text) {
  const file = decode(text);
  if (file.schema!==3) return {rail:readRail(file)};
  if (['reference','rules','catalog'].some(k=>file[k]!==assembly[k])) throw new Error('version');
  if (!validateAssembly(file) || (file.blocks && !consistent(file.blocks))) throw new Error('invalidFile');
  const design = {clamp:normalizeClamp(file.clamp)};
  if (file.rail) {
    design.rail = normalize(file.rail);
    if (file.blocks) design.rail.blocks = canonical(file.blocks);
  }
  return design;
}
export async function readDesign(file) {
  if (file.size>byteLimit) throw new Error('tooLarge');
  return parseDesign(await file.text());
}
