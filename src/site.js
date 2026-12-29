export const origin='https://fetitxe.github.io';
export const paths={en:'/picatinny/',es:'/picatinny/es/'};
export const languageFor=pathname=>pathname.replace(/index\.html$/,'')===paths.es?'es':'en';
export const copy={
  en:{
    title:'Picatinny Rail and Clamp Generator for Photography and Observation | ALPHA WOLVES TACTICAL',
    heading:'Picatinny Rail and Clamp Generator',
    description:'Design a Picatinny rail or clamp for photography and observation. Enter dimensions in mm, preview in 3D and download STL or STEP files for individual parts.',
    lead:'Enter your measurements in mm to model a mount for photography or observation. Preview it in 3D and download each part as STL or STEP, or get the full set in a ZIP.',
    camera:'Camera mount example', example:'Download camera project (JSON)',
    instructions:'Measure the hole spacing on your camera plate. Open the JSON in the editor to inspect a nine-slot rail and a two-piece clamp with four M4 insert pockets. Check the fit and screw length on your equipment before fabrication.',
    offline:'Enable JavaScript and WebGL 2 to edit and export models. Projects stay in your browser. Save a JSON file to continue later.',
    credit:'Founded by Alpha Wolves · Autonomy, together.',
    alt:'Nine-slot rail and two-piece clamp with four mounting points for a camera plate',
  },
  es:{
    title:'Generador de raíles y mordazas Picatinny para fotografía y observación | ALPHA WOLVES TACTICAL',
    heading:'Generador de raíles y mordazas Picatinny',
    description:'Diseña un raíl o una mordaza Picatinny para fotografía y observación. Introduce medidas en mm, revisa el modelo en 3D y descarga cada pieza en STL o STEP.',
    lead:'Introduce las medidas en mm para diseñar un soporte de fotografía u observación. Revísalo en 3D y descarga cada pieza en STL o STEP, o el conjunto en ZIP.',
    camera:'Ejemplo de soporte para cámara', example:'Descargar proyecto de cámara (JSON)',
    instructions:'Mide la separación entre los orificios de tu placa de cámara. Abre el JSON en el editor para examinar un raíl de nueve ranuras y una mordaza bipartida con cuatro alojamientos para insertos M4. Comprueba el ajuste y la longitud de los tornillos en tu equipo antes de fabricar.',
    offline:'Activa JavaScript y WebGL 2 para editar y exportar modelos. Los proyectos se procesan en tu navegador. Guarda el JSON para continuar más tarde.',
    credit:'Fundado por Alpha Wolves · Autonomía en común.',
    alt:'Raíl de nueve ranuras y mordaza bipartida con cuatro fijaciones para una placa de cámara',
  },
};

export function localizePage(lang){
  const words=copy[lang];
  document.documentElement.lang=lang;
  document.title=words.title;
  document.querySelector('.camera-example img').alt=words.alt;
  document.querySelector('meta[name="description"]').content=words.description;
  document.querySelector('link[rel="canonical"]').href=origin+paths[lang];
  for(const node of document.querySelectorAll('[data-site]')) node.textContent=words[node.dataset.site];
  for(const link of document.querySelectorAll('[data-locale]')){
    const target=link.dataset.locale;
    link.href=paths[target]+(new URLSearchParams(location.search).getAll('analytics').includes('off')?'?analytics=off':'');
    if(lang===target) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  document.querySelector('[data-text="disableMetrics"]').href=paths[lang]+'?analytics=off';
}

export function languageNavigation(change){
  const navigate=lang=>{
    if(lang===languageFor(location.pathname)) return;
    history.pushState(null,'',paths[lang]+location.search+location.hash);
    change(lang);
  };
  document.getElementById('lang').onchange=e=>navigate(e.target.value);
  for(const link of document.querySelectorAll('[data-locale]')) link.onclick=e=>{
    if(e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(link.dataset.locale);
  };
  window.addEventListener('popstate',()=>change(languageFor(location.pathname)));
}
