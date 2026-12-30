// Local, uncompressed cold loads. No external traffic or change to the production bundle.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {extname} from 'node:path';
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';

const types={'.wasm':'application/wasm','.js':'text/javascript','.css':'text/css',
  '.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png'};
const files=new Map();
for(const path of await readdir('dist',{recursive:true})){
  if(types[extname(path)])files.set('/picatinny/'+path.replaceAll('\\','/'),await readFile('dist/'+path));
}
const runs=[];
for(const limited of [false,true]){
  const requests=[],errors=[];
  const rate=limited?1250000:0,latency=limited?70:0;
  const server=createServer(async(req,res)=>{
    const path=req.url.endsWith('/')?req.url+'index.html':req.url;
    if(path==='/favicon.ico')return res.writeHead(204).end();
    const data=files.get(path);
    if(!data||req.method!=='GET'){errors.push(path);return res.writeHead(404).end()}
    requests.push(path);
    if(latency)await delay(latency);
    res.writeHead(200,{'Content-Type':types[extname(path)],'Cache-Control':'no-store','Content-Length':data.length});
    if(!rate)return res.end(data);
    for(let i=0;i<data.length&&!res.destroyed;i+=65536){
      const chunk=data.subarray(i,i+65536);
      await delay(Math.ceil(chunk.length*1000/rate));
      res.write(chunk);
    }
    res.end();
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port+'/picatinny/es/';
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const browser=await b.newBrowserCDPSession();
    const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},hasTouch:true});
    const c=await p.context().newCDPSession(p);
    await c.send('Performance.enable');
    await c.send('Emulation.setCPUThrottlingRate',{rate:limited?4:1});
    const sample=async()=>{
      const pageHeap=(await c.send('Performance.getMetrics')).metrics.find(m=>m.name==='JSHeapUsedSize').value;
      const pids=(await browser.send('SystemInfo.getProcessInfo')).processInfo.map(p=>p.id).filter(n=>Number.isSafeInteger(n)&&n>0);
      if(process.platform!=='win32')return {pageHeap};
      const {stdout}=await promisify(execFile)('powershell.exe',['-NoProfile','-Command',
        '(Get-Process -Id '+pids.join(',')+' -ErrorAction SilentlyContinue | Measure-Object -Property PrivateMemorySize64 -Sum).Sum'],{windowsHide:true});
      const privateBytes=Number(stdout.trim());
      assert(privateBytes>0);
      return {pageHeap,privateBytes};
    };
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('request',r=>{if(!r.url().startsWith(new URL(url).origin+'/')&&!r.url().startsWith('blob:'))errors.push(r.url())});
    p.setDefaultTimeout(120000);
    const start=performance.now();
    await p.goto(url);await p.waitForSelector('#download:enabled');
    const readyMs=performance.now()-start;
    await p.selectOption('#cadFormat','step');
    const before=await sample();
    assert(!requests.some(s=>/replicad|step\.worker/.test(s)));
    const t=performance.now(),samples=[];
    let active=true;
    const sampling=(async()=>{while(active){samples.push(await sample());await delay(400)}})();
    let stepMs,file;
    try{
      const [d]=await Promise.all([p.waitForEvent('download'),p.tap('#download')]);
      stepMs=performance.now()-t;
      file=await readFile(await d.path());
    }finally{active=false;await sampling}
    assert.match(file.toString(),/END-ISO-10303-21;/);
    assert.equal(requests.filter(s=>/replicad.*wasm/.test(s)).length,1);
    assert.deepEqual(errors,[]);
    const after=await sample();
    const peak=Math.max(...[before,...samples,after].map(s=>s.privateBytes||0));
    const result={version:b.version(),bytesPerSecondPerResponse:rate,latency,cpu:limited?4:1,
      readyMs,stepMs,stepBytes:file.length,before,after,peak,samples,requests};
    runs.push(result);
    console.log({limited,readyMs,stepMs,peak});
  }finally{await b.close();server.close()}
}
await mkdir('artifacts/p3-6',{recursive:true});
await writeFile('artifacts/p3-6/measure.json',JSON.stringify(runs,null,2));
