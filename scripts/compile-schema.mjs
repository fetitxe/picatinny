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
  await generate('validate'+version+'.js',standaloneCode(ajv,ajv.compile(schema)));
}

// Validate the new groups alone. The envelope delegates support, stops and
// lugs to their existing readers, avoiding a second copy of every validator.
{
  const load = async name=>JSON.parse(await readFile(new URL('../public/'+name,import.meta.url)));
  const ajv = new Ajv2020({code:{source:true,esm:true},strict:true});
  ajv.addSchema(await load('project-v4.schema.json'),'project-v4.schema.json');
  const {$defs,properties} = await load('project-v7.schema.json');
  await generate('validateFaces.js',standaloneCode(ajv,ajv.compile({$defs,...properties.faces})));
  const tube = await load('project-v8.schema.json');
  await generate('validateTube.js',standaloneCode(ajv,ajv.compile(tube.properties.tube)));
  const tripart = await load('project-v9.schema.json');
  // The reader rejects duplicate (group, id) pairs even across different
  // sides. Avoid Ajv's CommonJS-only helper for uniqueItems on objects.
  delete tripart.properties.tripart.properties.pending.uniqueItems;
  await generate('validateTripart.js',standaloneCode(ajv,ajv.compile(tripart.properties.tripart)));
  for (const version of [12,13,14,15,16,17,18,19,20,21,22,23]) {
    const project = await load('project-v'+version+'.schema.json');
    // validRequests and consistentTargets enforce uniqueness on stable keys.
    delete project.properties.auxiliaries.uniqueItems;
    delete project.properties.clamp.properties.tripart.properties.pending.uniqueItems;
    await generate('validate'+version+'.js',standaloneCode(ajv,ajv.compile(project)));
  }
  const zones = await load('project-v10.schema.json');
  await generate('validateZones.js',standaloneCode(ajv,ajv.compile(zones.properties.zones)));
}

// Keep the P0 reference set stable for legacy readers and regression checks.
async function embed(names) {
  const entries = {};
  for (const name of names) {
    const json = await readFile(new URL('../public/example-'+name+'.json',import.meta.url),'utf8');
    entries[name] = JSON.stringify(JSON.parse(json));
  }
  return 'Object.freeze('+JSON.stringify(entries)+')';
}
const legacy = await embed(['rail','fixings','assembly','project']);
const current = await embed(['lugs','faces','knob','complete']);
await generate('examples.js','export const examples = '+legacy+';\nexport const p1Examples = '+current+';\n');

// Use the original P2 collection and the three single projects from the review.
// The guide works offline without loading anything into the personal library.
const p2=JSON.parse(await readFile(new URL('../public/collection-p2.json',import.meta.url),'utf8'));
const review={};
for(const name of ['bridge-false-0','mixed','alternate']) {
  const json=await readFile(new URL('../docs/pre-p3-'+name+'.json',import.meta.url),'utf8');
  review[name]=JSON.stringify(JSON.parse(json));
}
await generate('guide.js','export const collection='+JSON.stringify(JSON.stringify(p2))+
  ';\nexport const review=Object.freeze('+JSON.stringify(review)+');\n');

async function generate(file,code) {
  // Concurrent test and build jobs must never import a partially written module.
  const destination = new URL(file,dir);
  const previous = await readFile(destination,'utf8').catch(error=>{
    if (error.code!=='ENOENT') throw error;
  });
  if (previous===code) return;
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
