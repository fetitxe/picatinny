// Test only. Recover the historical binary header and its ZIP checksums
// on a copy, so all previous geometry and archive digests remain binding.
import assert from 'node:assert/strict';
import { crc32 } from 'node:zlib';

export function legacySTL(data) {
  const b=Buffer.from(new Uint8Array(data));
  function restore(offset) {
    const header=b.toString('ascii',offset,offset+80).replace(/\0+$/,'');
    assert.match(header,/^Picatinny \/ [A-Za-z0-9 _-]+ \/ mm$/);
    const old='ALPHA TACTICAL / '+header;
    assert(old.length<=80);
    b.write(old,offset,'ascii');
  }
  if(b.readUInt32LE(0)!==0x04034b50) restore(0);
  else {
    let dir=b.readUInt32LE(b.length-6);
    const count=b.readUInt16LE(b.length-12);
    assert(count>1);
    for(let i=0;i<count;i++) {
      assert.equal(b.readUInt32LE(dir),0x02014b50);
      const local=b.readUInt32LE(dir+42);
      assert.equal(b.readUInt32LE(local),0x04034b50);
      const start=local+30+b.readUInt16LE(local+26);
      const file=b.subarray(start,start+b.readUInt32LE(local+18));
      const before=crc32(file);
      assert.equal(b.readUInt32LE(local+14),before);
      assert.equal(b.readUInt32LE(dir+16),before);
      restore(start);
      const after=crc32(file);
      b.writeUInt32LE(after,local+14);
      b.writeUInt32LE(after,dir+16);
      dir+=46+b.readUInt16LE(dir+28);
    }
  }
  return b;
}
