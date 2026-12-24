import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,readdirSync } from 'node:fs';
import { labels } from '../src/rail-strings.js';
import { writeSTL } from '../src/stl.js';

const read=f=>readFileSync(f,'utf8').replaceAll('\r\n','\n').trim();

test('Presentation and mesh headers remain independent of supplier artwork and branding',()=>{
  const html=read('index.html');
  for(const copy of [html,read('plate.html'),...Object.values(labels).flatMap(table=>Object.values(table))])
    assert.doesNotMatch(copy,/alpha[ -]tactical|\bARRI\b|RAM-B-347U|HellermannTyton|CNC Kitchen|Basler|Newport|Weaver|T50R/);
  for(const lang of ['es','en']) assert(labels[lang].referenceNotice);
  const pictures=readdirSync('public',{recursive:true}).filter(p=>/\.(?:png|jpe?g|gif|svg|webp|avif)$/i.test(p));
  const signature='brand/alpha-wolves-tactical.svg';
  assert(html.includes('src="/'+signature+'"'));
  const svg=readFileSync('public/'+signature,'utf8').replaceAll('\r\n','\n');
  assert.equal(createHash('sha256').update(svg).digest('hex'),'7cb3779a2b3e9f2ed22d49edb3f08a6add9a31e20bb06ff8ea7b1fa868e50034');
  const index=pictures.findIndex(p=>p.replaceAll('\\','/')===signature);
  assert.notEqual(index,-1);
  pictures.splice(index,1);
  assert.equal(pictures.length,8);
  assert(pictures.every(p=>/^gallery[\\/]\w+\.jpg$/.test(p)));
  const target=new Uint8Array(84+4*50);
  writeSTL({part:'rail',positions:[0,0,0,1,0,0,0,1,0,0,0,1],indices:[0,2,1,0,1,3,1,2,3,2,0,3]},{id:'rail',header:'civil rail'},target);
  assert.equal(Buffer.from(target).toString('ascii',0,80).replace(/\0+$/,''),'Picatinny / civil rail / mm');
});

test('Mandatory license files remain available from the editor',()=>{
  const html=read('index.html');
  for(const id of ['HEXA','THREE','MANIFOLD','AJV','OCCT','OCCT-LGPL']) {
    assert(html.includes('href="./licenses/'+id+'.txt"'));
    const license=read('public/licenses/'+id+'.txt');
    const pkg={THREE:'three',AJV:'ajv',MANIFOLD:'manifold-3d'}[id];
    if(pkg) assert.equal(license,read('node_modules/'+pkg+'/LICENSE'));
    else assert.match(license,/copyright/i);
  }
  assert(html.includes('./sources/'));
});
