import {centerCases} from './center-cases.mjs';
import { dualCases } from './dual-cases.mjs';
import { metricCases } from './metric-cases.mjs';
import { lidCases } from './lid-cases.mjs';
import { hookCases } from './hook-cases.mjs';
import { bracketCases } from './bracket-cases.mjs';
import { bar,endCases } from './end-cases.mjs';
import { contours } from '../src/ends.js';
import { stripCases } from './strip-cases.mjs';
import { defaultClamp,resolveDesign,closure } from '../src/assembly.js';
import { tubeDefaults,bridgeSpec } from '../src/tube.js';
import { defaultZones } from '../src/zones.js';
import { newDesign } from '../src/project.js';
import { withStop } from '../src/auxiliary.js';
import { defaultLugs } from '../src/lugs.js';
import { addBlock,changeItem,switchLayout,changeGeneral } from '../src/fixings.js';
import { kinds, circular, createBlock } from '../src/fixing-catalog.js';
import { faceKinds } from '../src/face-catalog.js';
import { faceSide } from '../src/tripart.js';
import { stepTarget } from '../src/step-shapes.js';

const basic = {...defaultClamp(),adjustment:null};
const segmented = {...basic,zones:defaultZones()};
const sample = {...switchLayout(segmented,true),control:'cam',clampLength:'60',
  zones:{...defaultZones(),count:3,span:'14'}};
const expanded = {...newDesign().rail,base:'expanded',width:'64'};
const {leftProfile,rightProfile,...straight}=expanded;
const saddle = {...expanded,value:'12',tube:{...tubeDefaults(),x:'-22',band:true}};
export const assembly = withStop(withStop({rail:saddle,clamp:sample},'left',true),'right',true);
export const lugs = {rail:addBlock({...newDesign().rail,base:'lugs',lugs:defaultLugs()},'amps')};

export function* axialCases() {
  const base = newDesign().rail;
  const drill = (value,b={},options={})=>addBlock({...base,value,...options},{...createBlock('axial'),...b});
  for (const metric of ['M3','M4']) for (const datum of ['floor','crest']) {
    for (const count of [2,5,13]) yield ['axial-'+metric+datum+count,
      {rail:drill(String(count),{count:2,metric,datum})}];
    yield ['axial-between-'+metric+datum,{rail:changeItem(drill('6',{metric,datum}),'axial','p1',{x:'0'})}];
  }
  yield ['axial-one',{rail:drill('1',{}, {thickness:'0.01',adjustment:'-0.2'})}];
  yield ['axial-long',{rail:drill('64',{count:2},{adjustment:'0.4'})}];
  yield ['axial-extra',{rail:changeItem(drill('57',{}, {driver:'length'}),'axial','p1',{x:'-22.3'})}];
  for (const [i,body] of [basic,switchLayout(basic,true),segmented,switchLayout(segmented,true)].entries()) {
    for (const control of ['standard','knob','cam']) {
      const clamp = control==='standard'?body:{...body,control};
      const pair = {rail:drill('9',{count:2}),clamp};
      yield ['axial-'+control+i,withStop(withStop(pair,'left',true),'right',true)];
    }
  }
}

export function* cases() {
  yield* centerCases();
  yield* dualCases();
  yield* metricCases();
  yield* lidCases();
  yield* hookCases();
  yield* bracketCases();
  yield* endCases();
  // Regression for elliptic pcurves near the nose of a long extrusion.
  // Exercise both signs at 64 slots, with and without surplus length.
  for (const [value,lengths] of [
    ['640.4864',[5,6.25,7,8,10,40,70,85,88,89,90,92.4444,95,99.9999,100]],
    ['643.3457',[5.0001,5.5555,6.5555,6.6142,6.6143,6.6144,6.6145,6.9944,7.0001,7.1256,
      7.9943,7.9944,7.9945,7.9999,8.0001,8.1666,8.1667,8.1668,9.1022,10.1314,14.45,
      17.75,28.001,42.9532,76.3333,90.0001,97.2222,100]],
  ]) for (const n of lengths) {
    yield ['nose-'+value+'-'+n,{rail:bar({driver:'length',value,left:'free',right:'free',
      leftLength:String(n),rightLength:String(n)})}];
  }
  yield* axialCases();
  yield* stripCases();
  yield ['default',newDesign()];
  yield ['assembly',assembly];
  yield ['lugs',lugs];
  yield ['long',{rail:{...straight,value:'64',left:'stop',right:'free'}}];
  yield ['neartangent',{rail:{...expanded,tube:{...tubeDefaults(),band:true,diameter:'15',chord:'14.9999'}}}];
  for (const [i,body] of [basic,switchLayout(basic,true),segmented,switchLayout(segmented,true)].entries()) {
    for (const type of ['standard','knob','cam']) {
      const clamp = type==='standard'?body:{...body,control:type};
      yield [type+i,{clamp}];
    }
  }
  const families = [...kinds,...faceKinds];
  const wide = {...expanded,value:'10',width:'84',thickness:'20'};
  for (const kind of circular) {
    const rail = addBlock(wide,{...createBlock('amps'),kind,angle:90});
    yield ['pattern-'+kind,{rail}];
  }
  for (const kind of ['holes','ties','magnet']) {
    const twice = base=>addBlock(addBlock(base,kind),kind);
    yield ['repeat-rail-'+kind,{rail:twice(wide)}];
    yield ['repeat-clamp-'+kind,{clamp:twice({...basic,clampLength:'100',clampWidth:'76',clampHeight:'27'})}];
  }
  for (const [i,a] of families.entries()) for (const b of families.slice(i+1)) {
    const body = {...basic,clampLength:'180',clampWidth:'76',clampHeight:'27'};
    yield ['rail-'+a+'-'+b,{rail:[a,b].reduce(addBlock,wide)}];
    yield ['clamp-'+a+'-'+b,{clamp:[a,b].reduce(addBlock,body)}];
  }
  for (const [i,metric] of ['M3','M5'].entries()) for (const kind of families) {
    const blank = {...wide,adjustment:i?'0.4':'-0.2',value:'14'};
    const rail = addBlock(blank,kind), block = rail.blocks[0], changes = {};
    if (block.metric) changes.metric = metric;
    if (kind==='slots') changes.travel = i?'100':'0.01';
    if (kind==='tape') changes.span = i?'100':'0.1';
    if ('angle' in block && !i) changes.angle = 90;
    if (kind!=='amps' && 'count' in block) changes.count = 1;
    yield ['limit-'+kind+i,{rail:changeGeneral(rail,kind,changes)}];
  }
  yield ['lugs-mixed',{rail:['nuts','straps'].reduce(addBlock,
    {...newDesign().rail,base:'lugs',lugs:defaultLugs(),thickness:'7'})}];
  yield ['tube-magnet',{rail:addBlock({...saddle,thickness:'7'},'magnet')}];
  yield ['six',{clamp:{...switchLayout(segmented,true),zones:{...defaultZones(),count:6},
    control:'knob',clampLength:'67'}}];
  yield ['offset',{clamp:{...basic,split:'1.2'}}];
  for (const kind of families) {
    const rail = addBlock({...expanded,width:'84',thickness:'20'},kind);
    const clamp = addBlock({...basic,clampLength:'100',clampWidth:'76',clampHeight:'27'},kind);
    yield ['rail-'+kind,{rail}];
    yield ['clamp-'+kind,{clamp}];
  }
}

// Expected axes from the resolved features, independent of the CAD operations.
export function references(design,meshes) {
  const resolved = resolveDesign(design);
  const {spec,clamp} = resolved;
  return resolved.inventory.parts.map((entry,i)=>{
    const {id,owner,side,origin:[x]} = entry;
    const target = stepTarget(resolved,entry);
    const cylinders = [],cones = [];
    const hook = id==='clamp_a' && clamp.hook;
    const wall = id==='clamp_a' && clamp.wall;
    if (wall?.hole) cylinders.push([1,x+wall.hole.x,wall.hole.z,wall.hole.radius]);
    let cuts = [];
    if (owner==='rail') {
      if (id==='rail') for (const [sign,end] of [[-1,spec.left],[1,spec.right]]) {
        if (!end.smooth) continue;
        const {plan,roof}=contours(end);
        const station = c=>sign*(spec.length/2+c.u);
        for (const c of plan) for (const flank of [-1,1]) cylinders.push([2,station(c),flank*c.v,c.r]);
        if (roof[0].r) cylinders.push([1,station(roof[0]),roof[0].v,roof[0].r]);
      }
      if (spec.tube) cylinders.push([0,0,spec.tube.z,spec.tube.r]);
      cuts = id==='tube_bridge'?bridgeSpec(spec.tube).cuts:spec.cuts;
    } else if (id!=='hook_lid') {
      const at = x+(owner==='clamp'?clamp.zones?.locator.x??0:0);
      const bolt=owner==='clamp'?clamp.closure:closure;
      cylinders.push([1,at,bolt.z,bolt.bore/2]);
      if (owner==='clamp') {
        if (side<0 && !clamp.drive) cylinders.push([1,at,bolt.z,bolt.headPocket/2]);
        if (clamp.raised) {
          const high=x+clamp.raised.x;
          cylinders.push([1,high,clamp.raised.z,bolt.bore/2]);
          if (side<0) cylinders.push([1,high,clamp.raised.z,bolt.headPocket/2]);
        }
        cuts = clamp.cuts.filter(p=>faceSide(clamp,p.y)===side);
      }
    }
    for (const p of cuts) {
      const u = p.x+(owner==='clamp'?x:0);
      for (const t of p.openings??[p]) {
        if (!t.radius) continue;
        const a = (t.angle??0)*Math.PI/180;
        for (const d of t.travel?[-t.travel/2,t.travel/2]:[0]) {
          cylinders.push([2,u+(p.face?t.x:0)+d*Math.cos(a),p.y+(p.face?t.y:0)+d*Math.sin(a),t.radius]);
        }
      }
      if (p.kind==='counterbore' || p.kind==='axial') cylinders.push([2,u,p.y,p.rim]);
      if (p.kind==='countersink') cones.push([u,p.y,p.rim,target.max[2]-(id==='rail'?9.3218:0)]);
    }
    const small=owner==='clamp' && id!=='hook_lid' && clamp.closure.metric==='M3' ?
      {at:x+(clamp.zones?.locator.x??0),side}:undefined;
    const raised=owner==='clamp' && clamp.raised ?
      {at:x+clamp.raised.x,metric:clamp.closure.metric,side}:undefined;
    return {id,small,raised,...(id==='hook_lid'?{lid:{...clamp.hook,origin:x}}:{}),...(hook?{hook:{...hook,origin:x}}:{}),...(wall?{wall:{...wall,origin:x,roof:clamp.top}}:{}),box:[...target.min,...target.max],volume:target.volume,cylinders,cones,
      axial:cuts.filter(p=>p.kind==='axial').map(p=>[p.x,p.radius,p.rim,p.seat]),
      ends:id==='rail'?[[-1,spec.left],[1,spec.right]].filter(([,e])=>e.smooth)
        .map(([sign,e])=>[sign,spec.length/2,e.length,e.rise]):[],
      grooves:id==='rail'?spec.centers:[],euler:meshes?.parts[i].stats.euler};
  });
}
