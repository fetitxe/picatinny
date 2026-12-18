import validate from './generated/validate.js';
import { normalize } from './rail.js';
import { revision } from './reference.js';

export const byteLimit = 16384;
const header = Object.freeze({ product: 'alpha-tactical.picatinny', schema: 1,
  reference: revision, rules: 'rail-1', catalog: 'bare-1', unit: 'mm' });

export function serialize(rail) {
  const data = { ...header, rail: normalize(rail) };
  if (!validate(data)) throw new Error('incomplete');
  return JSON.stringify(data, null, 2)+'\n';
}

export function parseProject(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > byteLimit) throw new Error('tooLarge');
  let file;
  try { file = JSON.parse(text); } catch { throw new Error('syntax'); }
  if (file?.product !== header.product) throw new Error('foreign');
  if (['schema','reference','rules','catalog'].some(k => file[k] !== header[k])) throw new Error('version');
  if (!validate(file)) throw new Error('invalidFile');
  return normalize(file.rail);
}

export async function readProject(file) {
  if (file.size > byteLimit) throw new Error('tooLarge');
  return parseProject(await file.text());
}
