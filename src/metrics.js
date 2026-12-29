// Explicit Umami Cloud events. No tracker, form capture, visitor IDs or storage.
const host = 'fetitxe.github.io';
const path = '/picatinny/';
const endpoint = 'https://gateway.umami.is/api/send';
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const reserved = '30a26dac-a732-45a4-aa40-129d2b02a03e'; // Killflash, same host
const components = ['rail','clamp','assembly'];

export function permitted(website, location, navigator, production) {
  return production === true && typeof website === 'string' && uuid.test(website)
    && website.toLowerCase() !== reserved
    && location.origin === 'https://'+host && [path,path+'index.html',path+'es/',path+'es/index.html'].includes(location.pathname)
    && !new URLSearchParams(location.search).getAll('analytics').includes('off')
    && !['1','yes'].includes(String(navigator.doNotTrack)) && !navigator.globalPrivacyControl;
}

export function metrics(language, env = {
  website: import.meta.env.VITE_PICATINNY_UMAMI_ID, production: import.meta.env.PROD,
  location: window.location, navigator: window.navigator, post: window.fetch.bind(window),
}) {
  const seen = new Set();
  const generated = new WeakSet();
  let first = true;
  function active() {
    try { return permitted(env.website,env.location,env.navigator,env.production); }
    catch { return false; }
  }
  async function send(name, data) {
    try {
      if (!active()) return;
      const payload = {
        website: env.website, hostname: host, url: env.location.pathname.replace(/index\.html$/,''), title: 'Picatinny · ALPHA WOLVES TACTICAL',
        language: language()==='en'?'en':'es', referrer:'',
      };
      if (name) Object.assign(payload,{name,data});
      await env.post(endpoint,{
        method:'POST', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error', keepalive:true,
        headers:{'Content-Type':'application/json'}, body:JSON.stringify({type:'event',payload}),
      });
    } catch { /* Optional, never block the editor or retry a blocked request. */ }
  }
  send();
  return {
    active,
    ready(component, revision) {
      if (!components.includes(component) || generated.has(revision) || !revision || typeof revision!=='object') return;
      generated.add(revision);
      send(first?'first-generation':'generation',{component});
      first = false;
    },
    download(component, format) {
      if (components.includes(component) && ['json','stl','zip'].includes(format)) send('download',{component,format});
    },
    error(component, category) {
      if (!components.includes(component) || !['validation','engine','viewer','import','export'].includes(category)) return;
      const key = component+'-'+category;
      if (seen.has(key)) return;
      seen.add(key);
      send('failure',{component,category});
    },
  };
}
