import validate from './generated/validate1.js';
import validateBlocks from './generated/validate2.js';
import validateAssembly from './generated/validate3.js';
import validateCurrent from './generated/validate4.js';
import validateTube from './generated/validateTube.js';
import validateTripart from './generated/validateTripart.js';
import validateZones from './generated/validateZones.js';
import { consistentTargets } from './tripart.js';
import validateFaces from './generated/validateFaces.js';
import { hasFaces, isFace } from './face-catalog.js';
import { hasFinish, currentSupport } from './operations.js';
import { defaultClamp } from './assembly.js';
import { validRequests } from './auxiliary.js';
import { validLugs, lugSides } from './lugs.js';
import { blank, normalize, ticks } from './rail.js';
import { pattern, requested, rotates, isBand, classicKinds } from './fixing-catalog.js';
import { revision, toMM } from './reference.js';

export const byteLimit = 65536;
const header = Object.freeze({ product: 'alpha-tactical.picatinny', schema: 1,
  reference: revision, rules: 'rail-1', catalog: 'bare-1', unit: 'mm' });

const withFixings = { ...header,schema:2,rules:'rail-2',catalog:'fixings-1' };
const assembly = { ...header,schema:3,rules:'assembly-1',catalog:'civil-1' };
const latest = { ...header,schema:4,rules:'supports-1',catalog:'civil-2' };
const withAux = { ...header,schema:5,rules:'auxiliaries-1',catalog:'civil-3' };
const withLugs = { ...header,schema:6,rules:'lugs-1',catalog:'civil-4' };
const withTube = { ...header,schema:8,rules:'tube-1',catalog:'civil-6' };
const withTripart = { ...header,schema:9,rules:'tripart-1',catalog:'civil-7' };
const withZones = { ...header,schema:10,rules:'zones-1',catalog:'civil-8' };
const withControl = { ...header,schema:11,rules:'controls-1',catalog:'civil-9' };
const validControl = key=>key==='knob' || key==='cam';
const withFaces = { ...header,schema:7,rules:'faces-1',catalog:'civil-5' };

export const newDesign = ()=>({rail:currentSupport(blank())});
export const duplicateDesign = design=>structuredClone(design);
export const restoreDefaults = design=>({
  ...(design.rail?newDesign():{}),
  ...(design.clamp?{clamp:currentSupport(defaultClamp())}:{}),
  ...(design.auxiliaries?{auxiliaries:structuredClone(design.auxiliaries)}:{}),
});

// Automatic anchors are retained to keep independent groups stationary.
// Check identity, inventory and pattern invariants, then recheck geometry at use.
function consistent(blocks) {
  if (new Set(blocks.map(b=>b.kind)).size!==blocks.length) return false;
  return blocks.every(b=>{
    if (new Set(b.items.map(i=>i.id)).size!==b.items.length) return false;
    if (!rotates(b.kind) && b.items.some(i=>i.angle!==0)) return false;
    if (b.mode==='manual') return b.items.length>0;
    if (b.items.length===0) return true;
    if (b.items.length!==requested(b)) return false;
    return b.items.every((item,index)=>{
      if (item.id!=='p'+(index+1) || item.removed) return false;
      if (rotates(b.kind)) return item.angle===b.angle;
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
    ...(isBand(b.kind)?{span:decimal(b.span),gap:decimal(b.gap)}:{}),
    ...(b.kind==='tape'?{span:decimal(b.span)}:{}),
    ...(b.kind==='slots'?{travel:decimal(b.travel)}:{}),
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
// Use the reader's UTF-8 limit for both save eligibility and the actual bytes.
function printable(data) {
  if (!data) return null;
  const encoder = new TextEncoder();
  const text = JSON.stringify(data,null,2)+'\n';
  if (encoder.encode(text).length<=byteLimit) return text;
  if (![7,8,9,10,11].includes(data.schema)) return null;
  const compact = JSON.stringify(data)+'\n';
  return encoder.encode(compact).length<=byteLimit ? compact : null;
}
export const canSerialize = draft => printable(definition(draft))!==null;

export function serialize(draft) {
  const text = printable(definition(draft));
  if (!text) throw new Error('incomplete');
  return text;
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
function currentFile({rail,clamp}) {
  const file = {...latest};
  for (const [part,draft] of Object.entries({rail,clamp})) {
    if (!draft) continue;
    const {blocks,adjustment,...body} = draft;
    const data = part==='rail' ? normalize(body) : normalizeClamp(body);
    if (!data) return null;
    if (hasFinish(draft)) {
      if (adjustment!==null && decimal(adjustment)===null) return null;
      data.adjustment = adjustment===null?null:decimal(adjustment);
    } else if (blocks && (part==='clamp'||blocks.some(b=>!classicKinds.includes(b.kind)))) return null;
    if (blocks) {
      data.blocks = canonical(blocks);
      if (!consistent(data.blocks)) return null;
    }
    file[part] = data;
  }
  return validateCurrent(file)?file:null;
}
function lugDefinition(lugs,reading=false) {
  if (!validLugs(lugs)) return null;
  const result = {};
  for (const side of lugSides) {
    const row = lugs[side];
    const values = [row.span,row.reach,...(row.centers??[])];
    if (values.some(value=>decimal(value)===null || (reading && !/^-?[0-9]{1,6}(\.[0-9]{1,4})?$/.test(value))))
      return null;
    result[side] = {...row,span:decimal(row.span),reach:decimal(row.reach),
      centers:row.centers===null?null:row.centers.map(decimal)};
  }
  return result;
}

// Store only the added groups, including their original indices. Order matters
// when recalculating automatic layouts. The underlying v1–v4 rules stay intact.
function faceFile(design) {
  const body = {...design}, faces = {};
  for (const part of ['rail','clamp']) {
    if (!body[part]?.blocks?.some(b=>isFace(b.kind))) continue;
    const {blocks,...rest} = body[part];
    const kept = blocks.filter(b=>!isFace(b.kind));
    body[part] = kept.length ? {...rest,blocks:kept} : rest;
    const groups = blocks.flatMap((b,index)=>isFace(b.kind)?[{index,...b}]:[]);
    if (groups.some(g=>!Array.isArray(g.items)) || !consistent(groups)) return null;
    faces[part] = canonical(groups);
  }
  if (!validateFaces(faces)) return null;
  const file = designFile(body);
  if (!file) return null;
  const {support=file,active,lugs,auxiliaries} = file;
  return {...withFaces,support,...(lugs?{active,lugs}:{}),...(auxiliaries?{auxiliaries}:{}),faces};
}

function readFaces(file) {
  if (['reference','rules','catalog'].some(k=>file[k]!==withFaces[k])) throw new Error('version');
  const {support,active,lugs,auxiliaries,faces,...meta} = file;
  if (Object.keys(meta).length!==Object.keys(withFaces).length || meta.unit!=='mm' ||
      ![1,2,3,4].includes(support?.schema) || !validateFaces(faces) ||
      (active===undefined)!==(lugs===undefined)) throw new Error('invalidFile');
  const aux = auxiliaries===undefined?{}:{auxiliaries};
  const original = lugs!==undefined ? {...withLugs,support,lugs,active,...aux} :
    auxiliaries!==undefined ? {...withAux,support,...aux} : support;
  const design = parseDesign(JSON.stringify(original));
  for (const [part,groups] of Object.entries(faces)) {
    if (!design[part] || !consistent(groups)) throw new Error('invalidFile');
    const blocks = design[part].blocks??[];
    let previous = -1;
    for (const {index,...b} of canonical(groups)) {
      if (index<=previous || index>blocks.length) throw new Error('invalidFile');
      blocks.splice(index,0,b);
      previous = index;
    }
    design[part].blocks = blocks;
  }
  return design;
}

function tubeDefinition(tube) {
  const clean = {...tube,diameter:decimal(tube.diameter),chord:decimal(tube.chord),x:decimal(tube.x)};
  return validateTube(clean) ? clean : null;
}

function readTube(file) {
  const {definition,tube,...meta} = file;
  if (['reference','rules','catalog'].some(k=>meta[k]!==withTube[k])) throw new Error('version');
  if (Object.keys(meta).length!==Object.keys(withTube).length || meta.unit!=='mm' ||
      ![1,2,3,4,5,6,7].includes(definition?.schema) || !validateTube(tube)) throw new Error('invalidFile');
  const body = parseDesign(JSON.stringify(definition));
  if (!body.rail) throw new Error('invalidFile');
  return {...body,rail:{...body.rail,tube:tubeDefinition(tube)}};
}

function zoneDefinition(row) {
  if (!row || typeof row.span!=='string' || (row.centers!==null &&
      (!Array.isArray(row.centers) || row.centers.some(x=>typeof x!=='string')))) return null;
  const clean = {...row,span:decimal(row.span),centers:row.centers?.map(decimal)??null};
  return validateZones(clean)?clean:null;
}

function designFile(design) {
  if (design.clamp && Object.hasOwn(design.clamp,'control')) {
    const {control,...clamp} = design.clamp;
    const definition = designFile({...design,clamp});
    return validControl(control) && definition ? {...withControl,definition,control} : null;
  }
  if (design.clamp && Object.hasOwn(design.clamp,'zones')) {
    const {zones,...clamp} = design.clamp;
    const clean = zoneDefinition(zones);
    const definition = designFile({...design,clamp});
    return clean && definition ? {...withZones,definition,zones:clean} : null;
  }
  if (design.clamp && Object.hasOwn(design.clamp,'tripart')) {
    const {tripart,...clamp} = design.clamp;
    if (!validateTripart(tripart) || !consistentTargets(clamp,tripart)) return null;
    const definition = designFile({...design,clamp});
    return definition ? {...withTripart,definition,tripart} : null;
  }
  if (design.rail && Object.hasOwn(design.rail,'tube')) {
    const {tube,...rail} = design.rail;
    if (!tube) return null;
    const clean = tubeDefinition(tube);
    const definition = designFile({...design,rail});
    return clean && definition ? {...withTube,definition,tube:clean} : null;
  }
  if (hasFaces(design)) return faceFile(design);
  if (design.rail && Object.hasOwn(design.rail,'lugs')) {
    const {rail,auxiliaries,...rest} = design;
    const {lugs,base,...body} = rail;
    const rows = lugDefinition(lugs), active = base==='lugs';
    const hasAux = Object.hasOwn(design,'auxiliaries');
    if (!rows || (hasAux && !validRequests(auxiliaries))) return null;
    // Keep the underlying rail rules, including the absence of a v4 finish.
    const support = designFile({...rest,rail:{...body,base:active?'minimal':base}});
    return support ? {...withLugs,support,active,lugs:rows,...(hasAux?{auxiliaries}:{})} : null;
  }
  if (Object.hasOwn(design,'auxiliaries')) {
    const {auxiliaries,...rest} = design;
    if (!validRequests(auxiliaries)) return null;
    const support = designFile(rest);
    return support ? {...withAux,support,auxiliaries} : null;
  }
  // Future fields must not be silently stripped by the v1–v4 writers.
  if (Object.keys(design).some(k=>k!=='rail' && k!=='clamp')) return null;
  const {rail,clamp} = design;
  if (clamp && !hasFinish(clamp) && Object.hasOwn(clamp,'blocks')) return null;
  if ([rail,clamp].some(d=>d && hasFinish(d))) return currentFile({rail,clamp});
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
export const canSaveDesign = design=>printable(designFile(design))!==null;
export function serializeDesign(design) {
  const text = printable(designFile(design));
  if (!text) throw new Error('incomplete');
  return text;
}
export function parseDesign(text) {
  const file = decode(text);
  if (file.schema===11) {
    const {definition,control,...meta} = file;
    if (['reference','rules','catalog'].some(k=>meta[k]!==withControl[k])) throw new Error('version');
    if (Object.keys(meta).length!==Object.keys(withControl).length || meta.unit!=='mm' ||
        ![3,4,5,6,7,8,9,10].includes(definition?.schema) || !validControl(control)) throw new Error('invalidFile');
    const body = parseDesign(JSON.stringify(definition));
    if (!body.clamp) throw new Error('invalidFile');
    return {...body,clamp:{...body.clamp,control}};
  }
  if (file.schema===10) {
    const {definition,zones,...meta} = file;
    if (['reference','rules','catalog'].some(k=>meta[k]!==withZones[k])) throw new Error('version');
    if (Object.keys(meta).length!==Object.keys(withZones).length || meta.unit!=='mm' ||
        ![3,4,5,6,7,8,9].includes(definition?.schema) || !validateZones(zones)) throw new Error('invalidFile');
    const body = parseDesign(JSON.stringify(definition));
    if (!body.clamp) throw new Error('invalidFile');
    return {...body,clamp:{...body.clamp,zones:zoneDefinition(zones)}};
  }
  if (file.schema===9) {
    const {definition,tripart,...meta} = file;
    if (['reference','rules','catalog'].some(k=>meta[k]!==withTripart[k])) throw new Error('version');
    if (Object.keys(meta).length!==Object.keys(withTripart).length || meta.unit!=='mm' ||
        ![3,4,5,6,7,8].includes(definition?.schema) || !validateTripart(tripart)) throw new Error('invalidFile');
    const body = parseDesign(JSON.stringify(definition));
    if (!body.clamp || !consistentTargets(body.clamp,tripart)) throw new Error('invalidFile');
    return {...body,clamp:{...body.clamp,tripart}};
  }
  if (file.schema===8) return readTube(file);
  if (file.schema===7) return readFaces(file);
  if (file.schema===6) {
    if (['reference','rules','catalog'].some(k=>file[k]!==withLugs[k])) throw new Error('version');
    const {support,active,lugs,auxiliaries,...meta} = file;
    const rows = lugDefinition(lugs,true);
    if (Object.keys(meta).length!==Object.keys(withLugs).length || meta.unit!==withLugs.unit ||
        typeof active!=='boolean' || !rows || ![1,2,3,4].includes(support?.schema) || !support.rail ||
        (active && support.rail.base!=='minimal') || (auxiliaries!==undefined && !validRequests(auxiliaries)))
      throw new Error('invalidFile');
    const design = parseDesign(JSON.stringify(support));
    return {...design,rail:{...design.rail,base:active?'lugs':design.rail.base,lugs:rows},
      ...(auxiliaries?{auxiliaries}:{})};
  }
  if (file.schema===5) {
    if (['reference','rules','catalog'].some(k=>file[k]!==withAux[k])) throw new Error('version');
    const {support,auxiliaries,...meta} = file;
    if (Object.keys(meta).length!==Object.keys(withAux).length || meta.unit!==withAux.unit ||
        ![1,2,3,4].includes(support?.schema) || !validRequests(auxiliaries)) throw new Error('invalidFile');
    return {...parseDesign(JSON.stringify(support)),auxiliaries};
  }
  if (file.schema===4) {
    if (['reference','rules','catalog'].some(k=>file[k]!==latest[k])) throw new Error('version');
    if (!validateCurrent(file)) throw new Error('invalidFile');
    const normalized = currentFile(file);
    if (!normalized || ![file.rail,file.clamp].some(d=>d && hasFinish(d))) throw new Error('invalidFile');
    const {rail,clamp} = normalized;
    return {...(rail?{rail}:{}),...(clamp?{clamp}:{})};
  }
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
