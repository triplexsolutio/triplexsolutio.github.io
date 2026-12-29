import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {content,readCatalog} from './contenido.mjs';
import {webPage,english,guideFile} from './idiomas.mjs';
import {localShop} from '../venta/local.mjs';

const pages=['index.html','colaboraciones.html','automatizacion-redes-sociales.html',
  'aviso-legal.html','privacidad.html','politica-cookies.html',guideFile];
const en=file=>webPage(file,{lang:'en'});

test('English web catalogs cover the Spanish text keys without translating attachments',()=>{
  function compare(source,target,path){
    if(typeof source==='string'){
      assert.equal(typeof target,'string',path);
      if(source)assert.ok(target.trim(),path);
      return;
    }
    assert.deepEqual(Object.keys(target).sort(),Object.keys(source).sort(),path);
    for(const key in source)compare(source[key],target[key],path+'.'+key);
  }
  for(const name of ['comunes','home','servicios','colaboraciones','automatizacion','guia','legales','clase']){
    compare(content[name],english[name],name);
  }
  for(const name of ['emails','kit'])assert.equal(english[name],undefined);
  const js=readFileSync(new URL('../aula.js',import.meta.url),'utf8');
  for(const [,key] of js.matchAll(/\bui\.(\w+)/g)){
    assert.equal(typeof (english.clase.interfaz[key]??english.clase[key]),'string',key);
  }
});

test('both versions have a language link, matching anchors and translated metadata',()=>{
  for(const file of pages){
    const es=webPage(file);
    const html=en(file);
    const path=file==='index.html'?'/':'/'+file.slice(0,-5);
    for(const [lang,text,other,alternate] of [['es',es,'en','/en'+path],['en',html,'es',path]]){
      assert.ok(text.includes('<html lang="'+lang+'">'));
      assert.ok(text.includes('hreflang="'+other+'" href="'+alternate+'"'),file);
      assert.ok(text.includes('hreflang="'+other+'" href="https://triplexsolutio.dev'+alternate+'"'));
      assert.equal(text.match(/class="languages"/g)?.length,1);
      assert.doesNotMatch(text,/undefined|\{\{ site\.data|<!--language-->/);
    }
    const ids=text=>[...text.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(ids(html),ids(es),file);
    assert.notEqual(html.match(/<title>(.+?)<\/title>/)[1],es.match(/<title>(.+?)<\/title>/)[1]);
    for(const [tag,url] of html.matchAll(/<a \b[^>]*?href="([^"]+)"/g)){
      if(!tag.includes('hreflang='))assert.match(url,/^(?:#|https:|mailto:|\/en\/|\/TriplexSolutio-Media-Kit\.pdf)/,file+' '+url);
    }
    for(const [,url] of html.matchAll(/(?:src|poster)="([^"]+)"/g))assert.match(url,/^(?:https:|\/(?!en\/))/);
  }
  assert.match(en('index.html'),/rel="canonical" href="https:\/\/triplexsolutio.dev\/en\/"/);
  assert.match(en('colaboraciones.html'),/href="\/TriplexSolutio-Media-Kit.pdf[^"]*" download/);
  assert.match(en('index.html'),/Spanish PDF/);
});

test('the guide keeps media and all skill commands in the same order',()=>{
  const text=readCatalog('../content/en/').aula;
  const source=content.aula;
  assert.equal(text.steps.length,source.steps.length);
  for(const [i,step] of source.steps.entries()){
    const translated=text.steps[i];
    assert.equal(step.options?.length,translated.options?.length);
    for(const [j,item] of [step,...(step.options||[])].entries()){
      const other=j===0?translated:translated.options[j-1];
      for(const field of ['title','label','prompt','alt','intro']){
        if(item[field])assert.ok(other[field]&&other[field]!==item[field],field+' '+i);
      }
      assert.deepEqual(other.prompt.match(/\$[\w-]+/g),item.prompt.match(/\$[\w-]+/g));
    }
  }
  for(const film of source.examples)assert.ok(text.examples[film.title]?.text);
  for(const skill of source.skills)assert.ok(text.skills[skill.id]&&text.groups[skill.group]);
  const media=html=>[...html.matchAll(/(?:src|poster|data-film)="\/?(muestras\/[^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(media(en(guideFile)),media(webPage(guideFile)));
  for(const mode of ['off','local','test','live']){
    const html=webPage(guideFile,{lang:'en',mode});
    assert.ok(html.includes('Buy the pack · €29.99'));
    assert.ok(html.includes('href="/en/privacidad#pedidos"'));
    assert.ok(html.includes('href="/en/aviso-legal#compra"'));
    assert.equal(html.includes('id="order" class="btn" type="button" disabled'),mode==='off');
    assert.equal(html.match(/type="checkbox" required/g).length,2);
  }
});

test('monthly figures change format without changing the graph, links or CSS shares',()=>{
  const html=en('index.html'),es=webPage('index.html');
  for(const re of [/<template>.*?<\/template>/g,/--share:[\d.]+%/g,/datetime="[^"]+"/g]){
    const values=text=>text.replace(/<!--.*?-->/g,'').match(re);
    assert.deepEqual(values(html),values(es));
  }
  assert.doesNotMatch(html,/más de \d+ mil|\d,\d+ %|\d+ (?:ene|abr|ago|dic)\b/);
  assert.match(html,/\d+\.\d{2}% engagement rate/);
});

test('local and hosted preview forms use English and leave the attachment alone',()=>{
  for(const file of ['index.html',guideFile]){
    const local=webPage(file,{lang:'en',env:{LOCAL_MAIL_PREVIEW:true}});
    assert.ok(local.includes('data-preview="Test email ready"'));
    if(file===guideFile){
      assert.match(local,/<h2>Get the guide by email<\/h2>/);
      assert.match(local,/<span>Test delivery<\/span>/);
    }
    assert.match(local,/download="Guia-IA-TriplexSolutio.eml"/);
    const hosted=webPage(file,{lang:'en',env:{VERCEL_ENV:'preview',PACK_MODE:'test',VERCEL_URL:'triplexsolutio-review.vercel.app'}});
    assert.match(hosted,/Generate email/);
    assert.doesNotMatch(hosted,/type="email"|Generar correo|Prueba el correo/);
  }
});

test('all pages render in live mode and seller data stays escaped in both languages',()=>{
  const seller={name:'A & B',details:'A & B · <Address>',address:'<Address>',form:'A & B'};
  for(const lang of ['en','es']){
    const live=Object.fromEntries(pages.map(file=>[file,webPage(file,{lang,seller,mode:'live'})]));
    assert.equal(live['politica-cookies.html'],webPage('politica-cookies.html',{lang}));
    const page=live['aviso-legal.html'];
    assert.match(page,/A &amp; B · &lt;Address&gt;/);
    assert.doesNotMatch(page,/<Address>|undefined/);
    assert.match(live['privacidad.html'],/A &amp; B/);
    if(lang==='en')assert.match(page,/To A &amp; B, &lt;Address&gt;, triplexsolutio@gmail.com/);
  }
});

test('offline checkout returns to the selected guide, accepting only known locales',async()=>{
  const origin='http://127.0.0.1:8077';
  const shop=localShop({origin,zip:Buffer.from('504b030404000000','hex')});
  for(const lang of ['en','es','invalid']){
    const result=await shop(new Request(origin+'/api/creator-pack',{method:'POST',
      headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({lang,accept:true,immediate:true})}));
    assert.equal(result.status,200);
    const url=new URL((await result.json()).url);
    assert.equal(url.origin,origin);
    assert.equal(url.pathname,(lang==='en'?'/en':'')+'/guia-gratuita-de-ia');
    assert.equal(url.hash,'#pack');
  }
});
