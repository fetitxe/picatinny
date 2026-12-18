import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
import standaloneCode from 'ajv/dist/standalone/index.js';
import { setTimeout as delay } from 'node:timers/promises';

const dir = new URL('../src/generated/',import.meta.url);
await mkdir(dir,{recursive:true});
for (const version of [1,2,3,4]) {
  const name = version===4 ? 'project-v4' : version===3 ? 'assembly-v3' : 'rail-v'+version;
  const schema = JSON.parse(await readFile(new URL('../public/'+name+'.schema.json',import.meta.url)));
  const ajv = new Ajv2020({ code: { source: true, esm: true }, strict: true });
  const code = standaloneCode(ajv,ajv.compile(schema));
  // Concurrent test and build jobs must never import a partially written module.
  const file = 'validate'+version+'.js';
  const destination = new URL(file,dir);
  const previous = await readFile(destination,'utf8').catch(error=>{
    if (error.code!=='ENOENT') throw error;
  });
  if (previous===code) continue;
  const temporary = new URL(file+'.'+process.pid+'.tmp',dir);
  await writeFile(temporary,code);
  for (let attempt=0;;attempt++) {
    try { await rename(temporary,destination); break; }
    catch (error) {
      if (attempt===5 || !['EPERM','EBUSY'].includes(error.code)) throw error;
      await delay(20*(attempt+1));
    }
  }
}
