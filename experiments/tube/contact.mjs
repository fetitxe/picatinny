// Independent study of two opposed cylindrical seats, before meshing.
// All lengths in millimetres. Does not read the generator or write a project.
import assert from 'node:assert/strict';
export function contact(d,w) {
  if (!(w>0 && w<d)) return;
  const r = d/2, half = w/2;
  const shoulder = Math.sqrt((r-half)*(r+half));
  const angle = Math.asin(w/d);
  const sag = half**2/(r+shoulder);
  // Circular segment removed from each rectangular blank.
  const area = r**2*angle-half*shoulder;
  const extra = w*sag-area;
  return {d,w,sag,area,extra,opening:2*shoulder};
}
const rows = [];
for (const d of [15,15.6718,15.6719,20,25,29.5,35.4,40]) {
  for (const w of [8,12,15.6718]) {
    const target = contact(d,w);
    if (!target) {
      assert(w>=d);
      rows.push({d,w,invalid:true});
      continue;
    }
    const {sag,extra,opening} = target;
    assert(Math.abs(2*sag+opening-d)<1e-10);
    // Independent midpoint quadrature of the extra thickness.
    const n = 100000;
    let integral = 0;
    for (let i=0;i<n;i++) {
      const y = w*((i+.5)/n-.5);
      integral += d/2-Math.sqrt((d/2)**2-y*y);
    }
    assert(Math.abs(extra-integral*w/n)<.00001);
    rows.push({d,w,sag,extra,opening});
  }
}
assert.equal(contact(15,15.6718),undefined);
assert.equal(contact(25,25),undefined);
assert(Math.abs(contact(25,15.6718).sag-2.761)<.0001);
assert.equal(contact(15,12).sag,3);
console.table(rows);
