// Independent nominal control for the 3/8-inch receiver in ARRI Interfaces 2023-05.
// Compare with the drawing. No material process, tolerance class or thread model.
import assert from 'node:assert/strict';

const radius = 15/2, pin = 3/2, travel = .4, major = 3/8*25.4;
const circle = (degrees,r=radius)=>[Math.cos(degrees*Math.PI/180)*r,Math.sin(degrees*Math.PI/180)*r];
const controls = [];
for (let i=0;i<4;i++) {
  const angle = 45*i;
  const [x,y] = circle(angle);
  const a = circle(angle+180,radius-travel/2);
  const b = circle(angle+180,radius+travel/2);
  const nominal = [-(a[0]+b[0])/2,-(a[1]+b[1])/2];
  assert(Math.hypot(nominal[0]-x,nominal[1]-y)<1e-10);
  assert(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-travel)<1e-10);
  controls.push({angle,x,y,returnX:-x,returnY:-y});
}
const inner = radius-travel/2-pin;
const outer = radius+travel/2+pin;
const separation = 2*(radius-travel/2)*Math.sin(Math.PI/8)-2*pin;
const margins = {
  radialToMajor:inner-major/2,
  pinSeparationLowerBound:separation,
  locatorDepth:5.2-4.8,
  threadDepth:12.5-12,
  outerRadius:outer,
};
assert(Object.values(margins).every(n=>n>0));
console.table(controls);
console.log(margins);
