import { lidRules } from './lid.js';
import { sweptSection } from './hook.js';
import { post } from './bracket.js';
import * as THREE from 'three';
import { cam,knob,hexHead } from './controls.js';
import { closureZ } from './closure.js';

// A temporary inspection guide in assembly coordinates. It never joins
// the list of selectable parts or the buffers shared with the exporter.
export function cableGuide(h,x) {
  const c=h.cable, length=c.hi-c.lo;
  const root=new THREE.Group();
  const cable=new THREE.Mesh(new THREE.CylinderGeometry(c.radius,c.radius,length,64),
    new THREE.MeshStandardMaterial({color:0xe7983a,roughness:.65}));
  cable.rotation.z=Math.PI/2;
  const section=new THREE.Shape(sweptSection(c,64).map(([y,z])=>new THREE.Vector2(y-c.y,z-c.z)));
  const profile=new THREE.ExtrudeGeometry(section,{depth:length,bevelEnabled:false});
  profile.applyMatrix4(new THREE.Matrix4().set(0,0,1,-length/2,1,0,0,0,0,1,0,0,0,0,0,1));
  const sweep=new THREE.Mesh(profile,new THREE.MeshBasicMaterial({color:0xffbb60,transparent:true,
    opacity:.2,depthWrite:false,side:THREE.DoubleSide}));
  root.add(cable,sweep);
  const origin=new THREE.Vector3(x+h.x,c.y,c.z);
  const box=new THREE.Box3().setFromObject(root).translate(origin);
  return {root,origin,box,kind:'cable',lift:0,
    turn(percent) {
      this.lift=h.lid?lidRules.lift*Math.min(1,percent/50):0;
      const progress=h.lid?Math.max(0,percent-50)/50:percent/100;
      sweep.visible=!h.lid || percent>=50;
      cable.position.z=(c.start-c.z)*progress;
    },
    dispose(){for (const mesh of root.children) {mesh.geometry.dispose();mesh.material.dispose();}}
  };
}

export function postGuide(w,x) {
  const root=new THREE.Group();
  function add(radius,start,end,options) {
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,end-start,64),
      new THREE.MeshStandardMaterial(options));
    mesh.position.y=(start+end)/2;
    root.add(mesh);
  }
  add(post.radius,w.y-post.length,w.y,{color:0xe7983a,roughness:.5});
  add(post.tool,w.inner,-w.y+8,{color:0xffbb60,transparent:true,opacity:.35,depthWrite:false});
  const origin=new THREE.Vector3(x+w.hole.x,0,w.hole.z);
  const box=new THREE.Box3().setFromObject(root).translate(origin);
  return {root,origin,box,kind:'post',turn(){},dispose(){
    for (const mesh of root.children) {mesh.geometry.dispose();mesh.material.dispose();}
  }};
}

export function controlGuide(drive,x) {
  if(Array.isArray(x)) {
    if(x.length===1) return controlGuide(drive,x[0]);
    const guides=x.map(center=>controlGuide(drive,center));
    const root=new THREE.Group(),box=new THREE.Box3();
    for(const g of guides) {
      g.root.position.copy(g.origin);
      root.add(g.root);
      box.union(g.box);
    }
    return {root,origin:new THREE.Vector3(),box,turn:angle=>guides.forEach(g=>g.turn(angle)),
      dispose:()=>guides.forEach(g=>g.dispose())};
  }
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  const camMode = drive.key==='cam';
  const amber = new THREE.MeshStandardMaterial({color:0xe7983a,roughness:.65});
  const dark = new THREE.MeshStandardMaterial({color:0x535f64,roughness:.55});
  const metal = new THREE.MeshStandardMaterial({color:0xbfc6bf,roughness:.5});
  const reserve = new THREE.MeshBasicMaterial({color:0xffbb60,transparent:true,opacity:.18,
    side:THREE.DoubleSide,depthWrite:false});
  const outline = new THREE.LineBasicMaterial({color:0xffbb60,transparent:true,opacity:.72});
  const add = (parent,geometry,material,a,b,c=0)=>{
    const part = new THREE.Mesh(geometry,material);
    part.position.set(a,b,c);
    parent.add(part);
    return part;
  };
  const cylinder = (parent,r,from,to,mat,n=48)=>
    add(parent,new THREE.CylinderGeometry(r,r,to-from,n),mat,0,(to+from)/2);
  const a = -drive.half;
  cylinder(root,2,a-drive.tip,drive.seat,metal);
  cylinder(root,hexHead.flats/Math.sqrt(3),drive.seat,drive.seat+hexHead.height,metal,6).rotation.y=Math.PI/2;
  root.add(pivot);
  if (camMode) {
    cylinder(root,cam.radius,a-cam.washer,a,metal);
    cylinder(root,cam.plate,a-cam.washer-6,a-cam.washer,dark);
    cylinder(root,4,a-cam.washer-cam.axis,a-cam.washer-6,metal);
    pivot.position.y=a-cam.washer-cam.axis;
    const hub = cylinder(pivot,6,-6,6,amber);
    hub.rotation.x=Math.PI/2;
    const pin = cylinder(pivot,2.1,-6.1,6.1,dark);
    pin.rotation.x=Math.PI/2;
    const handle = new THREE.CapsuleGeometry(2.4,cam.arm-5,6,24);
    handle.rotateZ(-Math.PI/2);
    handle.scale(1,1,2.1);
    add(pivot,handle,amber,cam.arm/2,0);
    // Outer boundary of the swept plan including the pivot adjustment.
    const sector = new THREE.Shape();
    const r = cam.arm+cam.half;
    sector.absarc(0,cam.travel,cam.half,Math.PI,Math.PI/2,true);
    sector.lineTo(cam.arm,cam.travel+cam.half);
    sector.absarc(cam.arm,cam.travel,cam.half,Math.PI/2,0,true);
    sector.lineTo(r,-cam.adjust);
    sector.absarc(0,-cam.adjust,r,0,-Math.PI/2,true);
    sector.absarc(0,-cam.adjust-cam.arm,cam.half,-Math.PI/2,-Math.PI,true);
    sector.closePath();
    add(root,new THREE.ShapeGeometry(sector,48),reserve,0,pivot.position.y);
    const edge = new THREE.BufferGeometry().setFromPoints(sector.getPoints(48));
    const line = new THREE.Line(edge,outline);
    line.position.y=pivot.position.y;
    root.add(line);
  } else {
    cylinder(pivot,knob.boss,-knob.neck,0,dark);
    cylinder(pivot,knob.radius,-knob.height,-knob.neck,amber);
    for (let i=0;i<36;i++) {
      const t = i*Math.PI/18;
      const ridge = add(pivot,new THREE.BoxGeometry(.27,3,.18),dark,7.94*Math.sin(t),-7.75,7.94*Math.cos(t));
      ridge.rotation.y=t;
    }
    add(pivot,new THREE.BoxGeometry(4,.05,1),metal,5,-knob.height);
    cylinder(root,knob.radius,a-drive.open,a-knob.neck,reserve);
  }
  const b = new THREE.Box3(new THREE.Vector3(x-8,a-drive.open,closureZ-8),
    new THREE.Vector3(x+(camMode?cam.arm+cam.half:8),drive.half,closureZ+8));
  return {root,box:b,origin:new THREE.Vector3(x,0,closureZ),
    turn(degrees) {
      // Schematic angle only. The cam data sheet specifies total stroke,
      // not a displacement curve, so do not interpolate axial motion.
      if (camMode) pivot.rotation.z=-degrees*Math.PI/180;
      else {
        pivot.position.y=a-knob.travel*degrees/360;
        pivot.rotation.y=-degrees*Math.PI/180;
      }
    },
    dispose() {
      root.traverse(p=>p.geometry?.dispose());
      for (const mat of [amber,dark,metal,reserve,outline]) mat.dispose();
    },
  };
}
