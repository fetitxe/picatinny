import {defaultBracket} from './bracket.js';
import {defaultHook} from './hook.js';
import {ticks} from './reference.js';

const choices={bracket:defaultBracket,hook:defaultHook};

export function activeAttachment(body) {
  const active=Object.keys(choices).filter(k=>body[k]?.enabled);
  return active.length>1?'conflict':active[0]??'none';
}

// A single transaction preserves both drafts, including a disabled lid or
// a custom hole. A conflicting imported pair remains editable until chosen.
export function chooseAttachment(body,key) {
  if (key!=='none' && !Object.hasOwn(choices,key)) throw new Error('invalidFile');
  const next={...body};
  for (const [kind,init] of Object.entries(choices)) {
    const row=body[kind];
    if (kind===key) next[kind]={...(row??init()),enabled:true};
    else if (row?.enabled) {
      const values=kind==='hook'?[row.diameter,row.length,row.x??'0']:
        [row.length,row.height,row.thickness,...Object.values(row.point??{})];
      if (values.some(v=>ticks(v)===null)) return {incomplete:kind};
      next[kind]={...row,enabled:false};
    }
  }
  return {next};
}
