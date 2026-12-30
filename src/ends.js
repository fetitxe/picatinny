import { profile,section,toMM,topWidth } from './reference.js';

// The stock starts at local u=0, pointing outwards from the last body face.
// Curves are clockwise in (u, half-width) or (u, height). Both formats use
// these same tangent points. No extension changes the base or the grooves.
export const endRules = Object.freeze({minimum:5,land:2,corner:3,blend:1.2,roof:1.1,sole:1.1});
const W = toMM(section.outside)/2, H = toMM(topWidth)/2;
const q = Math.PI/2;
const arc = (u,v,r,a,b)=>({u,v,r,a,b});
const at = (c,t)=>[c.u+c.r*Math.sin(t),c.v+c.r*Math.cos(t)];
const start = c=>at(c,c.a), finish = c=>at(c,c.b);

export function contours(end) {
  const {length:L,rise} = end, {land,corner,blend:r,roof:R} = endRules;
  const run = L-land;
  if (end.kind==='stop') return {
    plan:[arc(L-corner,W-corner,corner,0,q)],
    roof:[[land,rise],[L,0]],fall:rise,inset:corner,
  };
  const inset = Math.min(3.7,.6*run), fall = Math.min(3,.5*run);
  // Common tangent between the blend leaving the land and the one
  // arriving vertically on the front plane. Use a reflected Z for the sole.
  function roundFront(level,drop,radius) {
    const a=Math.atan2(drop-radius,run-radius);
    return [arc(land,level-radius,radius,0,a),arc(L-radius,level-drop,radius,a,q)];
  }
  const plan=roundFront(W,inset,r);
  const roof=roundFront(0,fall,R);
  const lift=Math.min(2.4,.48*run);
  const sole=roundFront(toMM(section.clearance),lift,endRules.sole);
  return {plan,roof,sole,fall,inset,lift};
}

// Array points denote straight edges. Curved edges retain their centre
// and limiting angles for OCCT. STL uses chords of at most 1.5 degrees.
export function outline(chain,linear=false) {
  const result = [];
  for (const p of chain) {
    if (Array.isArray(p)) result.push(p);
    else {
      result.push(start(p));
      if (!linear) result.push(p);
      else {
        const n = Math.ceil((p.b-p.a)*120/Math.PI);
        for (let i=1;i<=n;i++) result.push(at(p,p.a+(p.b-p.a)*i/n));
      }
    }
  }
  return result;
}

export function endTools(spec,linear,emit) {
  for (const [sign,end] of [[-1,spec.left],[1,spec.right]]) {
    if (!end.smooth) continue;
    const {plan,roof,sole} = contours(end), L = end.length;
    const origin = sign*spec.length/2;
    const side = [...outline(plan,linear),[L+1,finish(plan.at(-1))[1]],
      [L+1,W+1],[start(plan[0])[0],W+1]];
    for (const flank of [-1,1]) emit(side,origin,sign,flank);
    function trim(chain,high,mirror) {
      const ramp=outline(chain,linear);
      const last=chain.at(-1), y=last.r?finish(last)[1]:last[1];
      emit([...ramp,[L+1,y],[L+1,high],[ramp[0][0],high]],origin,sign,0,mirror);
    }
    trim(roof,end.rise+1,1);
    if (sole) trim(sole,toMM(section.clearance)+1,-1);
  }
}

// Cross-sectional control independent of the boolean operations. Integrate
// the clipped trapezoids of the profile at each station along the extension.
function sectionArea(w,z,rise) {
  let total = Math.min(w,H)*Math.max(0,Math.min(rise,z));
  for (let j=1;j<5;j++) {
    const [a,lo] = profile[j-1], [b,hi] = profile[j];
    const h = Math.min(z,hi)-lo;
    if (h<=0) break;
    const last = a+(b-a)*h/(hi-lo);
    const low = Math.min(a,last), high = Math.max(a,last);
    total += h*(w>=high ? (a+last)/2 : w<=low ? w :
      w-(w-low)**2/(2*(high-low)));
  }
  return 2*total;
}

function segments(chain,linear) {
  const parts = outline(chain,linear);
  return parts.slice(1).map((p,i)=>{
    const prev = parts[i], [u,v] = prev.r ? finish(prev) : prev;
    if (p.r) return {u,to:finish(p)[0],height:x=>p.v+Math.sqrt(Math.max(0,p.r*p.r-(x-p.u)**2))};
    return {u,to:p[0],height:x=>v+(x-u)*(p[1]-v)/(p[0]-u)};
  });
}
function integrate(f,a,b,eps,depth=0) {
  const m = (a+b)/2, h = (b-a)/6;
  const fa = f(a), fm = f(m), fb = f(b);
  const rough = h*(fa+4*fm+fb);
  const fine = h/2*(fa+4*f((a+m)/2)+2*fm+4*f((m+b)/2)+fb);
  if (depth>=18 || Math.abs(fine-rough)<eps) return fine;
  return integrate(f,a,m,eps/2,depth+1)+integrate(f,m,b,eps/2,depth+1);
}
export function endLoss(end,linear) {
  if (!end.smooth) return 0;
  const {plan,roof,sole} = contours(end);
  const sides = segments(plan,linear), top = segments(roof,linear);
  const bottom=segments(sole??[],linear);
  const stops = [...new Set([0,...[...sides,...top,...bottom].flatMap(p=>[p.u,p.to])])].sort((a,b)=>a-b);
  const full = sectionArea(W,end.rise,end.rise);
  let loss = 0;
  for (let i=1;i<stops.length;i++) {
    const a=stops[i-1], b=stops[i], m=(a+b)/2;
    const width=sides.find(p=>p.u<=m && p.to>=m);
    const height=top.find(p=>p.u<=m && p.to>=m);
    const underside=bottom.find(p=>p.u<=m && p.to>=m);
    const cut = x=>{
      const w=width?.height(x)??W;
      return full-sectionArea(w,height?.height(x)??end.rise,end.rise)+
        (underside?sectionArea(w,-underside.height(x),0):0);
    };
    loss += integrate(cut,a,b,1e-6);
  }
  return loss;
}
