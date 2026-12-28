import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {aulaPage,showcase,youtubeId,guideSlug} from './aula.mjs';
import {content} from './contenido.mjs';

const guide=aulaPage();
const method=guide.slice(guide.indexOf('class="wrap workshop"'),guide.indexOf('id="ejemplos"'));
const {steps,skills,featured,examples,higgsfield}=content.aula;
const file=src=>new URL('..'+src,import.meta.url);

test('one guide with three entry points, independent of the featured videos',()=>{
  assert.equal(guideSlug,'guia-gratuita-de-ia');
  assert.doesNotMatch(guide,/href="\/(?:guia|skills)[#"]|Asta vs|Tres decisiones|mensajera/i);
  // The seven-day window measures reel performance, not the length of the guide.
  assert.doesNotMatch(guide,/(?:en|de) (?:7|siete) días|\bdía [1-7]\b/i);
  assert.doesNotMatch(method,/encore|data-film=|Yhwach|caballo|playa|Romance|Familiar|prompt-switch|data-variants|Skills que puedes usar|#skill-|Con mis skills/i);
  assert.equal(method.match(/Prompt de ejemplo/g)?.length,7);
  assert.equal(method.match(/class="copy"/g)?.length,7);
  assert.ok(guide.includes('Comprar el pack · 29,99 €'));
  for(const [i,title] of [[1,'Imágenes'],[4,'Vídeo'],[7,'Publicación y análisis']]){
    assert.ok(guide.includes('class="route" href="#paso-'+i+'"'));
    assert.ok(guide.includes('<strong>'+title+'</strong>'));
  }
  assert.ok(method.includes('Kling 4.5 Preview')&&method.includes('480p Draft'));
  assert.ok(method.split('href="'+higgsfield+'"').length>=5);
  assert.match(guide,/<form id="guia-form" method="post" action="\/api\/guia-gratuita-ia"/);
  assert.ok(readFileSync(file('/muestras/guia-ia.pdf')).length<5_000_000);
});
test('seven steps align with email, exercises and all 14 in-page skills',()=>{
  const keys=new Set(skills.map(s=>s.id));
  assert.equal(steps.length,7);
  assert.equal(keys.size,14);
  assert.equal(skills.length,keys.size);
  assert.deepEqual(new Set(steps.flatMap(s=>s.skills)),keys);
  assert.deepEqual(content.emails.guia.ejercicios.map(e=>e.titulo),steps.map(s=>s.title));
  for (const [i,s] of steps.entries()){
    assert.ok(guide.includes('id="paso-'+(i+1)+'"'));
    assert.ok(existsSync(file(s.image)));
    assert.ok(s.prompt);
    assert.ok(s.prompt.includes('$'));
    for (const [,id] of s.prompt.matchAll(/\$([a-z-]+)/g)) assert.ok(keys.has(id),id);
    for(const key of s.skills){
      assert.ok(s.prompt.includes('$'+key));
      assert.ok(method.includes('href="#pack" class="skill-link">$'+key+'</a>'));
    }
  }
});
test('changing YouTube features never requires changing guide steps',()=>{
  const id=youtubeId(featured.find(f=>f.youtube).youtube);
  assert.equal(youtubeId('https://youtu.be/'+id+'?t=2'),id);
  assert.throws(()=>youtubeId('https://example.org/watch?v='+id));
  const one=showcase([{title:'Otra película',youtube:featured.find(f=>f.youtube).youtube}]);
  assert.ok(one.includes(featured.find(f=>f.youtube).youtube));
  assert.doesNotMatch(one,/ENCORE|data-shift|encore\.mp4/i);
  assert.match(showcase([...featured,examples[0]]),/data-shift/);
  assert.equal(examples.length,3);
  assert.ok(examples.some(f=>f.title==='Ichigo vs. Saitama' && f.instagram.endsWith('/DhIbULZI3uN/')));
});
test('playback uses a deferred inline YouTube player and a separate external link',()=>{
  const clip=featured.find(f=>f.youtube);
  const slide=showcase([clip]);
  assert.match(slide,/<button class="cinema" type="button" data-youtube aria-label="Reproducir /);
  assert.ok(slide.includes('src="https://www.youtube-nocookie.com/embed/'+youtubeId(clip.youtube)+'?autoplay=1&amp;playsinline=1'));
  assert.match(slide,/<template><iframe[^>]+allowfullscreen><\/iframe><\/template>/);
  assert.ok(slide.includes('<a class="youtube-link" href="'+clip.youtube+'"'));
  assert.doesNotMatch(showcase([examples[0]]),/data-youtube|<iframe/);
});
test('anchors and local media have destinations',()=>{
  const ids=Array.from(guide.matchAll(/ id="([^"]+)"/g),m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const [,anchor] of guide.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(anchor),anchor);
  for(const [,path] of guide.matchAll(/(?:src|data-film)="(\/muestras\/[^"]+)"/g))assert.ok(existsSync(file(path)),path);
});
test('public HTML has no ZIP endpoint, checkout or playable media preload',()=>{
  assert.match(guide,/id="order"[^>]+disabled/);
  assert.doesNotMatch(guide,/\/prueba\/|\/outputs\/|\.zip"|checkout\.stripe\.com|<video[^>]+src=/i);
  assert.doesNotMatch(readFileSync(file('/index.html'),'utf8'),/aula\.js|aula\.css/);
});
test('unique guide images, distinct project covers and accurate research examples',()=>{
  const cards=Array.from(guide.matchAll(/class="route" href="#paso-\d"><img src="\/muestras\/aula\/([\w-]+)\.webp"/g),m=>m[1]);
  assert.deepEqual(cards,['portales','espada','publicar']);
  const images=Array.from(method.matchAll(/<img[^>]*src="(\/muestras\/[^"]+)"/g),m=>m[1]);
  assert.equal(images.length,new Set(images).size);
  assert.match(method,/espada\.webp" alt="Protagonistas"/);
  assert.match(method,/portales\.webp" alt="Habilidades"/);
  assert.match(steps[0].prompt,/Investiga en internet.+Si encuentras un vídeo.+usa \$extract-best-video-frames/);
  assert.ok(examples.every(v=>v.instagram.startsWith("https://www.instagram.com/reel/")));
  assert.doesNotMatch(guide,/href="#skill-|id="selection"|data-copy=|class="tools"/);
  assert.deepEqual([...method.matchAll(/<a href="([^"]*)" class="skill-link">\$/g)].map(m=>m[1]),steps.flatMap(s=>[s,...(s.options||[])].flatMap(v=>Array.from(v.prompt.matchAll(/\$[a-z-]+/g),()=>"#pack"))));
});
test('only references and final images offer alternatives, all use linked skills',()=>{
  assert.deepEqual(steps.map(s=>s.options?.length||0),[0,1,2,0,0,0,0]);
  assert.match(steps[1].options[0].prompt,/sin imágenes adjuntas/);
  assert.deepEqual([steps[2],...steps[2].options].map(v=>v.label),['Carrusel','Para un vídeo','Fondo de pantalla']);
  for(const s of steps.flatMap(s=>s.options||[])){
    assert.match(s.prompt,/\$[a-z-]+/);
    if(s.image)assert.ok(existsSync(file(s.image)));
  }
});
test('guide keeps the home navigation and links to the original home sections',()=>{
  assert.match(guide,/<header class="bar"><div class="wrap mast">/);
  assert.match(guide,/href="#proyecto" class="btn guide-shortcut"/);
  assert.equal(guide.match(/aria-current="page"/g)?.length,1);
  assert.match(guide,/<footer id="pie" class="wrap">/);
  assert.equal(guide.match(/src="art\/triplexsolutio.webp"/g)?.length,2);
  for(const hash of ['trabajos','servicios','proceso','contacto'])assert.ok(guide.includes('href="/#'+hash+'"'));
  assert.match(guide,/Genero todo mi contenido en <a [^>]+>Higgsfield/);
});
test('instructions live in the active prompt, with sheets only for attached images',()=>{
  assert.doesNotMatch(method,/method-copy|La reacción al ataque|gilgamesh-portada/);
  const step=i=>method.split('id="paso-'+i+'"')[1].split('</article>')[0];
  const options=step(2).split('class="option-view"').slice(1);
  assert.equal(options.length,2);
  assert.equal(options[0].match(/<img /g)?.length,2);
  assert.doesNotMatch(options[1],/<img /);
  for(const i of [3,6])assert.doesNotMatch(step(i),/class="lead"/);
  assert.doesNotMatch(step(5),/<small>/);
  assert.match(step(6),/Sound de Codex/);
  assert.match(step(7),/portada-ichigo\.webp/);
});
test('step seven creates a cover, links to the existing Windsor partner and ends with optional reframing',()=>{
  const {windsor}=content.aula;
  const last=steps[6];
  assert.equal(last.title,'Publicación y análisis');
  assert.equal(windsor,'https://windsor.ai?fpr=triplexsolutio-89a67e');
  assert.ok(readFileSync(file('/index.html'),'utf8').includes('href="'+windsor+'"'));
  const article=method.split('id="paso-7"')[1].split('</article>')[0];
  assert.equal(article.split('href="'+windsor+'" target="_blank" rel="noopener sponsored"').length-1,3);
  assert.ok(article.includes('Cuando te pase los datos de <a href="'+windsor+'" target="_blank" rel="noopener sponsored" class="provider">Windsor.ai</a>,'));
  assert.match(article,/Analizar en Windsor\.ai/);
  assert.match(last.intro,/estadísticas de mis redes/);
  const paragraphs=last.prompt.split('\n\n');
  assert.match(paragraphs[0],/\$top-scenes-covers para crear la portada/);
  assert.match(paragraphs[1],/Windsor\.ai.*1\.000 cuentas alcanzadas/);
  assert.match(paragraphs.at(-1),/^\(Opcional\) Genera una versión vertical 9:16 del vídeo con \$video-horizontal-to-vertical/);
  assert.doesNotMatch(article,/para elegir el momento/);
});
