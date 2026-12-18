import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32 } from 'node:zlib';
import { encodeZIP } from '../src/zip.js';
import { exportFile, inventory, modelStats } from '../src/exports.js';
import { encodeSTL } from '../src/stl.js';

const mesh = (part,x)=>({part,positions:new Float32Array([x,0,0,x+1,0,0,x,1,0]),
  indices:new Uint32Array([0,1,2]),stats:{min:[x,0,0],max:[x+1,1,0],triangles:1,vertices:3,volume:0,euler:1}});

test('AC-11 seeded part order and independent ZIP directory with CRC32',()=>{
  const both = {rail:{},clamp:{}};
  const parts = ['rail','clamp_a','clamp_b'].map(mesh);
  const model = {parts};
  assert.deepEqual(inventory(both),parts.map(p=>p.part));
  assert.deepEqual(modelStats(parts),{min:[0,0,0],max:[3,1,0],volume:0,triangles:3,vertices:9,euler:3});
  for (const [scope,start] of [['assembly',0],['clamp',1]]) {
    const file = exportFile(both,model,scope);
    const zip = Buffer.from(file.data);
    assert.equal(file.name,'picatinny_'+scope+'_mm.zip');
    assert.equal(zip.readUInt32LE(zip.length-22),0x06054b50);
    assert.equal(zip.readUInt16LE(zip.length-12),3-start);
    let at = zip.readUInt32LE(zip.length-6);
    for (const part of parts.slice(start)) {
      const expected = exportFile(both,model,part.part);
      assert.equal(zip.readUInt32LE(at),0x02014b50);
      const offset = zip.readUInt32LE(at+42), size = zip.readUInt32LE(at+24), n = zip.readUInt16LE(at+28);
      assert.equal(zip.toString('utf8',at+46,at+46+n),expected.name);
      assert.equal(zip.readUInt32LE(offset),0x04034b50);
      const bytes = zip.subarray(offset+30+n,offset+30+n+size);
      assert.equal(zip.readUInt32LE(offset+14),crc32(bytes));
      assert.equal(zip.readUInt32LE(at+16),crc32(bytes));
      assert.deepEqual(bytes,Buffer.from(encodeSTL(part)));
      assert.deepEqual(bytes,Buffer.from(expected.data));
      at += 46+n;
    }
    assert.equal(at,zip.length-22);
  }
});
test('AC-11 invalid scope, incomplete or duplicated part inventory and unsafe names fail',()=>{
  const a = mesh('clamp_a',0), b = mesh('clamp_b',1);
  const d = {clamp:{}};
  for (const parts of [[a],[b,a],[a,a],[b,b],[]]) assert.throws(()=>exportFile(d,{parts},'clamp'),/archive/);
  for (const scope of ['rail','assembly','not-a-part'])
    assert.throws(()=>exportFile(d,{parts:[a,b]},scope),/archive/);
  const file = {name:'picatinny_clamp_a_mm.stl',data:encodeSTL(a)};
  for (const other of [file,{...file,name:'../bad.stl'},{...file,name:'picatinny_clamp_b_mm.stl',data:new ArrayBuffer(0)}])
    assert.throws(()=>encodeZIP([file,other]),/archive/);
});
