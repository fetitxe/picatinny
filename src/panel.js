import { minFeature,ticks,SCALE } from './reference.js';

// Mounting centers on an existing civil panel. This pitch is independent
// of the Rail grooves. The panel and its hardware are not generated.
export const panelPitch=20;
export const panelMinimum=(rim,n)=>(n-1)*Math.ceil((2*rim+minFeature-1e-9)/panelPitch)*panelPitch+2*(rim+minFeature);

// Try the widest centered span first. For fixed endpoints minimize the sum
// of squared deviations from equal spacing on the remaining usable sites.
// At most 33 sites and 8 points. Equal scores keep the lower X.
export function panelCenters(length,rim,n,usable) {
  const stride=Math.ceil((2*rim+minFeature-1e-9)/panelPitch);
  const steps=Math.floor((length-2*(rim+minFeature)+1e-9)/panelPitch);
  const known=new Map();
  function free(x) {
    if (!known.has(x)) known.set(x,usable(x));
    return known.get(x);
  }
  for (let span=steps;span>=stride*(n-1);span--) {
    const edge=span*panelPitch/2;
    if (!free(-edge) || !free(edge)) continue;
    let last=[{i:0,cost:0,xs:[-edge]}];
    for (let k=1;k<n-1 && last.length;k++) {
      const row=[];
      let best,j=0;
      for (let i=k*stride;i<=span-stride*(n-1-k);i++) {
        while (j<last.length && last[j].i<=i-stride) {
          const prior=last[j++];
          if (!best || prior.cost<best.cost) best=prior;
        }
        const x=i*panelPitch-edge;
        if (!best || !free(x)) continue;
        const delta=i*(n-1)-k*span;
        row.push({i,cost:best.cost+delta*delta,xs:[...best.xs,x]});
      }
      last=row;
    }
    if (last.length) return [...last.reduce((a,b)=>a.cost<=b.cost?a:b).xs,edge];
  }
  return [];
}

export function aligned(items) {
  const xs=items.filter(i=>!i.removed).map(i=>ticks(i.x));
  return xs.every(x=>x!=null && (x-xs[0])%(panelPitch*SCALE)===0);
}
