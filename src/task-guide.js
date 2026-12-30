import {examples,p1Examples} from './generated/examples.js';
import {collection,review} from './generated/guide.js';
import {parseDesign} from './project.js';
import {parseLibrary} from './library.js';
import {projectInventory} from './inventory.js';

// Each row describes a task, its visible result and the measurements to bring.
// Definitions come from the existing examples, never from the user's entries.
const rows=[
  ['surface','bridge-false-0',
    ['Fijar un Raíl a un tubo','Raíl para tubo de Ø25 mm con puente inferior y dos pasos para bridas.','Diámetro exterior del tubo, ancho y grosor de las bridas y espacio para el puente.'],
    ['Mount a Rail on a tube','Rail for a Ø25 mm tube with a lower bridge and two tie passages.','Tube outside diameter, tie width and thickness, and space for the bridge.']],
  ['surface','p2-5b',
    ['Usar un panel con paso de 20 mm','Tres fijaciones centrales y una Mordaza segmentada con dos cierres M4.','Paso entre centros del panel, longitud disponible y altura libre para el segundo cierre.'],
    ['Use a panel with 20 mm pitch','Three centre fastenings and a segmented Clamp with two M4 closures.','Panel hole pitch, available length and clearance for the second closure.']],
  ['surface','fixings',
    ['Combinar tornillos y bridas','Base de 50 mm con cuatro pasantes M4 en patrón AMPS y dos pasos para bridas.','Distancias entre centros, anchura de la placa y sección de la brida.'],
    ['Combine screws and cable ties','A 50 mm base with four AMPS M4 through holes and two tie passages.','Hole spacing, plate width and tie cross-section.']],
  ['surface','faces',
    ['Alojar cinta adhesiva e imanes','Un rebaje para cinta y dos para imanes en la cara inferior del Raíl.','Ancho y grosor de la cinta, diámetro y espesor de los imanes y superficie plana disponible.'],
    ['Recess adhesive tape and magnets','One tape recess and two magnet pockets under the Rail.','Tape width and thickness, magnet diameter and thickness and available flat area.']],
  ['surface','lugs',
    ['Atornillar sobre orejetas','Cuatro pasantes M4 en patrón AMPS, uno por orejeta.','Separaciones en X e Y y espacio lateral para cada orejeta.'],
    ['Bolt through mounting lugs','Four AMPS M4 through holes, one per lug.','X and Y hole spacing and room for each lug.']],
  ['surface','p2-1d',
    ['Ampliar la base bajo las orejetas','Franja continua y cuatro orejetas con pasantes M4.','Ancho de la franja, salida desde cada borde y distancias entre centros.'],
    ['Extend the strip under the lugs','Continuous strip and four lugs with M4 through holes.','Strip width, projection from each edge and hole spacing.']],
  ['surface','mixed',
    ['Comparar tres perforaciones M3','Dos alojamientos cilíndricos, dos avellanados y dos pasantes sobre el eje del Raíl.','Diámetro y altura de la cabeza, distancia entre centros y espesor de la base.'],
    ['Compare three M3 openings','Two counterbores, two countersinks and two through holes on the Rail axis.','Head diameter and height, hole spacing and base thickness.']],
  ['surface','rail',
    ['Dejar espacio a un lado','Base asimétrica con un extremo libre y un extremo con tope.','Longitud de apoyo, espacio a cada lado y altura del tope.'],
    ['Leave clearance on one side','Asymmetric base with one free end and one integral stop.','Support length, clearance on each side and stop height.']],
  ['surface','p2-1e',
    ['Suavizar la entrada del Raíl','Raíl de seis ranuras con tope izquierdo y extremo libre derecho de perfil suave.','Longitud útil, prolongación de cada extremo y altura del resalte.'],
    ['Smooth the Rail entrance','Six-groove Rail with a left stop and a smooth free end on the right.','Usable length, end extensions and stop height.']],
  ['object','p2-3',
    ['Guiar un cable desde arriba','Gancho abierto en la mitad A para un cable de Ø5,7 mm.','Diámetro exterior del cable, longitud de apoyo y espacio libre encima.'],
    ['Guide a cable from above','Open hook on half A for a Ø5.7 mm cable.','Cable outside diameter, support length and clearance above it.']],
  ['object','p2-4',
    ['Cubrir un cable con una tapa','Gancho con tapa rígida separada. El cable y los tornillos quedan fuera del CAD.','Diámetro del cable y espacio vertical para retirar la tapa.'],
    ['Cover a cable with a lid','Hook with a separate rigid lid. Cable and screws are excluded from CAD.','Cable diameter and vertical space for lifting the lid.']],
  ['object','p2-2',
    ['Colocar un poste lateral','Escuadra a 90° con un pasante M4 en la mitad A.','Diámetro del poste, altura de su eje y acceso para la herramienta.'],
    ['Mount a post on the side','A 90° bracket with one M4 through hole on half A.','Post diameter, centre height and tool clearance.']],
  ['object','p2-6',
    ['Fijar una placa al cuerpo central','Mordaza tripartida con dos alojamientos para insertos M3 separados 20 mm.','Distancia entre centros de la placa, diámetro y longitud de los insertos.'],
    ['Attach a plate to the centre body','Three-piece Clamp with two M3 insert pockets 20 mm apart.','Plate hole spacing, insert diameter and length.']],
  ['object','p2-7',
    ['Preparar una interfaz para rótula comercial','Cuatro alojamientos para insertos M4 en patrón AMPS. La rótula se adquiere aparte.','Distancia entre centros, orientación de la placa y espacio de giro de la rótula.'],
    ['Prepare a commercial camera head interface','Four AMPS M4 insert pockets. The head is supplied separately.','Hole spacing, plate orientation and camera head rotation clearance.']],
  ['object','knob',
    ['Ajustar una Mordaza con pomo','Dos mitades segmentadas con espacio para el pomo.','Longitud de apoyo, separación entre zonas y diámetro libre de giro.'],
    ['Adjust a Clamp with a knob','Two segmented halves with clearance for the knob.','Support length, zone spacing and clear turning diameter.']],
  ['object','p2-5a',
    ['Situar un pasante en el lateral A','Mordaza tripartida segmentada con cierre M3 y un pasante M3 en A.','Posición del orificio del dispositivo y longitud de la zona de apoyo.'],
    ['Place a through hole on side A','Segmented three-piece Clamp with an M3 closure and one M3 hole on side A.','Device hole position and length of the supporting zone.']],
  ['set','assembly',
    ['Montar un Raíl y una Mordaza','Raíl de seis ranuras y Mordaza bipartida de 24 mm de largo.','Longitud del Raíl, huella del objeto y anchura libre para la Mordaza.'],
    ['Combine a Rail and a Clamp','Six-groove Rail and a 24 mm long two-piece Clamp.','Rail length, object footprint and available Clamp width.']],
  ['set','complete',
    ['Montar un conjunto en un tubo','Raíl, puente, Mordaza tripartida con leva y dos topes desmontables.','Diámetro exterior del tubo, anchura disponible y espacio para abrir la leva.'],
    ['Build an assembly on a tube','Rail, bridge, three-piece cam Clamp and two removable stops.','Tube outside diameter, available width and clearance to open the cam lever.']],
  ['set','p2-1c',
    ['Combinar dos topes y una leva','Raíl con dos alojamientos centrales y Mordaza tripartida segmentada.','Distancia entre anclajes, longitud entre topes y recorrido libre de la leva.'],
    ['Combine two stops with a cam lever','Rail with two centre counterbores and a segmented three-piece Clamp.','Anchor spacing, length between stops and cam lever clearance.']],
  ['set','alternate',
    ['Coordinar dos cierres y dos anclajes','Dos fijaciones M3 en el Raíl y dos cierres M4 en la Mordaza.','Separación de los anclajes, altura de cabeza y longitud de la Mordaza.'],
    ['Align two closures with two anchors','Two M3 Rail fastenings and two M4 Clamp closures.','Anchor spacing, head height and Clamp length.']],
  ['set','project',
    ['Combinar varias fijaciones','Oblongos y avellanados en el Raíl, insertos y tuercas en la Mordaza.','Centros de las fijaciones, recorrido de ajuste y medidas de insertos y tuercas.'],
    ['Combine several fastening types','Slots and countersinks on the Rail, inserts and nuts on the Clamp.','Fastening centres, adjustment travel and insert and nut dimensions.']],
];

export const tasks=rows.map(([group,id,es,en])=>({group,id,es,en}));
const individual={...examples,...p1Examples,...review};
let p2;
export function taskCopy(id) {
  if(Object.hasOwn(individual,id)) return parseDesign(individual[id]);
  p2??=new Map(parseLibrary(collection).map(e=>[e.id,e.project]));
  if(!p2.has(id)) throw new Error('invalidFile');
  return parseDesign(JSON.stringify(p2.get(id)));
}

export function taskGuide(t,open) {
  const el=id=>document.getElementById(id);
  const menu=el('taskChoice'), start=el('openTask'), error=el('taskError');
  const buttons=el('taskChoices').querySelectorAll('button');
  let group='surface';
  const lang=()=>document.documentElement.lang;
  const chosen=()=>tasks.find(task=>task.id===menu.value);
  function show() {
    error.textContent='';
    const task=chosen();
    const [title,result,inputs]=task[lang()];
    el('taskName').textContent=title;
    el('taskResult').textContent=result;
    el('taskInputs').textContent=inputs;
    try {
      const inventory=projectInventory(taskCopy(task.id));
      const n=inventory.parts.length;
      el('taskParts').textContent=t(inventory.scope)+' · '+(n===1?t('taskOne'):t('taskMany').replace('{n}',n));
      start.disabled=false;
    } catch {
      el('taskParts').textContent='';
      error.textContent=t('taskFailed');
      start.disabled=true;
    }
  }
  function select(key=group) {
    group=key;
    const before=menu.value;
    for(const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.task===group));
    menu.replaceChildren(...tasks.filter(task=>task.group===group).map(task=>new Option(task[lang()][0],task.id)));
    if([...menu.options].some(o=>o.value===before)) menu.value=before;
    show();
  }
  for(const button of buttons) button.onclick=()=>select(button.dataset.task);
  menu.onchange=show;
  start.onclick=()=>open(chosen(),taskCopy(menu.value));
  return select;
}
