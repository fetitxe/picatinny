import test from 'node:test';
import assert from 'node:assert/strict';
import { metrics, permitted } from '../src/metrics.js';

const website = '11111111-2222-4333-8444-555555555555';
const location = new URL('https://fetitxe.github.io/picatinny/?private=hidden#secret');
const setup = post=>({website,location,production:true,navigator:{},post});

test('metrics need the production URL, dedicated ID and absence of privacy signals',()=>{
  assert(permitted(website,location,{},true));
  assert(permitted(website,new URL('index.html',location),{},true));
  assert(permitted(website,new URL('es/',location),{},true));
  assert(permitted(website,new URL('es/index.html',location),{},true));
  assert(!permitted(website,new URL('es/?analytics=off',location),{},true));
  for (const id of [null,undefined,'','invalid','30A26DAC-A732-45A4-AA40-129D2B02A03E']) {
    assert(!permitted(id,location,{},true));
  }
  for (const other of ['/killflash/','/picatinny/other','/picatinny-copy/','/?analytics=off',
    '?analytics=on&analytics=off','http://fetitxe.github.io/picatinny/',
    'https://fetitxe.github.io:456/picatinny/','https://copy.test/picatinny/']) {
    assert(!permitted(website,new URL(other,location),{},true));
  }
  for (const signal of [{doNotTrack:'1'},{doNotTrack:'yes'},{globalPrivacyControl:true}])
    assert(!permitted(website,location,signal,true));
  assert(!permitted(website,location,{},false));
});

test('explicit payload, no free text or coordinates, deduplicated revisions and failures',()=>{
  const calls = [];
  const env = setup((url,options)=>calls.push({url,options}));
  const log = metrics(()=>'secret',env);
  const design = {measurement:152.376};
  log.ready('rail',design);
  log.ready('rail',design);
  log.ready('assembly',{});
  log.error('clamp','engine');
  log.error('clamp','engine');
  log.error('rail','filename');
  log.error('secret','validation');
  log.ready('secret',{});
  log.download('assembly','zip');
  log.download('rail','private.stl');
  log.download('secret','json');
  env.navigator.globalPrivacyControl = true;
  log.download('rail','stl');
  const expected = [
    {},{name:'first-generation',data:{component:'rail'}},{name:'generation',data:{component:'assembly'}},
    {name:'failure',data:{component:'clamp',category:'engine'}},{name:'download',data:{component:'assembly',format:'zip'}},
  ];
  assert.equal(calls.length,expected.length);
  calls.forEach(({url,options},i)=>{
    assert.equal(url,'https://gateway.umami.is/api/send');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    assert.equal(options.redirect,'error');
    assert.deepEqual(JSON.parse(options.body),{type:'event',payload:{
      website,hostname:'fetitxe.github.io',title:'Picatinny · ALPHA WOLVES TACTICAL',url:'/picatinny/',
      language:'es',referrer:'',...expected[i],
    }});
  });
});

test('a blocked or unavailable endpoint is optional',async()=>{
  for (const post of [()=>{throw Error('offline');},async()=>{throw Error('blocked');}]) {
    const log = metrics(()=>'en',setup(post));
    log.ready('clamp',{});
    log.download('clamp','stl');
    await new Promise(resolve=>setImmediate(resolve));
  }
});
