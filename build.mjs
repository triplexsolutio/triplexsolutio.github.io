import { mkdirSync, copyFileSync, readFileSync, statSync } from 'node:fs';
const files = ['index.html','aviso-legal.html','privacidad.html','politica-cookies.html','site.css','estimate.js','robots.txt','sitemap.xml',
  ...['alas','logo','espada','estudio','zorro'].map(name => 'art/'+name+'.webp')];
mkdirSync('dist/art',{recursive:true});
for (const file of files) {
  if(file.endsWith('.html')){
    const html = readFileSync(file,'utf8');
    if(/<script(?! type="application\/ld\+json"| defer src="estimate\.js")/i.test(html)) throw Error('Unexpected script');
    for (const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if(!/^(https:|mailto:|#)/.test(url) && !files.includes(url)) throw Error(url);
    }
  }
  copyFileSync(file,'dist/'+file);
}
console.log(files.length, 'files, bytes:',files.reduce((sum,f)=>sum+statSync(f).size,0));

