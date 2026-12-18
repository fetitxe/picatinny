import { mkdir, readFile, writeFile } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
import standaloneCode from 'ajv/dist/standalone/index.js';

const dir = new URL('../src/generated/',import.meta.url);
await mkdir(dir,{recursive:true});
for (const version of [1,2,3]) {
  const name = version===3 ? 'assembly-v3' : 'rail-v'+version;
  const schema = JSON.parse(await readFile(new URL('../public/'+name+'.schema.json',import.meta.url)));
  const ajv = new Ajv2020({ code: { source: true, esm: true }, strict: true });
  const code = standaloneCode(ajv,ajv.compile(schema));
  await writeFile(new URL('validate'+version+'.js',dir),code);
}
