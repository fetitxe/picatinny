// Local YZ section, carried by A. The bridge rests on the two hook
// shoulders. Only the outer skirts straddle them, without a snap fit.
export const lidRules=Object.freeze({gap:.3,skirt:2,drop:4,bridge:3,under:11.3,lift:15});

export function resolveLid(h) {
  const {gap,skirt,drop,bridge,under,lift}=lidRules;
  const left=h.outer-gap-skirt,right=h.inner+gap+skirt;
  const z=h.roof+under;
  return {left,right,z,top:z+bridge,low:h.lip-drop,high:h.top-drop,lift};
}

// The exact vertical sweep has the same underside and a higher top.
// Each section at constant Y is a single connected interval in Z.
export function lidSection(h,sweep=false) {
  const {left:a,right:b,z,top,low,high,lift}=h.lid;
  const l=a+lidRules.skirt,r=b-lidRules.skirt;
  const cap=top+(sweep?lift:0);
  return [[a,low],[l,low],[l,h.lip],[h.outer+3,h.lip],[h.outer+3,z],
    [h.y,z],[h.y,h.top],[r,h.top],[r,high],[b,high],[b,cap],[a,cap]];
}

export function lidTarget(h,x) {
  const {left,right,z,top,low}=h.lid;
  const {skirt,drop,gap,bridge}=lidRules;
  const area=(right-left)*bridge+2*skirt*drop+
    (3+gap+skirt)*((z-h.lip)+(z-h.top));
  return {min:[x+h.lo,left,low],max:[x+h.hi,right,top],volume:h.length*area};
}
