// Independent coupon study. Compare chordal and tangent approximations of a
// circular seat. Quantify intrusion into a reference cylinder and floating
// point roundoff at full project Z, including near-vertical tangency.
import assert from 'node:assert/strict';

function trial(d,w) {
  const r = d/2, a = Math.asin(w/d), z0 = -9.3218-50-r;
  const n = Math.ceil(a/.0035), step = a/n;
  let previous = [0,Math.fround(z0+r)-z0];
  let min = Infinity, max = 0, area = 0;
  for (let i=0;i<=n;i++) {
    const t = i===n ? a : (i+.5)*step;
    const distance = i===n ? r : r/Math.cos(step/2);
    const y = Math.fround(distance*Math.sin(t));
    const z = Math.fround(z0+distance*Math.cos(t))-z0;
    const [u,v] = previous;
    assert(y>u);
    const s = Math.min(1,Math.max(0,-(u*(y-u)+v*(z-v))/((y-u)**2+(z-v)**2)));
    min = Math.min(min,Math.hypot(u+s*(y-u),v+s*(z-v))-r);
    max = Math.max(max,Math.hypot(y,z)-r);
    area += (y-u)*(v+z-2*r*Math.cos(a));
    previous = [y,z];
  }
  const exact = r*r*(a-Math.sin(a)*Math.cos(a));
  const analytical = exact + r*r*(2*n*Math.tan(step/2)-a);
  assert(min>-.00001 && max<.00005);
  assert(Math.abs(area-analytical)<.0001);
  return {d,w,n,min,max,areaError:area-exact,chordIntrusion:r*(1-Math.cos(step/2))};
}
const rows = [];
for (const d of [15,15.6719,20,25,29.5,35.4,40]) {
  for (const w of [8,12,Math.min(d-.0001,15.6718)]) rows.push(trial(d,w));
}
console.table(rows);
console.log({min:Math.min(...rows.map(p=>p.min)),max:Math.max(...rows.map(p=>p.max))});
