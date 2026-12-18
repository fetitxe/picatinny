// Adapted from Alpha Tactical Killflash. MIT © 2026 HEXA contributors, public/licenses/HEXA.txt.
import { archiveBudget, limits, standardParts } from './inventory.js';

// Determine the exact STORE size (local headers, payloads, central directory
// and end record) before allocating a single output buffer.
export function zipSize(files,allowed=standardParts) {
  if (!Array.isArray(files) || files.length<2 || files.length>limits.parts)
    throw new Error('archive');
  const remaining = new Set(allowed.map(p=>p.filename));
  const addFile = archiveBudget();
  let total;
  for (const {name,size} of files) {
    if (!remaining.delete(name) || !/^picatinny_[a-z][a-z0-9_]{0,39}_mm\.stl$/.test(name) ||
        !Number.isSafeInteger(size) || size<=0) throw new Error('archive');
    total = addFile(name,size);
  }
  return total;
}

export function encodeZIP(files) {
  if (!Array.isArray(files) || files.length>limits.parts) throw new Error('archive');
  return writeZIP(files.map(({name,data})=>({
    name,size:data instanceof ArrayBuffer ? data.byteLength : 0,
    write:target=>target.set(new Uint8Array(data)),
  })),standardParts);
}

/** Write each STL directly in its final location. No array of temporary STLs. */
export function writeZIP(files,allowed) {
  const size = zipSize(files,allowed);
  const output = new Uint8Array(size), view = new DataView(output.buffer);
  const encoder = new TextEncoder();
  let offset = 0;
  const records = files.map(({name,size,write})=>{
    const filename = encoder.encode(name);
    const start = offset+30+filename.length;
    const bytes = output.subarray(start,start+size);
    write(bytes);
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    const record = { filename, bytes, crc: (crc ^ 0xffffffff) >>> 0, offset };
    offset += 30 + filename.length + bytes.length;
    return record;
  });
  const centralOffset = offset;
  const centralLength = size-centralOffset-22;
  const u16 = (at, n) => view.setUint16(at, n, true), u32 = (at, n) => view.setUint32(at, n, true);
  for (const f of records) {
    let at = f.offset;
    u32(at, 0x04034b50); u16(at + 4, 20); u16(at + 6, 0x800); u16(at + 12, 33);
    u32(at + 14, f.crc); u32(at + 18, f.bytes.length); u32(at + 22, f.bytes.length); u16(at + 26, f.filename.length);
    output.set(f.filename, at + 30);
    at = offset;
    u32(at, 0x02014b50); u16(at + 4, 20); u16(at + 6, 20); u16(at + 8, 0x800); u16(at + 14, 33);
    u32(at + 16, f.crc); u32(at + 20, f.bytes.length); u32(at + 24, f.bytes.length); u16(at + 28, f.filename.length); u32(at + 42, f.offset);
    output.set(f.filename, at + 46); offset += 46 + f.filename.length;
  }
  u32(offset, 0x06054b50); u16(offset + 8, records.length); u16(offset + 10, records.length);
  u32(offset + 12, centralLength); u32(offset + 16, centralOffset);
  return output.buffer;
}
