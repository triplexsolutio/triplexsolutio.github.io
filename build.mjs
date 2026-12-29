import { mkdirSync, copyFileSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import {sellerDetails} from './venta/seller.mjs';
import {webPage,guideFile} from './ops/idiomas.mjs';
import {packEnvironment} from './venta/environment.mjs';
const checkout=packEnvironment(process.env);
const mode=['preview','production'].includes(checkout?.VERCEL_ENV)?checkout.PACK_MODE:'off';
const seller=checkout?sellerDetails(checkout):null;
if(seller){
  // Verify WinAnsi compatibility and page fit before accepting real orders.
  const {confirmationPdf}=await import('./venta/confirmation.mjs');
  const date=Date.UTC(2026,8,28,12);
  await confirmationPdf({reference:'00000000-0000-0000-0000-000000000000',created:date,acceptedAt:date},false,seller);
  const {verifyRelease}=await import('./ops/pack-release.mjs');
  await verifyRelease(checkout);
}
const guide=webPage(guideFile,{mode,seller,env:process.env});
const samples=guide+'\n'+readFileSync('index.html','utf8');
const media=new Set(Array.from(samples.matchAll(/(?:src|poster|data-film)="\/?muestras\/aula\/([\w-]+\.(?:jpg|webp|mp4))"/g),m=>m[1]));
if(/\/muestras\/aula\/(?![\w-]+\.(?:jpg|webp|mp4)")/.test(guide))throw Error('Ruta multimedia no admitida');
// The email and PDF cover is independent of the rotating video.
media.add('choque.webp');
const files = [
  guideFile,'idiomas.css','idiomas.js','aula.css','aula.js',...Array.from(media,f=>'muestras/aula/'+f),
  'colaboraciones.html','audiencia.js','comunidad.css','comunidad.js','estudio.css','estudio.js',
  'guia.css','guia.js','interfaz.css','paleta.css','portada.css','portada.js','trabajos.css',
  'muestras/av-desk.jpg',
  'muestras/instagram-triplex.jpg',
  'muestras/nito.jpg',
  'muestras/deku-ulquiorra.jpg','muestras/deku-ulquiorra.mp4',
  'muestras/saitama-doraemon.jpg','muestras/saitama-doraemon.mp4','muestras/saitama-doraemon-preview.mp4',
  'muestras/ichigo-saitama.jpg','muestras/ichigo-saitama.mp4',
  'muestras/freezer.jpg',
  'muestras/av-premium-m.jpg',
  'muestras/freezer.mp4',
  'muestras/nito.mp4',
  'muestras/guia-estilos.webp',
  'muestras/guia-ia.pdf',
  'index.html','automatizacion-redes-sociales.html','automatizacion-redes-sociales.css','automatizacion-redes-sociales.js','aviso-legal.html','privacidad.html','politica-cookies.html','site.css','estimate.js','traffic.js','robots.txt','sitemap.xml',
  'propuestas/escena.js','propuestas/escena.css','art/globo.js','art/plataformas.svg',
  'art/logo.webp','art/triplexsolutio.webp','art/network.webp','TriplexSolutio-Media-Kit.pdf','art/manrope.woff2','art/space.woff2','art/Manrope-OFL.txt','art/SpaceGrotesk-OFL.txt'];
files.push(...files.filter(file=>file.endsWith('.html')).map(file=>'en/'+file));
mkdirSync('dist/en',{recursive:true});
mkdirSync('dist/muestras',{recursive:true});
mkdirSync('dist/muestras/aula',{recursive:true});
mkdirSync('dist/art',{recursive:true});
mkdirSync('dist/propuestas',{recursive:true});
// Only Vercel deployments serve /_vercel/insights.
const vercelAnalytics = process.env.VERCEL === '1';
if (vercelAnalytics) {
  files.push('analytics.js');
  copyFileSync(new URL(import.meta.resolve('@vercel/analytics')), 'dist/vercel-analytics.js');
}
for (const file of files) {
  if(file.endsWith('.html')){
    const en=file.startsWith('en/');
    const html=file===guideFile?guide:webPage(en?file.slice(3):file,{lang:en?'en':'es',mode,seller,env:process.env});
    if(/<script(?! type="application\/ld\+json"| defer src="\/?(?:idiomas|audiencia|comunidad|estudio|guia|aula|portada|estimate|traffic|automatizacion-redes-sociales|propuestas\/escena)\.js(?:\?v=\d+)?")/i.test(html)) throw Error('Unexpected script');
    for (const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const path=url.split(/[?#]/)[0].replace(/^\//,'')||'index.html';
      if(!/^(https:|mailto:|#)/.test(url) && !files.includes(path) && !files.includes(path+'.html') && !files.includes(path+'index.html')) throw Error(url);
    }
    const page = vercelAnalytics
      ? html.replace('</head>', '<script type="module" src="/analytics.js"></script>\n</head>')
      : html;
    writeFileSync('dist/'+file,page);
  } else if(file==='aula.css'){
    // Keep the home chrome in sync without applying its layouts to the lessons.
    const shared=['site.css','paleta.css','estudio.css','trabajos.css','interfaz.css','guia.css']
      .map(path=>readFileSync(path,'utf8')).join('\n');
    const start=shared.indexOf(':root');
    // Inside @scope ordinary selectors match descendants. Target the scope
    // itself for the home palette, type variables and menu scroll lock.
    const rules=shared.slice(start).replace(/^(\s*)(?:html|:root)(?=[:\s{])/gm,'$1:scope');
    const chrome=shared.slice(0,start)+'@scope (:root) to (main,dialog) {\n'+rules+'\n}\n';
    writeFileSync('dist/'+file,chrome+readFileSync(file,'utf8'));
  } else copyFileSync(file,'dist/'+file);
}
console.log(files.length, 'files, bytes:',files.reduce((sum,f)=>sum+statSync('dist/'+f).size,0));
