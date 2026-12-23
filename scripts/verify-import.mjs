// Optional, offline check. The engine is not part of the application bundle.
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';
import { chromium } from 'playwright';

const fixings = process.argv.includes('fixings');
const assembly = process.argv.includes('assembly');
const catalog = process.argv.includes('catalog');
const auxiliary = process.argv.includes('auxiliary');
const lugs = process.argv.includes('lugs');
const faces = process.argv.includes('faces');
const tube = process.argv.includes('tube');
const tripart = process.argv.includes('tripart');
const zones = process.argv.includes('zones');
const controls = process.argv.includes('controls');
const axial = process.argv.includes('axial');
const strip = process.argv.includes('strip');
const ends = process.argv.includes('ends');
const bracket = process.argv.includes('bracket');
const hook = process.argv.includes('hook');
const lid = process.argv.includes('lid');
const metric = process.argv.includes('metric');
const dual = process.argv.includes('dual');
const center = process.argv.includes('center');
const dir = center ? 'artifacts/p2-6/' : dual ? 'artifacts/p2-5b/' : metric ? 'artifacts/p2-5a/' : lid ? 'artifacts/p2-4/' : hook ? 'artifacts/p2-3/' : bracket ? 'artifacts/p2-2/' : ends ? 'artifacts/p2-1e/' : strip ? 'artifacts/p2-1d/' : axial ? 'artifacts/p2-1c/' : controls ? 'artifacts/p1-10/' : zones ? 'artifacts/p1-9/' : tripart ? 'artifacts/p1-8/' : tube ? 'artifacts/p1-7/' : faces ? 'artifacts/p1-6/' : lugs ? 'artifacts/p1-5/' : auxiliary ? 'artifacts/p1-4/' : catalog ? 'artifacts/stage5/'
  : assembly ? 'artifacts/stage4/' : fixings ? 'artifacts/stage3/' : 'artifacts/stage2/';
const engine = await readFile('artifacts/stage2/tmp/kiri-engine.js');
const sha256 = createHash('sha256').update(engine).digest('hex');
assert.equal(sha256,'98fbe23d9a39a668e0c667aefb9c2224df6da0c10ce2c8b32c546a971f03fd5a');
const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({serviceWorkers:'block'});
  const origin = 'http://127.0.0.1:4198/';
  await page.route('**/*',route=>{
    if (route.request().url()===origin) return route.fulfill({ contentType:'text/html',
      body:'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; worker-src \'none\'">' });
    if (route.request().url()===origin+'reader.js') return route.fulfill({contentType:'text/javascript',body:engine});
    return route.abort();
  });
  await page.goto(origin);
  await page.context().setOffline(true);
  const diagnostics = [];
  page.on('console',msg=>diagnostics.push(msg.text().slice(0,240)));
  const results = [];
  const samples = center ? [['clamp_left',[44,11.4,18]],['clamp_center',[44,15,12.6]],['clamp_right',[44,11.4,18]]] : dual ? [['clamp_a',[24,17.7,18]],['clamp_b',[24,17.7,18]],['clamp_center',[24,15,12.6]]] : metric ? [['clamp_a',[24,17.7,18]],['clamp_b',[24,17.7,18]]] : lid ? [['hook_lid',[12,16.9,10.3]]] : hook ? [['clamp_a',[24,27,28]],['clamp_b',[24,17.7,18]]] : bracket ? [['clamp_a',[24,17.7,38]],['clamp_b',[24,17.7,18]]] : ends ? [['mixed',[75.0456,21.209,14.3218]]] : strip ? [['amps',[60.0456,38,16.3218]]] : axial ? [['between',[60.0456,21.209,12.3218]]] : controls ? ['knob','cam'].flatMap(key=>[18,22,26,34].flatMap((half,i)=>{
    const side = [24,half-(i%2?6.6:.3),18];
    const parts = i%2?[['left',side],['center',[24,15,12.6]],['right',side]]:[['a',side],['b',side]];
    return parts.map(([part,size])=>[key+i+'_clamp_'+part,size]);
  })) : zones ? [['solo_clamp_a',[24,17.7,18]],['solo_clamp_b',[24,17.7,18]],
    ['mixed_clamp_a',[48,23.7,18]],['mixed_clamp_b',[48,23.7,18]],
    ['six_clamp_a',[80,24.95,18]],['six_clamp_b',[80,22.45,18]],
    ['picatinny_clamp_left_mm',[60,11.4,18]],['picatinny_clamp_center_mm',[60,15,12.6]],
    ['picatinny_clamp_right_mm',[60,11.4,18]]]
    : tripart ? [['picatinny_clamp_left_mm',[24,11.4,18]],['picatinny_clamp_center_mm',[24,15,12.6]],
    ['picatinny_clamp_right_mm',[24,11.4,18]],['mixed_clamp_left',[46,17.4,18]],
    ['mixed_clamp_center',[46,15,12.6]],['mixed_clamp_right',[46,17.4,18]]]
    : tube ? [['seat',[60.0456,21.209,15.082772]],['rod',[60.0456,21.209,17.3218]],
    ['wide',[60.0456,21.209,14.725883]],['paired',[60.0456,56,15.082772]],['bridge',[20,56,6.760972]],
    ['mixed',[120.0912,104,19.082772]],['picatinny_tube_bridge_mm',[20,56,6.760972]]]
    : faces ? [['tape',[60.0456,21.209,12.3218]],['combo',[60.0456,21.209,13.5218]],
    ['lugs',[60.0456,47.6718,16.3218]],['receiver',[60.0456,26,26.3218]],
    ['clamp_a',[46,23.7,27]],['clamp_b',[46,23.7,27]]]
    : lugs ? [['bare',[60.0456,47.6718,12.3218]],['asymmetric',[60.0456,41.9218,12.3218]],
    ['channels',[60.0456,47.6718,16.3218]],['amps',[60.0456,47.6718,12.3218]]]
    : auxiliary ? [['picatinny_stop_left_mm',[9.8,25.4,11]],['picatinny_stop_right_mm',[9.8,25.4,11]]]
    : catalog ? [['picatinny_rail_mm',[100.076,104,17.3218]],
    ['picatinny_clamp_a_mm',[50,23.7,18]],['picatinny_clamp_b_mm',[50,23.7,18]]]
    : assembly ? [['assembly/picatinny_rail_mm',[60.0456,21.209,12.3218]],
    ['assembly/picatinny_clamp_a_mm',[24,17.7,18]],['assembly/picatinny_clamp_b_mm',[24,17.7,18]]]
    : fixings ? [['mixed',[60.0456,50,12.3218]],['fixed',[55,42,12.3218]]]
    : [['default',[60.0456,21.209,12.3218]],['custom',[67.3857,30.4404,17.3218]]];
  for (const [file,expected] of samples) {
    const data = await readFile(dir+'chrome/'+file+'.stl');
    const result = await page.evaluate(async bytes=>{
      const {newEngine} = await import('./reader.js');
      const engine = newEngine();
      let parsed;
      engine.setListener(event=>{ if (event.parsed) parsed = event.vertices.slice(); });
      await engine.parse(Uint8Array.from(bytes).buffer);
      const points = engine.widget.mesh.geometry.attributes.position.array;
      const box = engine.widget.getBoundingBox();
      const extent = ['x','y','z'].map(k=>box.max[k]-box.min[k]);
      let maxChange=0;
      for (let i=0;i<points.length;i++) {
        const axis = i%3;
        maxChange = Math.max(maxChange,Math.abs((points[i]-parsed[i])-(points[axis]-parsed[axis])));
      }
      return {parsed:Array.from(parsed),faces:points.length/9,extent,maxChange};
    },[...data]);
    const raw = [];
    for (let i=0;i<data.readUInt32LE(80);i++) for(let j=0;j<9;j++)
      raw.push(data.readFloatLE(84+50*i+12+4*j));
    assert.deepEqual(result.parsed,raw);
    delete result.parsed;
    assert.equal(result.faces,raw.length/9);
    assert.ok(result.maxChange<.0001);
    result.extent.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<.0002, String(v)));
    results.push({file,...result});
  }
  console.log(results);
  await writeFile(dir+'import.json',JSON.stringify({sha256,results,diagnostics},null,2)+'\n');
} finally { await browser.close(); }
