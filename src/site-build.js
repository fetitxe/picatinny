import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {copy,origin,paths,languageFor} from './site.js';
import {labels} from './rail-strings.js';

const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const local=(html,lang)=>html.replace(/<html lang="\w+"/,'<html lang="'+lang+'"')
  .replace(/<title>.*?<\/title>/,'<title>'+escape(copy[lang].title)+'</title>')
  .replace(/<meta name="description"[^>]*>/,'<meta name="description" content="'+escape(copy[lang].description)+'">')
  .replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="'+origin+paths[lang]+'">')
  .replace(/(<[\w-]+[^>]* data-(site|text)="(\w+)"[^>]*>)([^<]*)(<\/)/g,
    (_,start,kind,key,current,end)=>start+escape((kind==='site'?copy:labels)[lang][key]??current)+end)
  .replace(/href="\.\/(?!\?)/g,'href="'+paths.en)
  .replace(/href="(?:\.\/|\/picatinny\/(?:es\/)?)\?analytics=off"/g,'href="'+paths[lang]+'?analytics=off"')
  .replace(/data-locale="(en|es)"(?: aria-current="page")?/g,(_,key)=>'data-locale="'+key+'"'+(key===lang?' aria-current="page"':''))
  .replace(/id="analyticsState">[^<]*/, 'id="analyticsState">'+labels[lang].trackingOff)
  .replace(/(<img [^>]*data-camera[^>]*alt=")[^"]*"/,(_,start)=>start+escape(copy[lang].alt)+'"');

export function siteBuild(){
  const camera=JSON.stringify(JSON.parse(readFileSync('public/collection-p2.json','utf8')).entries.find(e=>e.id==='p2-7').project);
  return {
    name:'picatinny-locales',enforce:'post',
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const url=new URL(req.url,'http://localhost');
        if(url.pathname===paths.en+'camera.json'){
          res.setHeader('Content-Type','application/json');
          return res.end(camera);
        }
        if(url.pathname===paths.es || url.pathname===paths.es+'index.html') req.url=paths.en+'index.html'+url.search;
        next();
      });
    },
    transformIndexHtml(html,ctx){
      if(!html.includes('id="projectTitle"'))return;
      const lang=languageFor(new URL(ctx.originalUrl??ctx.path,'http://localhost').pathname);
      return local(html,lang);
    },
    writeBundle({dir},bundle){
      const index=bundle['index.html'];
      if(!index || !index.source.includes('id="projectTitle"'))return;
      const target=resolve(dir,'es');
      mkdirSync(target,{recursive:true});
      writeFileSync(resolve(target,'index.html'),local(index.source,'es'));
      writeFileSync(resolve(dir,'camera.json'),camera);
      const urls=Object.values(paths).map(path=>'  <url><loc>'+origin+path+'</loc></url>');
      writeFileSync(resolve(dir,'sitemap.xml'),['<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...urls,'</urlset>',''].join('\n'));
    },
  };
}
