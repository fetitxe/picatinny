import { profile,section,toMM,topWidth } from './reference.js';

// The stock starts at local u=0, pointing outwards from the last body face.
// Curves are clockwise in (u, half-width) or (u, height). Both formats use
// these same tangent points. No extension changes the base or the grooves.
export const endRules = Object.freeze({minimum:5,land:2,corner:3,blend:.35,roof:1});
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
  // External common tangent of equal circles. The nose ends normal to X.
  const a = Math.atan2(inset-r,run-r);
  const plan = [arc(land,W-r,r,0,a),arc(L-r,W-inset,r,a,q)];
  // Tangent from the top fillet to the exact tip height.
  const slope = Math.atan2(fall-R,run)+Math.asin(R/Math.hypot(run,fall-R));
  return {plan,roof:[arc(land,-R,R,0,slope),[L,-fall]],fall,inset};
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
    const {plan,roof} = contours(end), L = end.length;
    const origin = sign*spec.length/2;
    const side = [...outline(plan,linear),[L+1,finish(plan.at(-1))[1]],
      [L+1,W+1],[start(plan[0])[0],W+1]];
    for (const flank of [-1,1]) emit(side,origin,sign,flank);
    const high = end.rise+1;
    const ramp = outline(roof,linear);
    emit([...ramp,[L+1,ramp.at(-1)[1]],[L+1,high],[ramp[0][0],high]],origin,sign,0);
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
  const {plan,roof} = contours(end);
  const sides = segments(plan,linear), top = segments(roof,linear);
  const stops = [...new Set([0,...[...sides,...top].flatMap(p=>[p.u,p.to])])].sort((a,b)=>a-b);
  const full = sectionArea(W,end.rise,end.rise);
  let loss = 0;
  for (let i=1;i<stops.length;i++) {
    const a=stops[i-1], b=stops[i], m=(a+b)/2;
    const width=sides.find(p=>p.u<=m && p.to>=m);
    const height=top.find(p=>p.u<=m && p.to>=m);
    const cut = x=>full-sectionArea(width?.height(x)??W,height?.height(x)??end.rise,end.rise);
    loss += integrate(cut,a,b,1e-6);
  }
  return loss;
}
