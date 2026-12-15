import { mkdirSync, copyFileSync, readFileSync, statSync } from 'node:fs';
const files = ['index.html','automatizacion-redes-sociales.html','automatizacion-redes-sociales.css','automatizacion-redes-sociales.js','aviso-legal.html','privacidad.html','politica-cookies.html','site.css','estimate.js','traffic.js','robots.txt','sitemap.xml',
  'propuestas/escena.js','propuestas/escena.css','art/globo.js','art/plataformas.svg',
  'art/logo.webp','art/triplexsolutio.webp','art/network.webp','TriplexSolutio-Media-Kit.pdf','art/manrope.woff2','art/space.woff2','art/Manrope-OFL.txt','art/SpaceGrotesk-OFL.txt'];
mkdirSync('dist/art',{recursive:true});
mkdirSync('dist/propuestas',{recursive:true});
for (const file of files) {
  if(file.endsWith('.html')){
    const html = readFileSync(file,'utf8');
    if(/<script(?! type="application\/ld\+json"| defer src="(?:estimate|traffic|automatizacion-redes-sociales|propuestas\/escena)\.js(?:\?v=\d+)?")/i.test(html)) throw Error('Unexpected script');
    for (const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if(!/^(https:|mailto:|#)/.test(url) && !files.includes(url.split(/[?#]/)[0])) throw Error(url);
    }
  }
  copyFileSync(file,'dist/'+file);
}
console.log(files.length, 'files, bytes:',files.reduce((sum,f)=>sum+statSync(f).size,0));
