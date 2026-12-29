// Test-only entry, served instead of the editor in a separate preview page.
import { sampleInventory } from './inventory-fixture.js';
import { partsPanel } from '../src/parts-panel.js';
import { createViewer } from '../src/viewer.js';
import { exportInventory } from '../src/exports.js';
import { labels } from '../src/rail-strings.js';

const el = id=>document.getElementById(id);
const tr = {...labels.es,centerSample:'Centro de ensayo',extraSample:'Auxiliar de ensayo'};
let sample;
function save(scope) {
  const {name,data,type} = exportInventory(sample.plan,sample.model,scope);
  const a = document.createElement('a');
  a.download = name;
  a.href = URL.createObjectURL(new Blob([data],{type}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
const panel = partsPanel({viewer:()=>viewer,download:save,t:key=>tr[key]});
const viewer = createViewer(el('viewport'),el('axes'),{
  onPick:panel.pick,onRotate:()=>{},onLost:()=>{throw new Error('context lost');},
});
el('download').onclick = ()=>save(sample.plan.scope);
el('download').disabled = false;
// This isolated entry replaces editor.js, including its transition from static HTML.
document.documentElement.classList.add('editor-ready');
window.loadSample = count=>{
  sample = sampleInventory(count);
  panel.sync(sample.plan,true);
  panel.present(false);
  if (!el('stl-sample_center').disabled) throw new Error('pending');
  panel.setModel(sample.model);
  panel.present(true);
  viewer.frame('top');
  return viewer.memory();
};
