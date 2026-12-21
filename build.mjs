import { mkdirSync, copyFileSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { renderPage } from './ops/contenido.mjs';
const files = [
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
  'muestras/guia-ficha.webp',
  'muestras/guia-planos.webp',
  'muestras/guia-ia.pdf',
  'index.html','automatizacion-redes-sociales.html','automatizacion-redes-sociales.css','automatizacion-redes-sociales.js','aviso-legal.html','privacidad.html','politica-cookies.html','site.css','estimate.js','traffic.js','robots.txt','sitemap.xml',
  'propuestas/escena.js','propuestas/escena.css','art/globo.js','art/plataformas.svg',
  'art/logo.webp','art/triplexsolutio.webp','art/network.webp','TriplexSolutio-Media-Kit.pdf','art/manrope.woff2','art/space.woff2','art/Manrope-OFL.txt','art/SpaceGrotesk-OFL.txt'];
mkdirSync('dist/muestras',{recursive:true});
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
    const html = renderPage(readFileSync(file,'utf8'),file);
    if(/<script(?! type="application\/ld\+json"| defer src="(?:audiencia|comunidad|estudio|guia|portada|estimate|traffic|automatizacion-redes-sociales|propuestas\/escena)\.js(?:\?v=\d+)?")/i.test(html)) throw Error('Unexpected script');
    for (const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if(!/^(https:|mailto:|#)/.test(url) && !files.includes(url.split(/[?#]/)[0])) throw Error(url);
    }
    const page = vercelAnalytics
      ? html.replace('</head>', '<script type="module" src="/analytics.js"></script>\n</head>')
      : html;
    writeFileSync('dist/'+file,page);
  } else copyFileSync(file,'dist/'+file);
}
console.log(files.length, 'files, bytes:',files.reduce((sum,f)=>sum+statSync('dist/'+f).size,0));
