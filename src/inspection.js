// View state is kept out of the design, revision controller and export model.
export function shiftX(entry,view) {
  return view.mode==='exploded' && entry?.owner==='aux' ? entry.side*view.distance : 0;
}

export function shiftY(entry,view) {
  return view.mode==='exploded' && entry?.owner==='clamp' ? entry.side*view.distance : 0;
}

export function shiftZ(entry,view) {
  if (view.mode==='exploded' && entry?.role==='lid') return view.distance;
  return view.mode==='exploded' && entry?.role==='bridge' ? -view.distance : 0;
}

const round = value=>Math.round(value*10000)/10000;
export function bounds(stats,axis) {
  return [round(stats.min[axis]),round(stats.max[axis])];
}

export function inspectionTools({viewer,t,format,showAll}) {
  const el = id=>document.getElementById(id);
  const modes = [...document.querySelectorAll('[data-mode]')];
  const axes = [...document.querySelectorAll('[data-axis]')];
  const range = el('viewRange'), value = el('viewValue'), hint = el('viewHint');
  let ready = false, model, invalid = false, visibility = 'visible';
  const view = {mode:'mounted',distance:12,axis:2,keep:-1,position:0};
  const section = ()=>view.mode==='sectionView';
  const extent = ()=>section() ? bounds(model.stats,view.axis) : [0,100];
  const current = ()=>section() ? view.position : view.distance;
  const axisName = ()=>'XYZ'[view.axis];

  function message() {
    const active = ready && view.mode!=='mounted';
    hint.hidden = !active;
    if (!active) return;
    const warning = invalid || visibility!=='visible';
    hint.dataset.state = warning?'warning':view.mode;
    let text;
    if (invalid) {
      const [min,max] = extent();
      text = t('viewRangeError').replace('{min}',format(min)).replace('{max}',format(max));
    } else text = t(warning?visibility:section()?'sectionHint':'explodeHint');
    if (hint.textContent!==text) hint.textContent = text;
  }
  function paint() {
    const canSeparate = model?.parts.length>1;
    el('viewModes').setAttribute('aria-label',t('inspectModes'));
    el('cutAxes').setAttribute('aria-label',t('sectionAxis'));
    el('exploded').title = canSeparate?'':t('singlePiece');
    for (const b of modes) {
      b.disabled = !ready || (b.id==='exploded' && !canSeparate);
      b.setAttribute('aria-pressed',String(b.id===view.mode));
    }
    el('cutOptions').hidden = !section();
    el('viewAdjust').hidden = view.mode==='mounted';
    for (const b of axes) {
      b.setAttribute('aria-pressed',String(Number(b.dataset.axis)===view.axis));
      b.setAttribute('aria-label',t('sectionAxis')+' '+b.textContent);
    }
    for (const b of [...axes,el('flipCut'),value,range]) b.disabled = !ready;
    const side = t('keepSide')+' '+(view.keep===1?'+':'−')+axisName();
    el('flipCut').lastElementChild.textContent = side;
    el('flipCut').title = t('flipCut');
    el('flipCut').setAttribute('aria-label',t('flipCut')+' · '+side);
    if (ready && view.mode!=='mounted') {
      const name = section() ? t('sectionPlane')+' '+axisName() : t('explodeDistance');
      const [min,max] = extent();
      el('viewMeasure').textContent = name;
      value.setAttribute('aria-label',name+' (mm)');
      value.setAttribute('aria-invalid',String(invalid));
      if (!invalid && document.activeElement!==value) value.value = format(current());
      range.min = min;
      range.max = max;
      range.step = 'any';
      range.value = current();
      range.setAttribute('aria-valuetext',format(current())+' mm');
    }
    message();
  }
  function apply() {
    invalid = false;
    viewer().inspect({...view});
    paint();
  }
  function chooseAxis(axis) {
    view.axis = axis;
    view.keep = axis===1?1:-1;
    const [min,max] = bounds(model.stats,axis);
    view.position = round((min+max)/2);
  }
  function mount() {
    if (!ready) return;
    view.mode = 'mounted';
    apply();
    showAll();
  }
  for (const b of modes) b.onclick = ()=>{
    if (b.id==='mounted') return mount();
    view.mode = b.id;
    apply();
  };
  for (const b of axes) b.onclick = ()=>{
    if (view.axis!==Number(b.dataset.axis)) chooseAxis(Number(b.dataset.axis));
    apply();
  };
  el('flipCut').onclick = ()=>{ view.keep *= -1; apply(); };
  function setPosition(n) {
    const [min,max] = extent();
    view[section()?'position':'distance'] = round(Math.min(max,Math.max(min,n)));
    apply();
  }
  range.oninput = ()=>setPosition(Number(range.value));
  range.onkeydown = e=>{
    const [min,max] = extent();
    const step = section() ? 0.1 : 1;
    const delta = {ArrowLeft:-step,ArrowDown:-step,ArrowRight:step,ArrowUp:step,PageDown:-step*10,PageUp:step*10};
    if (!(e.key in delta) && !['Home','End'].includes(e.key)) return;
    e.preventDefault();
    setPosition(e.key==='Home'?min:e.key==='End'?max:current()+delta[e.key]);
  };
  value.oninput = ()=>{
    const text = value.value.trim().replace(',','.');
    const n = Number(text), [min,max] = extent();
    if (!/^[+-]?(?:\d+(?:\.\d{0,4})?|\.\d{1,4})$/.test(text) || n<min || n>max) {
      invalid = true;
      value.setAttribute('aria-invalid','true');
      message();
    } else setPosition(n);
  };
  value.onblur = ()=>{
    invalid = false;
    value.value = format(current());
    value.setAttribute('aria-invalid','false');
    message();
  };
  value.onkeydown = e=>{
    if (e.key==='Enter') { e.preventDefault(); value.blur(); }
  };
  el('inspectionTools').addEventListener('keydown',e=>{
    if (e.key==='Escape' && ready) { mount(); el('mounted').focus(); }
  });
  return {
    mount,
    visibility(state) { visibility = state; message(); },
    present(ok,next) {
      if (next && next!==model) {
        model = next;
        view.mode = 'mounted';
        view.distance = 12;
        invalid = false;
        chooseAxis(2);
      }
      ready = ok;
      if (!ok) { model = null; view.mode = 'mounted'; }
      paint();
    },
  };
}
