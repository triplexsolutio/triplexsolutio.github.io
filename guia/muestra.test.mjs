import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle,route,previewOrigin} from './envio.mjs';
import {preview,previewForm} from './muestra.mjs';
import {aulaPage} from '../ops/aula.mjs';
import {renderPage} from '../ops/contenido.mjs';

const pdf=readFileSync(new URL('../muestras/guia-ia.pdf',import.meta.url));
const deployment={
  VERCEL_ENV:'preview',PACK_MODE:'test',VERCEL_URL:'triplexsolutio-review.vercel.app',
  VERCEL_BRANCH_URL:'triplexsolutio-git-review.vercel.app'
};
const base='https://'+deployment.VERCEL_URL;
const prod='https://triplexsolutio.dev';
const homes=[
  renderPage(readFileSync(new URL('../index.html',import.meta.url),'utf8'),'index.html'),
  aulaPage('test')
];

test('only test Preview replaces both forms with a labelled EML sample without an email field',()=>{
  for (const html of homes) {
    const page=previewForm(html,deployment);
    const form=page.match(/<form id="guia-form"[^]*?<\/form>/)[0];
    assert.match(form,/data-sample data-preview=/);
    assert.match(form,/Generar correo/);
    assert.match(form,/Vista previa\./);
    assert.match(form,/download="Guia-IA-TriplexSolutio.eml"/);
    assert.doesNotMatch(form,/type="email"|name="email"|Guardaré tu correo/);
    const local=previewForm(html,{LOCAL_MAIL_PREVIEW:true});
    assert.match(local,/id="guia-correo" type="email"/);
    assert.match(local,/Prueba local sin envío ni registro real/);
    assert.doesNotMatch(local,/data-sample/);
    for (const overrides of [{VERCEL_ENV:'production'},{VERCEL_ENV:'development'},{PACK_MODE:'live'},
        {VERCEL_URL:'other.vercel.app'},{BREVO_API_KEY:'fake'},{TURNSTILE_SECRET_KEY:'fake'},{TURNSTILE_SITE_KEY:'fake'}]) {
      const env={...deployment,...overrides};
      assert.equal(previewOrigin(env),null);
      assert.equal(previewForm(html,env),html);
    }
  }
});

async function sample({url=base,origin=url,body={preview:true},settings={},expected=200}={}) {
  const request=new Request(url+route,{method:'POST',headers:{Origin:origin,'Content-type':'application/json'},
    body:JSON.stringify(body)});
  let calls=0;
  const network=()=>{calls++;throw Error('No external services')};
  const env={...deployment,...settings,GUIDE_DB:{reserve:network},preview,
    ASSETS:{fetch:async()=>new Response(pdf)}};
  const response=await handle({request,env},network);
  assert.equal(calls,0);
  assert.equal(response.status,expected);
  assert.equal(response.headers.get('Cache-Control'),'no-store');
  return response;
}

test('a same-origin Preview produces an EML with the exact guide PDF and immutable deployment links',async()=>{
  const response=await sample({url:'https://'+deployment.VERCEL_BRANCH_URL});
  assert.equal(response.headers.get('Content-Type'),'message/rfc822');
  assert.match(response.headers.get('Content-Disposition'),/^attachment;/);
  const raw=await response.text();
  assert.ok(Buffer.byteLength(raw)<4_500_000);
  const [headers,htmlPart,pdfPart]=raw.split('--TS-guia');
  assert.match(headers,/To: preview@example\.invalid\r\n/);
  const decode=part=>Buffer.from(part.split('\r\n\r\n')[1],'base64');
  const html=decode(htmlPart).toString();
  for (const path of ['/guia-gratuita-de-ia','/guia-gratuita-de-ia#pack','/muestras/guia-ia.pdf']) {
    assert.ok(html.includes('href="'+base+path+'"'));
  }
  assert.doesNotMatch(html,/href="https:\/\/triplexsolutio\.dev|localhost|127\.0\.0\.1/);
  assert.match(pdfPart,/Content-Type: application\/pdf/);
  assert.ok(decode(pdfPart).equals(pdf));
});

test('no Preview response for personal data, foreign origins, production, or misconfigured stages',async()=>{
  await sample({body:{preview:true,email:'example@example.org'},expected:400});
  await sample({body:{email:'example@example.org'},expected:400});
  await sample({origin:prod,expected:403});
  await sample({url:prod,expected:403});
  await sample({url:'http://'+deployment.VERCEL_URL,expected:403});
  await sample({settings:{PACK_MODE:'live'},expected:503});
  const secrets={BREVO_API_KEY:'fake',TURNSTILE_SITE_KEY:'fake',TURNSTILE_SECRET_KEY:'fake',
    GUIDE_PUBLIC_URL:prod+'/guia-gratuita-de-ia'};
  await sample({settings:secrets,expected:503});
  await sample({url:prod,settings:{...secrets,VERCEL_ENV:'production',PACK_MODE:'live'},expected:400});
  await sample({url:prod,settings:{VERCEL_ENV:'production',LOCAL_MAIL_PREVIEW:true},expected:503});
});
