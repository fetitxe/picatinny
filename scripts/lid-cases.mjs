import { hookCases } from './hook-cases.mjs';

export function* lidCases() {
  for (const [key,d] of hookCases()) {
    const clamp={...d.clamp,hook:{...d.clamp.hook,lid:true}};
    yield [key.replace('hook-','lid-'),{...d,clamp}];
  }
}
