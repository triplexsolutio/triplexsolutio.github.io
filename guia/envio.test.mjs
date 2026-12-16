import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {handle,route} from './envio.mjs';
const pdf=await readFile(new URL('../muestras/guia-ia.pdf',import.meta.url));
const url='https://triplexsolutio.pages.dev';
const publicPdf=url+'/muestras/guia-ia.pdf';
const publicGuide='https://animeveritas.com/guide-to-using-ai';

async function run({address='Ejemplo@example.org',origin=url,turnstile=true,ready=true,
    bytes=pdf,contact=204,send=201, token='test', destination=publicPdf}={}) {
  const request=new Request(url+route,{method:'POST',headers:{Origin:origin,'Content-type':'application/json'},
    body:JSON.stringify({email:address,token})});
  const env={BREVO_API_KEY:'fake',TURNSTILE_SECRET_KEY:'test',TURNSTILE_SITE_KEY:'test',
    GUIDE_PUBLIC_URL:ready?destination:'', ASSETS:{fetch:async u=>{
      assert.equal(u.pathname,'/muestras/guia-ia.pdf');
      return new Response(bytes);
    }}};
  const calls=[];
  const response=await handle({request,env},async (u,opts)=>{
    calls.push(u);
    if(u.endsWith('/siteverify'))return Response.json({success:turnstile,action:'guia_ia',hostname:'triplexsolutio.pages.dev'});
    const data=JSON.parse(opts.body);
    assert.equal(opts.headers['api-key'],'fake');
    if(u.endsWith('/contacts')){
      assert.deepEqual(data,{email:'ejemplo@example.org',listIds:[10],updateEnabled:true});
      return new Response(null,{status:contact});
    }
    assert.equal(u,'https://api.brevo.com/v3/smtp/email');
    assert.equal(data.to[0].email,'ejemplo@example.org');
    assert.equal(data.sender.id,1);
    assert.equal(data.subject,'Tu guía gratuita para crear con IA en 7 días');
    assert.equal(data.attachment.length,1);
    assert.equal(data.attachment[0].name,'Guia-IA-TriplexSolutio.pdf');
    for (const body of [data.textContent,data.htmlContent]) {
      assert(body.includes(publicPdf) && body.includes('Abrir la guía en PDF'));
      assert(body.includes('Tu plan de 7 días') && body.includes('PDF adjunto'));
      assert(body.includes('https://animeveritas.com/') && body.includes('https://www.instagram.com/triplexsolutio/'));
      assert.doesNotMatch(body,/Soy Carlos|127\.0\.0\.1|localhost/i);
      assert.equal(body.includes(publicGuide),destination===publicGuide);
      assert.equal(body.split('Ver la guía online').length-1,destination===publicGuide?2:0);
    }
    assert.equal(data.htmlContent.split('class="day"').length-1,7);
    assert(data.htmlContent.includes(url+'/art/triplexsolutio.webp'));
    assert(data.htmlContent.includes(url+'/muestras/guia-estilos.webp'));
    assert.deepEqual(Buffer.from(data.attachment[0].content,'base64'),pdf);
    return Response.json({messageId:'test'},{status:send});
  });
  return {status:response.status, calls:calls.length};
}
test('new and returning visitors receive one transactional PDF',async()=>{
 for(const contact of [201,204])assert.deepEqual(await run({contact}),{status:202,calls:3});
});
test('only allow the published guide or the official PDF link',async()=>{
 assert.deepEqual(await run({destination:publicGuide}),{status:202,calls:3});
 assert.deepEqual(await run({destination:'https://example.org/guia'}),{status:503,calls:0});
});
test('refuse invalid submissions without calling Brevo',async()=>{
 for(const opts of [{address:'foo'},{address:'a@example.org\r\nBcc:spam'},{origin:'https://example.org'},{token:''},{ready:false}])
  assert.equal((await run(opts)).calls,0);
 assert.deepEqual(await run({turnstile:false}),{status:403,calls:1});
 assert.deepEqual(await run({bytes:'<html>404'}),{status:502,calls:1});
});
test('no false success or sending before saving',async()=>{
 assert.deepEqual(await run({contact:429}),{status:429,calls:2});
 assert.deepEqual(await run({send:500}),{status:502,calls:3});
});
