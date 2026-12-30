import * as THREE from 'three';

// Only track edges shared by two smooth facets. Recompute the silhouette
// in the local frame as the orthographic camera or a guide moves.
export function edgeView(mesh,color) {
  const g=mesh.geometry, p=g.getAttribute('position'), index=g.index;
  const lines=new THREE.LineSegments(new THREE.EdgesGeometry(g,25),
    new THREE.LineBasicMaterial({color,transparent:true,opacity:.93,depthWrite:false}));
  const samples=[], pending=new Map(), normals=[], threshold=Math.cos(25*Math.PI/180);
  const a=new THREE.Vector3(), b=a.clone(), c=a.clone(), normal=a.clone();
  // Reference primitives can duplicate seam vertices for UVs.
  const weld=new Map(), ids=new Uint32Array(p.count);
  for (let i=0;i<p.count;i++) {
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e6)).join('/');
    if (!weld.has(key)) weld.set(key,i);
    ids[i]=weld.get(key);
  }
  for (let i=0;i<(index?.count??p.count);i+=3) {
    const u=ids[index?index.getX(i):i],v=ids[index?index.getX(i+1):i+1],w=ids[index?index.getX(i+2):i+2];
    THREE.Triangle.getNormal(a.fromBufferAttribute(p,u),b.fromBufferAttribute(p,v),
      c.fromBufferAttribute(p,w),normal);
    if (!normal.lengthSq()) continue;
    const face=normals.length;
    normals.push(normal.clone());
    visit(u,v,face);visit(v,w,face);visit(w,u,face);
  }
  function visit(u,v,face) {
    const key=Math.min(u,v)*p.count+Math.max(u,v);
    const prev=pending.get(key);
    if (prev===undefined) {pending.set(key,face);return;}
    pending.delete(key);
    const dot=normals[prev].dot(normals[face]);
    if (dot>threshold && dot<1-1e-10) samples.push(u,v,prev,face);
  }
  pending.clear();weld.clear();
  const surface=new THREE.BufferGeometry();
  surface.setAttribute('position',p);
  const indices=new THREE.BufferAttribute(new Uint32Array(samples.length/2),1).setUsage(THREE.DynamicDrawUsage);
  surface.setIndex(indices);
  const contour=new THREE.LineSegments(surface,lines.material);
  contour.frustumCulled=false;
  lines.add(contour);
  mesh.add(lines);
  const dir=new THREE.Vector3(), last=dir.clone(), rotation=new THREE.Quaternion();
  const facing=new Uint8Array(normals.length);
  return {lines,update(eye){
    if (!samples.length) return;
    dir.copy(eye).applyQuaternion(mesh.getWorldQuaternion(rotation).invert());
    if (dir.distanceToSquared(last)<1e-20) return;
    last.copy(dir);
    for(let i=0;i<normals.length;i++) facing[i]=normals[i].dot(dir)>1e-10;
    let count=0;
    for (let i=0;i<samples.length;i+=4) if (facing[samples[i+2]]!==facing[samples[i+3]]) {
      indices.array[count++]=samples[i];indices.array[count++]=samples[i+1];
    }
    indices.needsUpdate=true;
    surface.setDrawRange(0,count);
  },dispose(){
    lines.removeFromParent();lines.geometry.dispose();surface.dispose();lines.material.dispose();
  }};
}
