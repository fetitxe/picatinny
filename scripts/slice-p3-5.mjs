// Run after check_p3_5.py. No printer connection or toolpath files.
import {chromium} from 'playwright';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const root='artifacts/p3-5/';
const files=JSON.parse(fs.readFileSync(root+'cad.json')).parts.filter(r=>r.engine==='chrome');
const engine=fs.readFileSync('artifacts/stage2/tmp/kiri-engine.js'),worker=fs.readFileSync('artifacts/p2-6/kiri-worker.js');
const sha=data=>createHash('sha256').update(data).digest('hex');
assert.equal(sha(engine),'98fbe23d9a39a668e0c667aefb9c2224df6da0c10ce2c8b32c546a971f03fd5a');
assert.equal(sha(worker),'f4244ef5a77aca962bc27c1100352f7bb6819062f83d6124fc19443ed761a78a');
assert.equal(files.length,40);
const browser=await chromium.launch({channel:'chrome'});
const results=[];
try{
  for(const item of files){
    const data=fs.readFileSync(root+'files/chrome/'+item.case+'.stl');
    assert.equal(sha(data),item.sha256[0]);
    const p=await browser.newPage({serviceWorkers:'block'}),base='http://127.0.0.1:4198/';
    try{
      await p.context().route('**/*',r=>{
        const url=r.request().url();
        if(url===base)return r.fulfill({contentType:'text/html',body:'<meta charset=utf-8>'});
        if(url===base+'engine.js'||url===base+'worker.js')
          return r.fulfill({contentType:'text/javascript',body:url===base+'engine.js'?engine:worker});
        return r.abort();
      });
      await p.goto(base);
      const result=await p.evaluate(async bytes=>{
        const {newEngine}=await import('./engine.js');
        const s=newEngine({workURL:'/worker.js'}).setController({threaded:false}).setProcess({
          sliceHeight:.2,firstSliceHeight:.2,sliceFillSparse:.2,sliceShells:3,sliceTopLayers:4,
          sliceBottomLayers:4,sliceSupportEnable:true,sliceSupportDensity:.2,outputBrimCount:0});
        let report,parsed;
        s.setListener(v=>{
          if(v.parsed) parsed=v.vertices.slice();
          if(v.export?.done) report=v.export.done;
        });
        const buf=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)).buffer;
        const view=new DataView(buf);
        await s.parse(buf);
        const vertices=s.widget.mesh.geometry.attributes.position.array;
        const box=s.widget.getBoundingBox();
        const extent=['x','y','z'].map(k=>box.max[k]-box.min[k]);
        const before=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
        const move=[0,1,2].map(i=>vertices[i]-parsed[i]);
        let residual=0;
        if(view.getUint32(80,true)*9!==parsed.length || parsed.length!==vertices.length)throw Error('triangle count');
        for(let i=0;i<parsed.length;i++){
          const a=i%3,raw=view.getFloat32(96+50*Math.floor(i/9)+4*(i%9),true);
          if(parsed[i]!==raw)throw Error('STL import changed a coordinate');
          before[a]=Math.min(before[a],raw);before[a+3]=Math.max(before[a+3],raw);
          residual=Math.max(residual,Math.abs(vertices[i]-raw-move[a]));
        }
        s.setTopOffset(0);
        const run=async()=>{
          await s.slice();await s.prepare();const g=await s.export();
          const layers=g.split(';; --- layer ').slice(1);
          // Inspect layers 5–42, below the top slots, on the longitudinal centreline.
          // This profile has a centred 300 x 175 mm bed and linear moves.
          const crossings=[],edges=[];
          if(before[0]<-30 && before[3]>30 && layers.length>42){
            if(!g.includes('Bed left:0 right:300 top:175 bottom:0'))throw Error('different bed');
            for(let layer=5;layer<=42;layer++){
              const hits=[];
              let x,y;
              for(const line of layers[layer].split('\n')){
                if(!/^G[01] /.test(line))continue;
                const axis=k=>Number(line.match(new RegExp(' '+k+'(-?[0-9.]+)'))?.[1]);
                const nx=Number.isFinite(axis('X'))?axis('X'):x;
                const ny=Number.isFinite(axis('Y'))?axis('Y'):y;
                if(axis('E')>0 && ((y<87.5 && ny>=87.5)||(y>=87.5 && ny<87.5)))
                  hits.push(x+(nx-x)*(87.5-y)/(ny-y)-150);
                x=nx;y=ny;
              }
              if(layer===30)crossings.push(...hits);
              edges.push([layer,hits.some(x=>x<-28),hits.some(x=>x>28)]);
            }
          }
          return {crossings,edges,version:g.split('\n')[0].trim(),filament:report.distance,seconds:report.time,
            nozzle:report.settings.device.extruders[0].extNozzle,filamentDiameter:report.settings.device.extruders[0].extFilament,
            layers:layers.length};
        };
        let timer;
        const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('slice timeout')),60000)});
        try{return {before,extent,move,residual,faces:parsed.length/9,...await Promise.race([run(),timeout])}}
        finally{clearTimeout(timer)}
      },data.toString('base64'));
      assert(result.version.includes('4.7.4') && result.filament>0 && result.seconds>0);
      assert(result.layers>0 && result.nozzle===.4 && result.filamentDiameter===1.75);
      assert(result.faces===item.faces && result.residual<.0001);
      result.before.forEach((v,i)=>assert(Math.abs(v-item.expected[i])<.0001));
      result.extent.forEach((v,i)=>assert(Math.abs(v-item.expected[i+3]+item.expected[i])<.0002));
      results.push({case:item.case,...result});
      console.log(item.case,result.faces,result.layers,result.nozzle,result.filamentDiameter);
    }finally{await p.context().close()}
  }
  fs.writeFileSync(root+'slices.json',JSON.stringify(results,null,2));
}finally{await browser.close()}
