import { aligned } from './panel.js';
import validate from './generated/validate1.js';
import validateBlocks from './generated/validate2.js';
import validateAssembly from './generated/validate3.js';
import validateV12 from './generated/validate12.js';
import validateV13 from './generated/validate13.js';
import validateV14 from './generated/validate14.js';
import validateV15 from './generated/validate15.js';
import validateV16 from './generated/validate16.js';
import validateV17 from './generated/validate17.js';
import validateV18 from './generated/validate18.js';
import validateV19 from './generated/validate19.js';
import validateV20 from './generated/validate20.js';
import validateV21 from './generated/validate21.js';
import validateV22 from './generated/validate22.js';
import validateProject from './generated/validate23.js';
import validateV4 from './generated/validate4.js';
import validateTube from './generated/validateTube.js';
import validateTripart from './generated/validateTripart.js';
import validateZones from './generated/validateZones.js';
import { consistentTargets } from './tripart.js';
import validateFaces from './generated/validateFaces.js';
import { hasFinish, currentSupport } from './operations.js';
import { defaultClamp } from './assembly.js';
import { validRequests } from './auxiliary.js';
import { validLugs, lugSides } from './lugs.js';
import { blank, normalize, ticks } from './rail.js';
import { pattern, requested, rotates, isBand, classicKinds, upgradeBlock, usesPattern } from './fixing-catalog.js';
import { revision, toMM } from './reference.js';

export const byteLimit = 65536;
const header = Object.freeze({ product: 'alpha-tactical.picatinny', schema: 1,
  reference: revision, rules: 'rail-1', catalog: 'bare-1', unit: 'mm' });

const withFixings = { ...header,schema:2,rules:'rail-2',catalog:'fixings-1' };
const assembly = { ...header,schema:3,rules:'assembly-1',catalog:'civil-1' };
const current = { ...header,schema:23,rules:'project-12',catalog:'civil-9' };
const readers = new Map([
  [13,['project-2',validateV13]],
  [14,['project-3',validateV14]],
  [15,['project-4',validateV15]],
  [16,['project-5',validateV16]],
  [17,['project-6',validateV17]],
  [18,['project-7',validateV18]],
  [19,['project-8',validateV19]],
  [20,['project-9',validateV20]],
  [21,['project-10',validateV21]],
  [22,['project-11',validateV22]],
  [current.schema,[current.rules,validateProject]],
]);
const flat = { ...header,schema:12,rules:'project-1',catalog:'civil-9' };
const withFinish = { ...header,schema:4,rules:'supports-1',catalog:'civil-2' };
const withAux = { ...header,schema:5,rules:'auxiliaries-1',catalog:'civil-3' };
const withLugs = { ...header,schema:6,rules:'lugs-1',catalog:'civil-4' };
const withTube = { ...header,schema:8,rules:'tube-1',catalog:'civil-6' };
const withTripart = { ...header,schema:9,rules:'tripart-1',catalog:'civil-7' };
const withZones = { ...header,schema:10,rules:'zones-1',catalog:'civil-8' };
const withControl = { ...header,schema:11,rules:'controls-1',catalog:'civil-9' };
const validControl = key=>key==='knob' || key==='cam';
const withFaces = { ...header,schema:7,rules:'faces-1',catalog:'civil-5' };

export const newDesign = ()=>({rail:{...currentSupport(blank()),leftProfile:'smooth',rightProfile:'smooth'}});
export const duplicateDesign = design=>structuredClone(design);
export const restoreDefaults = design=>({
  ...(design.rail?newDesign():{}),
  ...(design.clamp?{clamp:currentSupport(defaultClamp())}:{}),
  ...(design.auxiliaries?{auxiliaries:structuredClone(design.auxiliaries)}:{}),
});

// Automatic anchors are retained to keep independent groups stationary.
// Check identity, inventory and pattern invariants, then recheck geometry at use.
function consistent(blocks,historical=true) {
  if (new Set(blocks.map(b=>historical?b.kind:b.id)).size!==blocks.length) return false;
  return blocks.every(b=>{
    if (new Set(b.items.map(i=>i.id)).size!==b.items.length) return false;
    if (!rotates(b.kind) && b.items.some(i=>i.angle!==0)) return false;
    if (b.mode==='manual') return b.items.length>0;
    if (b.items.length===0) return true;
    if (b.target && b.items.some(i=>Number(i.y)!==0)) return false;
    if (b.grid && !aligned(b.items)) return false;
    if (b.items.length!==requested(b)) return false;
    return b.items.every((item,index)=>{
      if (item.id!=='p'+(index+1) || item.removed) return false;
      if (rotates(b.kind)) return item.angle===b.angle;
      if (!usesPattern(b)) return true;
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
    ...('travel' in b?{travel:decimal(b.travel)}:{}),
    items:b.items.map(i=>({...i,x:decimal(i.x),y:decimal(i.y)})),
  }));
}
// Use the reader's UTF-8 limit for both save eligibility and the actual bytes.
function printable(data) {
  if (!data) return null;
  const encoder = new TextEncoder();
  const text = JSON.stringify(data,null,2)+'\n';
  if (encoder.encode(text).length<=byteLimit) return text;
  const compact = JSON.stringify(data);
  return encoder.encode(compact).length<=byteLimit ? compact : null;
}
// The rail-only helpers use exactly the same writer and reject discarded components.
export const canSerialize = rail=>canSaveDesign({rail});
export const serialize = rail=>serializeDesign({rail});
export function parseProject(text) {
  const design = parseDesign(text);
  if (!design.rail || design.clamp || design.auxiliaries) throw new Error('invalidFile');
  return design.rail;
}
export async function readProject(file) {
  return parseProject(await fileText(file));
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

function normalizeClamp(clamp) {
  return Object.fromEntries(Object.entries(clamp).map(([k,v])=>[k,decimal(v)]));
}
// V4 allowed mixed supports but only a finished component could carry the
// extended catalogue. Check the original contract before flattening it.
function readV4(file) {
  if (['reference','rules','catalog'].some(k=>file[k]!==withFinish[k])) throw new Error('version');
  if (!validateV4(file) || ![file.rail,file.clamp].some(d=>d && hasFinish(d))) throw new Error('invalidFile');
  const design = {};
  for (const part of ['rail','clamp']) {
    const draft = file[part];
    if (!draft) continue;
    const {blocks,adjustment,...body} = draft;
    if (blocks && (!consistent(blocks) || (!hasFinish(draft) &&
        (part==='clamp'||blocks.some(b=>!classicKinds.includes(b.kind)))))) throw new Error('invalidFile');
    design[part] = {...body,...(hasFinish(draft)?{adjustment}:{}),...(blocks?{blocks}:{})};
  }
  return design;
}
function lugDefinition(lugs,reading=false) {
  if (!validLugs(lugs) || (reading && lugs.expanded)) return null;
  const result = lugs.expanded ? {expanded:true} : {};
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

function readFaces(file) {
  if (['reference','rules','catalog'].some(k=>file[k]!==withFaces[k])) throw new Error('version');
  const {support,active,lugs,auxiliaries,faces,...meta} = file;
  if (Object.keys(meta).length!==Object.keys(withFaces).length || meta.unit!=='mm' ||
      ![1,2,3,4].includes(support?.schema) || !validateFaces(faces) ||
      (active===undefined)!==(lugs===undefined)) throw new Error('invalidFile');
  const aux = auxiliaries===undefined?{}:{auxiliaries};
  const original = lugs!==undefined ? {...withLugs,support,lugs,active,...aux} :
    auxiliaries!==undefined ? {...withAux,support,...aux} : support;
  const design = readLegacy(original);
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
  const body = readLegacy(definition);
  if (!body.rail) throw new Error('invalidFile');
  return {...body,rail:{...body.rail,tube:tubeDefinition(tube)}};
}

function zoneDefinition(row) {
  if (!row || typeof row.span!=='string' || (row.centers!==null &&
      (!Array.isArray(row.centers) || row.centers.some(x=>typeof x!=='string')))) return null;
  const clean = {...row,span:decimal(row.span),centers:row.centers?.map(decimal)??null};
  return validateZones(clean)?clean:null;
}

// Finish is independent of the numerical correction. Preserve the historical
// editing model for a plain component with no custom correction.
function unpack(file) {
  const design = {};
  for (const part of ['rail','clamp']) {
    if (!file[part]) continue;
    const {finish,adjustment,...draft} = file[part];
    if (finish==='auto') draft.adjustment = adjustment;
    else if (adjustment!==null) Object.assign(draft,{finish,adjustment});
    design[part] = draft;
  }
  if (file.auxiliaries) design.auxiliaries = file.auxiliaries;
  return design;
}

// Legacy types were unique per component. Use their keys once, then keep
// those identifiers through variant changes, reordering and regeneration.
function identifyGroups(design) {
  for (const draft of [design.rail,design.clamp]) {
    if (draft?.blocks) draft.blocks = draft.blocks.map(upgradeBlock);
    if (draft?.tripart) draft.tripart = {...draft.tripart,
      pending:draft.tripart.pending.map(({kind,id,side})=>({block:kind,id,side}))};
  }
  return design;
}

function readFlat(file) {
  if (['reference','rules','catalog'].some(k=>file[k]!==flat[k])) throw new Error('version');
  if (!validateV12(file) || (file.auxiliaries && !validRequests(file.auxiliaries)) ||
      [file.rail,file.clamp].some(d=>d?.blocks && !consistent(d.blocks))) throw new Error('invalidFile');
  return unpack(file);
}

function validProject(file,validateSchema=validateProject) {
  if (!validateSchema(file)) return false;
  const {rail,clamp,auxiliaries} = file;
  return (!auxiliaries || validRequests(auxiliaries)) &&
    (!clamp?.tripart || consistentTargets(clamp,clamp.tripart)) &&
    [rail,clamp].every(d=>!d?.blocks || consistent(d.blocks,false));
}

function component(part,draft) {
  const {blocks,adjustment,finish,lugs,tube,zones,tripart,control,bolt,secondBolt,fastening,vJoint,bracket,hook,...body} = draft;
  const data = part==='rail' ? normalize(body) : normalizeClamp(body);
  if (!data) return null;
  data.finish = Object.hasOwn(draft,'finish') ? finish : hasFinish(draft)?'auto':'plain';
  data.adjustment = adjustment==null ? null : decimal(adjustment);
  if (adjustment!=null && data.adjustment===null) return null;
  if (Object.hasOwn(draft,'blocks')) data.blocks = canonical(blocks);
  if (Object.hasOwn(draft,'lugs')) data.lugs = lugDefinition(lugs);
  if (Object.hasOwn(draft,'tube')) {
    if (!tube) return null;
    data.tube={...tube,diameter:decimal(tube.diameter),chord:decimal(tube.chord),x:decimal(tube.x)};
    if (tube.loops) data.tube.loops={...tube.loops,span:decimal(tube.loops.span),gap:decimal(tube.loops.gap)};
  }
  if (Object.hasOwn(draft,'fastening')) {
    if (!fastening || (fastening.centers!==null && !Array.isArray(fastening.centers))) return null;
    data.fastening={...fastening,centers:fastening.centers?.map(decimal)??null};
  }
  if (Object.hasOwn(draft,'zones')) data.zones = zoneDefinition(zones);
  if (Object.hasOwn(draft,'tripart')) data.tripart = tripart;
  if (Object.hasOwn(draft,'control')) data.control = control;
  if (Object.hasOwn(draft,'bolt')) data.bolt = bolt;
  if (Object.hasOwn(draft,'vJoint')) data.vJoint = vJoint;
  if (Object.hasOwn(draft,'secondBolt')) data.secondBolt = secondBolt;
  if (Object.hasOwn(draft,'bracket')) {
    const {length,height,thickness,point} = bracket;
    data.bracket = {...bracket,length:decimal(length),height:decimal(height),thickness:decimal(thickness),
      point:point===null ? null : {...point,x:decimal(point.x),z:decimal(point.z)}};
  }
  if (Object.hasOwn(draft,'hook')) {
    const {length,diameter,x} = draft.hook;
    const position=decimal(x);
    if (x!==null && position===null) return null;
    data.hook = {...draft.hook,length:decimal(length),diameter:decimal(diameter),x:position};
  }
  return data;
}

function designFile(design) {
  try {
    if (!design || Object.keys(design).some(k=>!['rail','clamp','auxiliaries'].includes(k))) return null;
    const file = {...current};
    for (const part of ['rail','clamp']) {
      if (!Object.hasOwn(design,part)) continue;
      const draft = design[part];
      if (!draft || Object.values(draft).includes(undefined)) return null;
      file[part] = component(part,draft);
    }
    if (Object.hasOwn(design,'auxiliaries')) {
      if (!validRequests(design.auxiliaries)) return null;
      file.auxiliaries = design.auxiliaries;
    }
    return validProject(file)?file:null;
  } catch (error) {
    if (error instanceof TypeError) return null;
    throw error;
  }
}

export const canSaveDesign = design=>printable(designFile(design))!==null;
export function serializeDesign(design) {
  const text = printable(designFile(design));
  if (!text) throw new Error('incomplete');
  return text;
}

export function parseDesign(text) {
  const file = decode(text);
  let design;
  if (readers.has(file.schema)) {
    const [rules,validator] = readers.get(file.schema);
    if (file.rules!==rules || file.reference!==current.reference || file.catalog!==current.catalog)
      throw new Error('version');
    if (!validProject(file,validator)) throw new Error('invalidFile');
    design = unpack(file);
  } else design = identifyGroups(file.schema===flat.schema?readFlat(file):readLegacy(file));
  // Validate exactly what the editor can save before replacing any state.
  const converted = designFile(design);
  if (!converted) throw new Error('invalidFile');
  if (!printable(converted)) throw new Error('tooLarge');
  return unpack(converted);
}

// Older headers are accepted only on input. Every wrapper checks the allowed
// inner version before descending, including the product of the nested file.
function readLegacy(file) {
  if (file?.product!==header.product) throw new Error('foreign');
  if (file.schema===11) {
    const {definition,control,...meta} = file;
    if (['reference','rules','catalog'].some(k=>meta[k]!==withControl[k])) throw new Error('version');
    if (Object.keys(meta).length!==Object.keys(withControl).length || meta.unit!=='mm' ||
        ![3,4,5,6,7,8,9,10].includes(definition?.schema) || !validControl(control)) throw new Error('invalidFile');
    const body = readLegacy(definition);
    if (!body.clamp) throw new Error('invalidFile');
    return {...body,clamp:{...body.clamp,control}};
  }
  if (file.schema===10) {
    const {definition,zones,...meta} = file;
    if (['reference','rules','catalog'].some(k=>meta[k]!==withZones[k])) throw new Error('version');
    if (Object.keys(meta).length!==Object.keys(withZones).length || meta.unit!=='mm' ||
        ![3,4,5,6,7,8,9].includes(definition?.schema) || !validateZones(zones)) throw new Error('invalidFile');
    const body = readLegacy(definition);
    if (!body.clamp) throw new Error('invalidFile');
    return {...body,clamp:{...body.clamp,zones:zoneDefinition(zones)}};
  }
  if (file.schema===9) {
    const {definition,tripart,...meta} = file;
    if (['reference','rules','catalog'].some(k=>meta[k]!==withTripart[k])) throw new Error('version');
    if (Object.keys(meta).length!==Object.keys(withTripart).length || meta.unit!=='mm' ||
        ![3,4,5,6,7,8].includes(definition?.schema) || !validateTripart(tripart)) throw new Error('invalidFile');
    const body = readLegacy(definition);
    if (!body.clamp) throw new Error('invalidFile');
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
    const design = readLegacy(support);
    return {...design,rail:{...design.rail,base:active?'lugs':design.rail.base,lugs:rows},
      ...(auxiliaries?{auxiliaries}:{})};
  }
  if (file.schema===5) {
    if (['reference','rules','catalog'].some(k=>file[k]!==withAux[k])) throw new Error('version');
    const {support,auxiliaries,...meta} = file;
    if (Object.keys(meta).length!==Object.keys(withAux).length || meta.unit!==withAux.unit ||
        ![1,2,3,4].includes(support?.schema) || !validRequests(auxiliaries)) throw new Error('invalidFile');
    return {...readLegacy(support),auxiliaries};
  }
  if (file.schema===4) return readV4(file);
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
async function fileText(file) {
  if (file.size>byteLimit) throw new Error('tooLarge');
  const bytes = await file.arrayBuffer();
  try { return new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
  catch { throw new Error('invalidFile'); }
}
export async function readDesign(file) {
  return parseDesign(await fileText(file));
}
