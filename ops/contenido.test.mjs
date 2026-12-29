import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {content,renderPage} from './contenido.mjs';
import {guideEmail} from '../guia/correo.mjs';

const pages=['index','colaboraciones','automatizacion-redes-sociales','aviso-legal','privacidad','politica-cookies','ops/media-kit'];
const source=name=>readFileSync(new URL('../'+name+'.html',import.meta.url),'utf8');

test('static HTML, metadata and structured data are resolved before publication',()=>{
  for (const page of pages) {
    const html=renderPage(source(page),page);
    assert.ok(html.startsWith('<!doctype html>'),page);
    assert.doesNotMatch(html,/{{\s*site\.data|{%/);
    const schema=html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/);
    if(schema)assert.equal(JSON.parse(schema[1]).mainEntity.name,content.comunes.marca.autor);
    for(const [,key] of html.matchAll(/<meta name="ui-(\w+)"/g))assert.ok(content[key].interfaz);
  }
  assert.throws(()=>renderPage('{{ site.data.missing.title | escape }}','test'),/missing content/);
});

test('one shared change reaches every footer and stays plain text',()=>{
  const edited=structuredClone(content);
  edited.comunes.pie.descripcion='A & B <strong> "C"';
  for(const page of ['index','colaboraciones','automatizacion-redes-sociales','ops/media-kit']){
    const html=renderPage(source(page),page,edited);
    assert.ok(html.includes('A &amp; B &lt;strong&gt; &quot;C&quot;'),page);
  }
});

test('one service name updates the tab and the contact selector',()=>{
  const edited=structuredClone(content);
  edited.servicios.video.nombre='Test 123';
  const page=renderPage(source('index'),'index',edited);
  assert.match(page,/<button data-service="video"[^>]+><span>02<\/span>Test 123 /);
  assert.match(page,/<option value="video"[^>]*>Test 123<\/option>/);
});

test('homepage prioritizes the guide, the skills pack and social examples',()=>{
  const page=renderPage(source('index'),'index');
  const hero=page.split('<div class="introcopy">')[1].split('<div class="stage"')[0];
  assert.match(page,/<title>TriplexSolutio · Aprende a crear contenido con IA<\/title>/);
  assert.doesNotMatch(hero,/AnimeVeritas|Trabajemos juntos|Ver resultados/);
  assert.match(hero,/Guía de IA gratis/);
  assert.match(hero,/Ver skills/);
  assert.doesNotMatch(hero,/mis skills/i);
  assert.deepEqual([...hero.matchAll(/class="btn \w+" href="([^"]+)"/g)].map(m=>m[1]),
    ['/guia-gratuita-de-ia','/guia-gratuita-de-ia#pack']);
  assert.ok(page.indexOf('id="guia-gratuita-ia"')<page.indexOf('id="trabajos"'));
  assert.deepEqual([...page.matchAll(/<button aria-pressed="(\w+)" data-case="(\w+)"/g)].map(m=>m.slice(1)),
    [['true','redes'],['false','video'],['false','web'],['false','demo']]);
  assert.match(page,/<article id="caso-redes" class="case">/);
  assert.match(page,/class="filmcard"[^>]+data-preview="encore"/);
  assert.match(page,/id="film-encore">\s*<video[^>]+preload="none"[^>]+src="muestras\/aula\/encore.mp4"/);
});

test('services link to the guide or preselect a matching contact reason',()=>{
  const page=renderPage(source('index'),'index');
  const order=['ia','video','redes','web','consultoria','seo'];
  assert.deepEqual([...page.matchAll(/<button data-service="(\w+)"/g)].map(m=>m[1]),order);
  assert.deepEqual([...page.matchAll(/<option value="(\w+)"/g)].map(m=>m[1]),order);
  assert.match(page,/<button data-service="ia" aria-pressed="true"/);
  for(const key of order){
    const offer=page.split('id="oferta-'+key+'"')[1].split('</article>')[0];
    if(key==='ia')assert.ok(offer.includes('href="/guia-gratuita-de-ia"'));
    else assert.ok(offer.includes('href="#contacto" class="btn primary" data-choose="'+key+'">Contactar'));
    const {ejemplo,referencia}=content.servicios[key];
    assert.ok(ejemplo&&referencia);
    assert.ok(page.includes('value="'+key+'" data-reference="'+referencia+'" data-example="'+ejemplo+'"'));
  }
});

test('homepage gives direct access to the seven-step guide and keeps PDF delivery separate',()=>{
  const home=renderPage(source('index'),'index');
  const title=content.guia.portada.titulo+' '+content.guia.portada.destacado;
  assert.ok(home.replace(/<[^>]+>/g,'').includes(title));
  assert.match(title,/en 7 pasos/);
  assert.doesNotMatch(home,/(?:7|siete) días|Días 1–3|Día 7|Guion gráfico|Tres estilos/i);
  assert.match(home,/href="#guia-gratuita-ia" class="btn guide-shortcut"[^>]*><span aria-hidden="true">🎁<\/span> Guía<\/a>\s*<a href="#contacto"/);
  const section=home.split('<section id="guia-gratuita-ia"')[1].split('</section>')[0];
  assert.match(section,/Pasos 1–3[\s\S]+Pasos 4–6[\s\S]+Paso 7/);
  assert.match(home,/class="guide-nav" href="#guia-gratuita-ia"><span aria-hidden="true">🎁<\/span> Guía gratuita de IA<\/a>/);
  assert.match(section,/href="\/guia-gratuita-de-ia">Abrir guía/);
  assert.match(section,/placeholder="Tu email para recibir la guía en PDF"/);
  assert.match(section,/También puedes recibir la guía en PDF por email/);
  assert.match(section,/type="submit" aria-label="Enviar la guía en PDF"[^>]*>\s*<svg[^>]*><use href="#send"/);
  assert.match(section,/id="guia-estado" role="status"/);
  assert.match(section,/<form id="guia-form" method="post" action="\/api\/guia-gratuita-ia">/);
  assert.deepEqual([...section.matchAll(/aria-controls="guia-ejemplo" aria-pressed="(\w+)">([^<]+)/g)].map(m=>m.slice(1)),
    [['true','Imágenes'],['false','Vídeo'],['false','Portada del vídeo']]);
  assert.match(section,/Paso 7<\/b> Crea la portada y analiza el rendimiento del reel/);
  assert.match(section,/<video controls playsinline preload="none"[^>]*gilgamesh\.mp4/);
  assert.match(section,/portada-ichigo\.webp/);
});

test('both email formats use the seven-step guide title independently of the homepage',()=>{
  const mail=guideEmail({base:'https://example.org',pdf:'https://example.org/guide.pdf',online:''});
  const title=content.emails.guia.titulo+' '+content.emails.guia.destacado;
  assert.match(title,/7 pasos/);
  assert.ok(mail.textContent.startsWith(title));
  assert.ok(mail.htmlContent.replace(/<[^>]+>/g,'').includes(title));
});

test('every dynamic label read from the catalogs exists',()=>{
  const scripts={
    'guia':'guia','audiencia':'comunes','comunidad':'comunes','propuestas/escena':'comunes','portada':'home',
    'automatizacion-redes-sociales':'automatizacion','estudio':'home','estimate':'colaboraciones'
  };
  for (const [file,group] of Object.entries(scripts)){
    const js=readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8');
    for (const [,obj,part,key] of js.matchAll(/(?<![.\w])(ui|demo|compartido|uiHome|uiTarifas)\.(?:(comunes|home|colaboraciones)\.)?(\w+)/g)){
      const dictionary=part || (obj==='compartido'?'comunes':group);
      assert.equal(typeof content[dictionary].interfaz[key],'string',file+' → '+dictionary+'.interfaz.'+key);
    }
  }
});
