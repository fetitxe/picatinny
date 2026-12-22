import { parseDesign, serializeDesign } from './project.js';

export const libraryLimits = Object.freeze({bytes:1024*1024,entries:100,title:80,tags:8,tag:32});
const header = {product:'alpha-tactical.picatinny.library',schema:1};
const encoder = new TextEncoder();
const exact = (obj,keys)=>obj && typeof obj==='object' && !Array.isArray(obj) &&
  Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k));
const plain = (value,max)=>typeof value==='string' && value.length>0 && value===value.trim() &&
  !/[\u0000-\u001f\u007f-\u009f\u2028\u2029\ud800-\udfff]/u.test(value) && [...value].length<=max;
const lower = text=>text.normalize('NFC').toLowerCase();

function metadata({title,tags}) {
  if (!plain(title,libraryLimits.title)) throw new Error('invalidTitle');
  if (!Array.isArray(tags) || tags.length>libraryLimits.tags ||
      !tags.every(tag=>plain(tag,libraryLimits.tag) && !tag.includes(',')) ||
      new Set(tags.map(lower)).size!==tags.length) throw new Error('invalidTags');
}

// The envelope is independent of the project version. Reuse the project readers,
// including their consistency checks, without constructing meshes on import.
function validated(file) {
  if (!exact(file,['product','schema','entries']) || file.product!==header.product ||
      !Array.isArray(file.entries)) throw new Error('libraryFormat');
  if (file.schema!==header.schema) throw new Error('libraryVersion');
  if (file.entries.length>libraryLimits.entries) throw new Error('libraryCount');
  const ids = new Set();
  return file.entries.map((entry,i)=>{
    try {
      if (!exact(entry,['id','title','tags','project'])) throw new Error('libraryEntry');
      const {id,title,tags,project} = entry;
      if (typeof id!=='string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(id)) throw new Error('libraryID');
      if (ids.has(id)) throw new Error('duplicateID');
      ids.add(id);
      metadata(entry);
      const design = parseDesign(JSON.stringify(project));
      return {id,title,tags:[...tags],project:JSON.parse(serializeDesign(design))};
    } catch (error) {
      if (error instanceof RangeError || error instanceof TypeError) error = new Error('invalidFile');
      error.entry = i+1;
      throw error;
    }
  });
}

function bounded(text) {
  if (typeof text!=='string' || text.length>libraryLimits.bytes ||
      encoder.encode(text).length>libraryLimits.bytes) throw new Error('librarySize');
  return text;
}

function encode(entries) {
  const json = JSON.stringify({...header,entries});
  const bytes = encoder.encode(json).length;
  if (bytes<=libraryLimits.bytes) return bytes===libraryLimits.bytes ? json : json+'\n';
  // A collection that fit on input may grow during conversion. Point to the
  // first entry crossing the budget, without committing any part of the list.
  let used = encoder.encode(JSON.stringify({...header,entries:[]})).length;
  const error = new Error('librarySize');
  for (const [i,entry] of entries.entries()) {
    used += (i?1:0)+encoder.encode(JSON.stringify(entry)).length;
    if (used>libraryLimits.bytes) { error.entry=i+1; break; }
  }
  throw error;
}

export function serializeLibrary(entries) {
  return encode(validated({...header,entries}));
}

export function parseLibrary(text) {
  bounded(text);
  let file;
  try { file = JSON.parse(text); } catch { throw new Error('syntax'); }
  const entries = validated(file);
  // A loaded collection must remain downloadable within the same UTF-8 limit.
  encode(entries);
  return entries;
}

export async function readLibrary(file) {
  if (file.size>libraryLimits.bytes) throw new Error('librarySize');
  const data = await file.arrayBuffer();
  let text;
  try { text = new TextDecoder('utf-8',{fatal:true}).decode(data); }
  catch { throw new Error('libraryEncoding'); }
  return parseLibrary(text);
}

export function supportType(project) {
  const {rail,clamp} = project;
  return clamp ? (rail?'assembly':'clamp') : 'rail';
}

export function matchesEntry({project,title,tags},term,scope) {
  const type = scope==='aux' && project.auxiliaries ? 'aux' : supportType(project);
  const query = lower(term.trim());
  return (!scope || scope===type) && [title,...tags].some(text=>lower(text).includes(query));
}

// Entries own a separate snapshot of the editor project. An edit changes only
// the selected metadata. Duplication and addition supply a new project snapshot.
export function putEntry(entries,{id,title,tags,project}) {
  const fields = {title:title.trim(),tags:tags.trim()?tags.split(',').map(s=>s.trim()):[]};
  metadata(fields);
  let next;
  if (id!==undefined) {
    if (!entries.some(e=>e.id===id)) throw new Error('libraryID');
    next = entries.map(e=>e.id===id ? {...e,...fields} : e);
  } else {
    if (entries.length>=libraryLimits.entries) throw new Error('libraryCount');
    const ids = new Set(entries.map(e=>e.id));
    let n = 1;
    while (ids.has('entry-'+n)) n++;
    const entry = {id:'entry-'+n,...fields,project};
    next = [...entries,entry];
  }
  const result = validated({...header,entries:next});
  encode(result);
  return result;
}
