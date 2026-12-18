import { createRunner } from './runner.js';
import { createViewer } from './viewer.js';
import { encodeSTL } from './stl.js';
import { strings } from './strings.js';

const el = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('[data-view]')];
const activeMode = () => document.querySelector('[name=mode]:checked').value;
const langKey = 'picatinny.language';
let lang = 'es', viewer, unavailable = false, state = { status: 'pending', mode: activeMode() };
try { if (localStorage.getItem(langKey) === 'en') lang = 'en'; } catch { /* Optional preference */ }
const t = key => strings[lang][key];
const fmt = (n, decimals = 0) => new Intl.NumberFormat(lang, {
  maximumFractionDigits: decimals, useGrouping: 'always',
}).format(n);
function pressed(name) {
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === name)));
}

function paint() {
  const ok = state.status === 'ready';
  const stats = state.model?.stats;
  const status = unavailable ? 'error' : state.status;
  el('status').dataset.state = status;
  el('status').textContent = t(status);
  el('description').textContent = t(state.mode+'Help');
  el('download').disabled = !ok || unavailable;
  for (const control of [...buttons, el('center'), el('edges')]) control.disabled = !ok || unavailable;
  el('message').hidden = status !== 'error';
  const code = unavailable ? 'webgl' : state.code;
  el('issue').textContent = status === 'error'
    ? t(code === 'dimensions' ? 'mismatch' : code) || t('engine') : '';
  el('remedy').textContent = t(unavailable ? 'restore' : code === 'disconnected' ? 'correction' : 'retry');
  el('volume').textContent = ok ? fmt(stats.volume)+' mm³' : '—';
  el('surface').textContent = ok ? fmt(stats.area)+' mm²' : '—';
  el('face').textContent = ok ? fmt(stats.topArea)+' mm²' : '—';
  el('triangles').textContent = ok ? fmt(stats.triangles) : '—';
  el('topology').textContent = ok ? [t('closed'), t('one'), stats.vertices+' '+t('vertices'),
    stats.edges+' '+t('segments'), 'Euler = '+stats.euler].join(' · ') : '';
  el('timing').textContent = ok && !unavailable ? [t('revision')+' '+state.id, t('time')+' '+fmt(state.elapsedMs,2)+' ms',
    t('compute')+' '+fmt(state.computeMs,2)+' ms', viewer.memory()+' '+t('geometries')].join(' · ') : '';
}

function translate() {
  document.documentElement.lang = lang;
  el('lang').value = lang;
  el('lang').setAttribute('aria-label', t('language'));
  for (const item of document.querySelectorAll('[data-text]')) item.textContent = t(item.dataset.text);
  el('center').title = t('center');
  el('center').setAttribute('aria-label', t('center'));
  viewer?.setLabel(t('canvas'));
  paint();
}

function loseViewer() {
  unavailable = true;
  paint();
}
try {
  viewer = createViewer(el('viewport'), el('axes'), { onRotate: pressed, onLost: loseViewer });
} catch { loseViewer(); }
const runner = createRunner(
  () => new Worker(new URL('./geometry.worker.js', import.meta.url), { type: 'module' }),
  result => {
    state = result;
    el('download').disabled = true;
    try { if (!unavailable) viewer.setModel(result.model); }
    catch { loseViewer(); }
    paint();
  },
);
el('lang').addEventListener('change', event => {
  lang = event.target.value;
  try { localStorage.setItem(langKey, lang); } catch { /* No storage required */ }
  translate();
});
for (const radio of document.querySelectorAll('[name=mode]')) {
  radio.addEventListener('change', () => runner.run(activeMode()));
}
el('again').addEventListener('click', () => runner.run(activeMode()));
buttons.forEach(b => b.addEventListener('click', () => pressed(viewer.frame(b.dataset.view))));
el('center').addEventListener('click', () => pressed(viewer.frame()));
el('edges').addEventListener('change', event => viewer.setEdges(event.target.checked));
el('download').addEventListener('click', () => {
  const result = runner.current();
  if (!result || result !== state || el('download').disabled || result.mode !== activeMode()) return;
  const url = URL.createObjectURL(new Blob([encodeSTL(result.model)], { type: 'model/stl' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'picatinny_plate_'+result.mode+'_mm.stl';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
});
window.addEventListener('pagehide', () => { runner.dispose(); viewer?.dispose(); });
window.addEventListener('pageshow', event => { if (event.persisted) window.location.reload(); });
translate();
runner.run(activeMode());
