import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const directions = { iso: [44, -68, 51], top: [0, 0, 1], front: [0, -1, 0], end: [1, 0, 0] };
const basis = [[1,0,0], [0,1,0], [0,0,1]];

export function createViewer(container, axes, { onRotate, onLost, onPick }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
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
  const colors = {rail:0xc3cab7,clamp_a:0xd9aa79,clamp_b:0x9abcca};
  const bodies = [];
  let visible = false, preset = 'iso', applying = false;
  const axisGroups = [...axes.querySelectorAll('g')];
  const direction = new THREE.Vector3();

  function render() {
    grid.visible = visible && camera.position.z > orbit.target.z + 1;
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
    if (next === 'top') camera.position.y = -.002;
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
    if (!['+','=','-','Home'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') { frame(); onRotate(preset); return; }
    camera.zoom = THREE.MathUtils.clamp(camera.zoom * (event.key === '-' ? 1/1.15 : 1.15),
      orbit.minZoom, orbit.maxZoom);
    camera.updateProjectionMatrix();
    render();
  }
  function clear() {
    for (const body of bodies) {
      scene.remove(body);
      body.geometry.dispose();
      body.children[0].geometry.dispose();
      body.material.dispose();
    }
    bodies.length = 0;
    visible = false;
  }
  function display(hidden = [],selected = null) {
    const box = new THREE.Box3();
    for (const body of bodies) {
      body.visible = !hidden.includes(body.name);
      body.material.emissive.setHex(body.name===selected ? 0x433623 : 0);
      if (body.visible) box.union(body.geometry.boundingBox);
    }
    visible = !box.isEmpty();
    if (visible) {
      const offset = box.getCenter(new THREE.Vector3()).negate();
      size = box.getSize(new THREE.Vector3()).toArray();
      for (const body of bodies) body.position.copy(offset);
      grid.position.z = -size[2]/2-.05;
      grid.scale.setScalar(Math.max(1,Math.max(...size)/80));
      fit();
    }
    render();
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
    const hit = ray.intersectObjects(bodies.filter(b=>b.visible),false)[0];
    if (hit) onPick(hit.object.name);
  }
  function lost(event) { event.preventDefault(); onLost(); }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  orbit.addEventListener('change', change);
  canvas.addEventListener('keydown', key);
  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointerup',pick);
  canvas.addEventListener('webglcontextlost', lost);
  frame();
  return {
    setModel(model,hidden,selected) {
      clear();
      for (const part of model?.parts || (model ? [model] : [])) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(part.positions.slice(), 3));
        geometry.setIndex(new THREE.BufferAttribute(part.indices.slice(), 1));
        geometry.computeBoundingBox();
        const body = new THREE.Mesh(geometry, material.clone());
        body.name = part.part;
        body.material.color.setHex(colors[body.name] || 0xc3cab7);
        body.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), outline));
        bodies.push(body);
        scene.add(body);
      }
      display(hidden,selected);
    },
    display,
    setEdges(visible) { outline.visible = visible; render(); },
    setLabel(label) { canvas.setAttribute('aria-label', label); },
    frame(next) { frame(next); return preset; },
    memory() { return renderer.info.memory.geometries; },
    dispose() {
      observer.disconnect();
      canvas.removeEventListener('keydown', key);
      canvas.removeEventListener('pointerdown',down);
      canvas.removeEventListener('pointerup',pick);
      canvas.removeEventListener('webglcontextlost', lost);
      orbit.removeEventListener('change', change);
      orbit.dispose();
      clear();
      grid.dispose();
      material.dispose();
      outline.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
