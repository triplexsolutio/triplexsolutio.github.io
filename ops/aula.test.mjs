import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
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
test('seven steps align with email, exercises and all 16 in-page skills',()=>{
  const keys=new Set(skills.map(s=>s.id));
  assert.equal(steps.length,7);
  assert.equal(keys.size,16);
  assert.equal(skills.length,keys.size);
  assert.deepEqual(new Set(steps.flatMap(s=>s.skills)),keys);
  assert.deepEqual(content.emails.guia.ejercicios.map(e=>e.titulo),steps.map(s=>s.title));
  for (const [i,s] of steps.entries()){
    assert.ok(guide.includes('id="paso-'+(i+1)+'"'));
    assert.ok(existsSync(file(s.image)));
    assert.ok(s.prompt);
    assert.ok(s.prompt.includes('$'));
    for (const [,id] of s.prompt.matchAll(/\$([a-z0-9-]+)/g)) assert.ok(keys.has(id),id);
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
test('the pack explains reusable skills without changing the links in the seven lessons',()=>{
  for(const mode of ['off','local','test','live']){
    const page=aulaPage(mode);
    assert.equal(page.match(/aria-controls="skill-help"/g)?.length,2);
    assert.match(page,/id="pack-title" aria-label="Las 16 skills de la guía en un ZIP">Las 16 <button[^>]+>skills<span/);
    assert.match(page,/Prompts reutilizables<\/button>/);
    assert.doesNotMatch(page,/Plantilla de continuidad/);
    const help=page.match(/<dialog id="skill-help"[\s\S]*?<\/dialog>/)?.[0];
    for(const term of ['¿Qué es una skill?', 'SKILL.md', '.agents/skills/', 'ChatGPT Work', '$anime-style', 'Copiar']){
      assert.ok(help?.includes(term));
    }
    assert.doesNotMatch(help,/id="purchase"|type="submit"/);
  }
});

test('checkout modes keep the ZIP private and ask for both consents',()=>{
  for(const mode of ['local','test','live']){
    const page=aulaPage(mode);
    assert.ok(page.includes('data-mode="'+mode+'"'));
    assert.match(page,/id="dock-order"[^>]+aria-haspopup="dialog"/);
    assert.doesNotMatch(page,/crown|👑|mis skills/i);
    assert.match(page,/id="dock-order"[^>]*>Comprar las 16 skills<\/button>/);
    assert.ok(page.includes('Comprar las 16 skills'));
    // The download handler must check for expired links before saving a file.
    assert.match(page,/<a [^>]*id="zip"[^>]*hidden[^>]*>Descargar ZIP/);
    assert.doesNotMatch(page,/<a [^>]*id="zip"[^>]*\bdownload\b/);
    assert.equal(page.match(/type="checkbox" required name="(accept|immediate)"/g)?.length,2);
    assert.doesNotMatch(page,/<input[^>]* checked|\/prueba\/|\/outputs\/|\.zip"/i);
    for(const [doc,id] of [['aviso-legal','compra'],['privacidad','pedidos']]){
      assert.ok(page.includes('/'+doc+'.html#'+id));
      assert.ok(readFileSync(file('/'+doc+'.html'),'utf8').includes('id="'+id+'"'));
    }
  }
});
test('the dock stays visible throughout the lessons and examples in both directions',()=>{
  const source=readFileSync(file('/aula.js'),'utf8');
  const handler=source.slice(source.indexOf('  function updateDock()'),source.indexOf('  let queued='));
  const at=runInNewContext(`(y,innerHeight)=>{
    const dock={};
    const projects={getBoundingClientRect:()=>({top:900-y})};
    const order={getBoundingClientRect:()=>({top:6000-y})};
    ${handler}
    updateDock();
    return !dock.hidden;
  }`);
  for(const height of [390,700,844,1080]){
    const first=900-height/2, last=6000-height;
    for(const y of [0,first-1,first,first+1,1450,1900,2800,3700,last-1,last,last+1,6300,last,3500,first,first-1,0]){
      assert.equal(at(y,height),y>=first&&y<last);
    }
  }
});
test('download stays in the dialog and only saves a valid ZIP, including after a retry',async()=>{
  const source=readFileSync(file('/aula.js'),'utf8');
  const handler=source.slice(source.indexOf("  const zip=$('#zip');"),source.indexOf('  let poll;'));
  let click, response, saved, busy=false;
  const zip={href:'/api/creator-pack?token=test',addEventListener(_,fn){click=fn},
    hasAttribute(){return busy},setAttribute(){busy=true},removeAttribute(key){
      if(key==='href')delete this.href;
      if(key==='aria-busy')busy=false;
    }};
  const status={},receipt={},retry={};
  runInNewContext(handler+"\ndownloadMessage='Listo';",{
    ui:content.clase.interfaz,
    $:key=>({'#zip':zip,'#delivery [role=status]':status,'#receipt':receipt})[key],
    fetch:async()=>response,AbortSignal,URL,delivery:{open:true},retry,
    document:{createElement:()=>({click(){saved=this.download}})},setTimeout:fn=>fn(),
    showState:(_,message)=>{status.textContent=message}
  });
  const trigger=()=>click({preventDefault(){}});
  for(const bad of [new Response('',{status:503}),new Response('<html>')]){
    response=bad;
    await trigger();
    assert.equal(busy,false);
    assert.equal(saved,undefined);
    assert.match(status.textContent,/sin repetir el pago/);
  }
  response=new Response('PK',{headers:{'Content-Type':'application/zip'}});
  await Promise.all([trigger(),trigger()]);
  assert.equal(saved,'TriplexSolutio-Creator-Pack.zip');
  assert.equal(status.textContent,'Listo');
  for(const code of [403,410]){
    saved=undefined;
    zip.href='/api/creator-pack?token=test';
    response=new Response('',{status:code});
    await trigger();
    assert.equal(saved,undefined);
    assert.equal(zip.hidden,true);
    assert.equal(zip.href,undefined);
    assert.equal(receipt.hidden,true);
    assert.equal(retry.hidden,code===410);
    assert.match(status.textContent,/enlace/);
  }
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
  assert.deepEqual([...method.matchAll(/<a href="([^"]*)" class="skill-link">\$/g)].map(m=>m[1]),steps.flatMap(s=>[s,...(s.options||[])].flatMap(v=>Array.from(v.prompt.matchAll(/\$[a-z0-9-]+/g),()=>"#pack"))));
});
test('only references and final images offer alternatives, all use linked skills',()=>{
  assert.deepEqual(steps.map(s=>s.options?.length||0),[0,1,2,0,0,0,0]);
  assert.match(steps[1].options[0].prompt,/sin imágenes adjuntas/);
  assert.deepEqual([steps[2],...steps[2].options].map(v=>v.label),['Carrusel','Para un vídeo','Fondo de pantalla']);
  for(const s of steps.flatMap(s=>s.options||[])){
    assert.match(s.prompt,/\$[a-z0-9-]+/);
    if(s.image)assert.ok(existsSync(file(s.image)));
  }
});
test('guide keeps the home navigation and links to the original home sections',()=>{
  assert.match(guide,/<header class="bar"><div class="wrap mast">/);
  assert.match(guide,/href="#proyecto" class="btn guide-shortcut"/);
  assert.match(guide,/🎁<\/span> Guía gratuita de IA<\/a>/);
  assert.match(guide,/🎁<\/span> Guía<\/a>/);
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
