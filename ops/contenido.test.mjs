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
  assert.match(page,/<button data-service="3"[^>]+><span>04<\/span>Test 123 /);
  assert.match(page,/<option value="3">Test 123<\/option>/);
});

test('the web and both email formats share the guide title',()=>{
  const mail=guideEmail({base:'https://example.org',pdf:'https://example.org/guide.pdf',online:''});
  const title=content.guia.portada.titulo+' '+content.guia.portada.destacado;
  assert.ok(mail.textContent.startsWith(title));
  for (const html of [mail.htmlContent,renderPage(source('index'),'index')]){
    assert.ok(html.replace(/<[^>]+>/g,'').includes(title));
  }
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
