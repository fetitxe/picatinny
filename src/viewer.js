import * as THREE from 'three';
import { edgeView } from './edge-view.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { shiftX, shiftY, shiftZ } from './inspection.js';
import { sectionMesh,sectionState } from './section.js';
import { controlGuide,postGuide,cableGuide } from './control-view.js';

const directions = { iso: [44, -68, 51], top: [0, 0, 1], bottom: [0, 0, -1], front: [0, -1, 0], end: [1, 0, 0] };
const basis = [[1,0,0], [0,1,0], [0,0,1]];

export function createViewer(container, axes, { onRotate, onLost, onPick, onRestore, onVisibility, onMount, onGuide }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  renderer.localClippingEnabled = true;
  canvas.tabIndex = 0;
  canvas.setAttribute('role','img');
  container.append(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,0.1,4000);
  camera.up.set(0,0,1);
  camera.position.set(...directions.iso);
  const orbit = new OrbitControls(camera, canvas);
  orbit.minZoom = 0.3;
  orbit.maxZoom = 12;
  orbit.zoomToCursor = true;
  orbit.screenSpacePanning = true;
  const light = new THREE.DirectionalLight(0xfffdf3, 2.45);
  light.position.set(-5,-4,9);
  const fill = new THREE.DirectionalLight(0xe4f1ff, 1.15);
  fill.position.set(6,5,4);
  scene.add(new THREE.HemisphereLight(0xf6f7ee,0x959b91,1.55), light, fill);

  const grid = new THREE.GridHelper(240,48,0x899787,0x758275);
  grid.rotation.x = Math.PI/2;
  grid.position.z = -2.05;
  grid.material.transparent = true;
  grid.material.opacity = 0.16;
  grid.material.depthWrite = false;
  scene.add(grid);
  const material = new THREE.MeshStandardMaterial({ color: 0xc3cab7, roughness: 0.72, flatShading: true,
    polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:1 });
  const outline = new THREE.LineBasicMaterial({ color: 0x384332, transparent: true, opacity: .74 });
  const plane = new THREE.Plane();
  const clipped = [plane];
  const cutOutline = outline.clone();
  cutOutline.clippingPlanes = clipped;
  const rim = new THREE.LineBasicMaterial({color:0x6a3919});
  const cap = new THREE.MeshBasicMaterial({color:0xffc178,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  const bodies = [];
  let guide, showGuide = true;
  let view = {mode:'mounted'}, hidden = [], selected = null;
  let visible = false, preset = 'iso', applying = false;
  const axisGroups = [...axes.querySelectorAll('g')];
  const direction = new THREE.Vector3();

  let edgesOnly=false;
  const ink=new Map();
  function style(mesh,reference=false) {
    mesh.material.visible=!edgesOnly;
    if (!reference) {
      mesh.children[0].visible=!edgesOnly;
      if (mesh.cap) { mesh.cap.material.visible=!edgesOnly; rim.color.setHex(edgesOnly?0xf9bc69:0x6a3919); }
    }
    if (!edgesOnly) {
      if (ink.has(mesh)) ink.get(mesh).lines.visible=false;
      return;
    }
    if (!ink.has(mesh)) ink.set(mesh,edgeView(mesh,0xe2edd4));
    const {lines}=ink.get(mesh);
    lines.visible=true;
    lines.material.color.setHex(reference?0x88dced:mesh.name===selected?0xffab56:0xe2edd4);
    lines.material.clippingPlanes=mesh.material.clippingPlanes;
  }
  function styleGuide() {
    guide?.root.traverse(o=>{if(o.isMesh) style(o,true);});
  }
  function render() {
    if (edgesOnly) {
      camera.getWorldDirection(direction).negate();
      for (const [mesh,wire] of ink) if (mesh.visible) wire.update(direction);
    }
    grid.visible = !edgesOnly && visible && camera.position.z > orbit.target.z + 1;
    axes.style.display = visible ? '' : 'none';
    renderer.render(scene, camera);
    for (let i=0; i<3; i++) {
      const group = axisGroups[i];
      direction.set(...basis[i]).transformDirection(camera.matrixWorldInverse);
      const {x,y} = direction;
      group.style.display = Math.hypot(x,y) < .15 ? 'none' : '';
      const [line, text] = group.children;
      line.setAttribute('x2', x*21);
      line.setAttribute('y2', -y*21);
      text.setAttribute('x', x*30);
      text.setAttribute('y', -y*30);
    }
  }

  let aspect = 1, size = [40,24,4];
  function fit() {
    // At nominal zoom keep all eight corners in frame, even after a free rotation.
    // The projected span is the box's support width along each camera axis.
    const span = axis => {
      direction.set(...axis).applyQuaternion(camera.quaternion);
      return size[0]*Math.abs(direction.x) + size[1]*Math.abs(direction.y) + size[2]*Math.abs(direction.z);
    };
    const height = Math.max(span(basis[1]), span(basis[0])/aspect)*1.24;
    camera.top = height/2;
    camera.bottom = -height/2;
    camera.right = height*aspect/2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
  }
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    aspect = w/h;
    fit();
    render();
  }

  function frame(next = preset || 'iso') {
    applying = true;
    preset = next;
    orbit.target.set(0,0,0);
    camera.zoom = 1;
    camera.position.set(...directions[next]).normalize().multiplyScalar(1200);
    if (next==='top' || next==='bottom') camera.position.y = -.002;
    // Keep Z as the orbit pole. OrbitControls offsets an exact pole by its epsilon.
    orbit.update();
    applying = false;
    onRotate(preset);
    resize();
  }
  function change() {
    if (applying) return;
    if (preset && camera.position.clone().sub(orbit.target).normalize()
      .dot(direction.set(...directions[preset]).normalize()) < .99999) {
      preset = null;
      onRotate();
    }
    fit();
    render();
  }
  function key(event) {
    if (event.key==='Escape') { onMount?.(); return; }
    if (!['+','=','-','Home'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') { frame(); onRotate(preset); return; }
    camera.zoom = THREE.MathUtils.clamp(camera.zoom * (event.key === '-' ? 1/1.15 : 1.15),
      orbit.minZoom, orbit.maxZoom);
    camera.updateProjectionMatrix();
    render();
  }
  function removeCap(body) {
    if (!body.cap) return;
    body.remove(body.cap);
    body.cap.children[0].geometry.dispose();
    body.cap.geometry.dispose();
    body.cap.material.dispose();
    body.cap = null;
  }
  function updateCut(body,state) {
    const cut = state==='cut';
    body.material.clippingPlanes = cut?clipped:null;
    body.children[0].material = cut?cutOutline:outline;
    if (!cut) return removeCap(body);
    const key = [view.axis,view.position,view.keep].join('/');
    if (body.cap?.key!==key) {
      removeCap(body);
      const {vertices,faces,lines} = sectionMesh(body.geometry.attributes.position.array,
        body.geometry.index.array,view);
      const surface = new THREE.BufferGeometry();
      surface.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      surface.setIndex(faces);
      const border = new THREE.BufferGeometry();
      border.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
      body.cap = new THREE.Mesh(surface,cap.clone());
      body.cap.name = body.name;
      body.cap.key = key;
      body.cap.add(new THREE.LineSegments(border,rim));
      body.add(body.cap);
    }
    body.cap.children[0].material.color.setHex(edgesOnly?0xf9bc69:0x6a3919);
    body.cap.material.color.setHex(body.name===selected?0xf6994b:0xffc178);
  }
  function clear() {
    for (const wire of ink.values()) wire.dispose();
    ink.clear();
    if (guide) {
      scene.remove(guide.root);
      guide.dispose();
      guide = null;
    }
    onGuide?.(false);
    for (const body of bodies) {
      removeCap(body);
      scene.remove(body);
      body.geometry.dispose();
      body.children[0].geometry.dispose();
      body.material.dispose();
    }
    bodies.length = 0;
    visible = false;
  }
  function display(nextHidden = [],nextSelected = null) {
    hidden = nextHidden;
    selected = nextSelected;
    const box = new THREE.Box3();
    const lift=guide && showGuide && view.mode==='mounted' &&
      !bodies.some(b=>b.entry?.owner==='clamp' && hidden.includes(b.name)) ? guide.lift : 0;
    for (const body of bodies) {
      const shown = !hidden.includes(body.name);
      const state = shown ? sectionState(body.stats,view) : 'empty';
      body.visible = state!=='empty';
      updateCut(body,state);
      style(body);
      body.material.emissive.setHex(body.name===selected ? 0x433623 : 0);
      body.position.set(shiftX(body.entry,view),shiftY(body.entry,view),shiftZ(body.entry,view));
      if (shown && lift && body.entry?.role==='lid') {
        box.union(body.geometry.boundingBox);
        body.position.z+=lift;
      }
      // Keep framing stable while sweeping the plane past a part boundary.
      if (shown) box.union(body.geometry.boundingBox.clone().translate(body.position));
    }
    visible = bodies.some(b=>b.visible);
    if (guide) {
      const available = view.mode==='mounted' && !bodies.some(b=>b.entry?.owner==='clamp' && !b.visible);
      guide.root.visible = available && showGuide;
      onGuide?.(available,guide.kind);
      if (guide.root.visible) box.union(guide.box);
    }
    if (!box.isEmpty()) {
      const offset = box.getCenter(new THREE.Vector3()).negate();
      size = box.getSize(new THREE.Vector3()).toArray();
      for (const body of bodies) body.position.add(offset);
      if (guide) guide.root.position.copy(guide.origin).add(offset);
      if (view.mode==='sectionView') {
        plane.normal.set(...basis[view.axis]).multiplyScalar(view.keep);
        plane.constant = -view.keep*(Math.fround(view.position)+offset.getComponent(view.axis));
      }
      grid.position.z = -size[2]/2-.05;
      grid.scale.setScalar(Math.max(1,Math.max(...size)/80));
      fit();
    }
    render();
    onVisibility?.(visible?'visible':box.isEmpty()?'hiddenParts':'emptyCut');
  }
  const ray = new THREE.Raycaster();
  let start;
  function down(e) {
    start = e.isPrimary && e.button===0 ? [e.clientX,e.clientY] : null;
  }
  function pick(e) {
    if (!onPick || !start || !e.isPrimary || Math.hypot(e.clientX-start[0],e.clientY-start[1])>4) return;
    start = null;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
    const targets = bodies.filter(b=>b.visible).flatMap(b=>b.cap?[b,b.cap]:[b]);
    const hit = ray.intersectObjects(targets,false).find(({object,point})=>
      !object.material.clippingPlanes || plane.distanceToPoint(point)>=-1e-6);
    if (hit) onPick(hit.object.name);
  }
  function lost(event) { event.preventDefault(); onLost(); }
  function restored() { onRestore?.(); }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  orbit.addEventListener('change', change);
  canvas.addEventListener('keydown', key);
  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointerup',pick);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  frame();
  return {
    setModel(model,hidden,selected,entries) {
      clear();
      view = {mode:'mounted'};
      const parts = model?.parts || (model ? [model] : []);
      for (const [index,part] of parts.entries()) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(part.positions.slice(), 3));
        geometry.setIndex(new THREE.BufferAttribute(part.indices.slice(), 1));
        geometry.computeBoundingBox();
        const body = new THREE.Mesh(geometry, material.clone());
        body.name = part.part;
        body.entry = entries?.[index];
        body.stats = part.stats;
        if (entries) body.material.color.setHex(entries[index].color);
        body.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), outline));
        bodies.push(body);
        scene.add(body);
      }
      display(hidden,selected);
    },
    display,
    setGuide(drive,x,enabled,degrees) {
      if (!drive) return;
      guide = drive.cable ? cableGuide(drive,x) : drive.hole ? postGuide(drive,x) : controlGuide(drive,x);
      scene.add(guide.root);
      styleGuide();
      showGuide = enabled;
      guide.turn(degrees);
      display(hidden,selected);
    },
    travel(enabled,degrees) {
      if (!guide) return;
      guide.turn(degrees);
      if (enabled===showGuide && !bodies.some(b=>b.entry?.role==='lid')) return render();
      showGuide = enabled;
      display(hidden,selected);
    },
    inspect(next) {
      view = next;
      display(hidden,selected);
    },
    setEdgesOnly(enabled) {
      edgesOnly=enabled;
      for (const body of bodies) style(body);
      styleGuide();
      render();
    },
    setEdges(visible) { outline.visible = cutOutline.visible = visible; render(); },
    setLabel(label) { canvas.setAttribute('aria-label', label); },
    frame(next) { frame(next); return preset; },
    memory() { return renderer.info.memory.geometries; },
    dispose() {
      observer.disconnect();
      canvas.removeEventListener('keydown', key);
      canvas.removeEventListener('pointerdown',down);
      canvas.removeEventListener('pointerup',pick);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      orbit.removeEventListener('change', change);
      orbit.dispose();
      clear();
      grid.dispose();
      material.dispose();
      outline.dispose();
      cutOutline.dispose();
      rim.dispose();
      cap.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
