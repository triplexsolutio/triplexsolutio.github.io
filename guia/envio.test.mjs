import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {handle,route} from './envio.mjs';
import datos from './datos.cjs';
import {escapeHtml} from '../ops/escape.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
const pdf=await readFile(new URL('../muestras/guia-ia.pdf',import.meta.url));
const {emails}=datos;
const url='https://triplexsolutio.dev';
const publicPdf=url+'/muestras/guia-ia.pdf';
const publicGuide=url+'/guia-gratuita-de-ia';
const legacyGuide='https://animeveritas.com/guide-to-using-ai';

function database() {
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('./limite.sql',import.meta.url),'utf8'));
  return {
    db,
    prepare(sql) {
      const statement=db.prepare(sql);
      return {bind:(...args)=>({
        run:()=>Promise.resolve({meta:statement.run(...args)}),
        all:()=>({results:statement.all(...args)})
      })};
    },
    async batch(statements) {
      db.exec('BEGIN');
      try {return statements.map(s=>s.all())}
      finally {db.exec('COMMIT')}
    }
  };
}

async function run({address='Ejemplo@example.org',origin=url,turnstile=true,ready=true,
    action='guia_ia',hostname='triplexsolutio.dev',
    db=database(),now=Date.now,onSend=()=>{},
    bytes=pdf,contact=204,send=201, token='test', destination=publicGuide}={}) {
  const request=new Request(url+route,{method:'POST',headers:{Origin:origin,'Content-type':'application/json'},
    body:JSON.stringify({email:address,token})});
  const env={GUIDE_DB:db,BREVO_API_KEY:'fake',TURNSTILE_SECRET_KEY:'test',TURNSTILE_SITE_KEY:'test',
    GUIDE_PUBLIC_URL:ready?destination:'', ASSETS:{fetch:async u=>{
      assert.equal(u.pathname,'/muestras/guia-ia.pdf');
      return new Response(bytes);
    }}};
  const calls=[];
  const response=await handle({request,env},async (u,opts)=>{
    calls.push(u);
    if(u.endsWith('/siteverify'))return Response.json({success:turnstile,action,hostname});
    const data=JSON.parse(opts.body);
    assert.equal(opts.headers['api-key'],'fake');
    if(u.endsWith('/contacts')){
      assert.deepEqual(data,{email:address.trim().toLowerCase(),listIds:[10],updateEnabled:true});
      return new Response(null,{status:contact});
    }
    assert.equal(u,'https://api.brevo.com/v3/smtp/email');
    assert.equal(data.to[0].email,address.trim().toLowerCase());
    assert.equal(data.sender.id,1);
    assert.equal(data.subject,emails.guia.asunto);
    assert.equal(data.attachment.length,1);
    assert.equal(data.attachment[0].name,'Guia-IA-TriplexSolutio.pdf');
    for (const body of [data.textContent,data.htmlContent]) {
      const format=body===data.htmlContent ? escapeHtml : value=>value;
      assert(body.includes(publicPdf) && body.includes(format(emails.guia.abrirPdf)));
      assert(body.includes(format(emails.guia.plan)) && body.includes(format(emails.guia.adjunto)));
      assert(body.includes('https://www.instagram.com/triplexsolutio/'));
      assert.doesNotMatch(body,/Soy Carlos|127\.0\.0\.1|localhost|7 días|una semana/i);
      assert(body.includes(publicGuide));
      assert.doesNotMatch(body,/animeveritas/i);
      assert.equal(body.split(format(emails.guia.verOnline)).length-1,2);
      for (const step of emails.guia.ejercicios) {
        assert(body.includes(format(step.titulo)) && body.replace(/<[^>]+>/g,'').includes(format(step.descripcion)));
      }
    }
    assert.equal(data.htmlContent.split('class="step"').length-1,7);
    assert.ok(data.htmlContent.includes('href="'+publicGuide+'#pack"'));
    assert.ok(data.htmlContent.includes('href="'+datos.higgsfield+'"'));
    assert.match(data.subject,/7 pasos/);
    assert.match(data.htmlContent,/href="https:\/\/windsor\.ai\?fpr=triplexsolutio-89a67e"[^>]*>Windsor\.ai<\/a>/);
    assert.equal(data.textContent.match(/^Paso [1-7] · /gm)?.length,7);
    assert(data.htmlContent.includes(url+'/art/triplexsolutio.webp'));
    assert(data.htmlContent.includes(url+'/muestras/aula/choque.webp'));
    assert.deepEqual(Buffer.from(data.attachment[0].content,'base64'),pdf);
    await onSend();
    return Response.json({messageId:'test'},{status:send});
  },now);
  const body=await response.json();
  return {status:response.status, calls:calls.length,...(response.status===200?body:{})};
}
test('new and returning visitors receive one transactional PDF',async()=>{
 for(const contact of [201,204])assert.deepEqual(await run({contact}),{status:202,calls:3});
});
test('the published PDF contains the public guide, pack and affiliate links only',()=>{
  const {higgsfield,windsor}=JSON.parse(readFileSync(new URL('../content/aula.json',import.meta.url),'utf8'));
  // ReportLab stores the clickable URI annotations as uncompressed literal strings.
  const links=Array.from(pdf.toString('latin1').matchAll(/\/URI\s+\(([^)]*)\)/g),m=>m[1]);
  assert.deepEqual(new Set(links),new Set([publicGuide,publicGuide+'#pack',higgsfield,windsor]));
  const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
  assert.ok(sitemap.includes('<loc>'+publicGuide+'</loc>'));
});
test('send both TriplexSolutio links even under the previous PDF-only setting',async()=>{
 for(const destination of [publicGuide,publicPdf])
   assert.deepEqual(await run({destination}),{status:202,calls:3});
 for(const destination of [legacyGuide,'https://example.org/guia',publicGuide+'?redirect=example.org',url+'/skills'])
   assert.deepEqual(await run({destination}),{status:503,calls:0});
});
test('local preview renders the seven-step guide and PDF without making a network request',async()=>{
  const request=new Request('http://127.0.0.1:8078'+route,{method:'POST',
    headers:{origin:'http://127.0.0.1:8077','content-type':'application/json'},
    body:JSON.stringify({email:'preview@example.org'})});
  let message,calls=0;
  const env={LOCAL_MAIL_PREVIEW:true,ASSETS:{fetch:async()=>new Response(pdf)},
    preview(payload){message=payload;return new Response('preview')}};
  const response=await handle({request,env},()=>{calls++; throw Error('Offline preview')});
  assert.equal(response.status,200);
  assert.equal(calls,0);
  assert.match(message.subject,/7 pasos/);
  assert.ok(message.htmlContent.includes('href="http://127.0.0.1:8077/guia-gratuita-de-ia"'));
  assert.ok(message.textContent.includes('http://127.0.0.1:8077/muestras/guia-ia.pdf'));
  assert.doesNotMatch(message.htmlContent,/triplexsolutio\.dev|animeveritas\.com/);
  assert.deepEqual(Buffer.from(message.attachment[0].content,'base64'),pdf);
});
test('refuse invalid submissions without calling Brevo',async()=>{
 for(const address of ['foo','a@example.org\r\nBcc:spam','a\0b@example.org','a..b@example.org','a@-example.org','a@b@example.org','@example.org'])
  assert.deepEqual(await run({address}),{status:400,calls:0});
 for(const opts of [{origin:'https://example.org'},{token:''},{ready:false}])
  assert.equal((await run(opts)).calls,0);
 for(const opts of [{turnstile:false},{hostname:'other.example.org'},{action:'contact'}])
  assert.deepEqual(await run(opts),{status:403,calls:1});
 assert.deepEqual(await run({bytes:'<html>404'}),{status:502,calls:1});
});
test('a truncated PDF never reaches Brevo or blocks a retry with a complete attachment',async()=>{
  const db=database();
  const address='ejemplo+pdf@example.org';
  assert.deepEqual(await run({db,address,bytes:pdf.subarray(0,-20)}),{status:502,calls:1});
  assert.deepEqual(await run({db,address}),{status:202,calls:3});
});
test('no false success or sending before saving',async()=>{
 assert.deepEqual(await run({contact:429}),{status:429,calls:2});
 assert.deepEqual(await run({send:500}),{status:502,calls:3});
});

test('a rolling 24 hours starts at acceptance and repeated attempts do not extend it',async()=>{
  const db=database();
  let time=1000;
  const now=()=>time;
  assert.equal((await run({db,now,onSend:()=>{time+=3000}})).status,202);
  const row=db.db.prepare('SELECT * FROM guide_delivery').get();
  assert.match(row.recipient,/^[a-f0-9]{64}$/);
  assert.equal(row.expires_at,time+86400000);
  time+=86399999;
  assert.deepEqual(await run({db,now,address:'  EJEMPLO@Example.Org '}),{status:200,calls:1,alreadySent:true});
  assert.equal((await run({db,now,address:'other@example.org'})).status,202);
  time++;
  assert.equal((await run({db,now})).status,202);
  assert.equal(db.db.prepare('SELECT count(*) n FROM guide_delivery').get().n,2);
});

test('concurrent submissions reserve exactly one delivery',async()=>{
  const db=database();
  const results=await Promise.all(Array.from({length:6},()=>run({db})));
  assert.equal(results.filter(r=>r.status===202).length,1);
  assert.equal(results.filter(r=>r.calls===1 && (r.pending||r.alreadySent)).length,5);
});

test('only explicit failures free the reservation for retry',async()=>{
  const db=database();
  for (const opts of [{bytes:'bad'},{contact:429},{send:500}]) {
    assert((await run({db,...opts})).status>=400);
    assert.equal(db.db.prepare('SELECT count(*) n FROM guide_delivery').get().n,0);
  }
  assert.equal((await run({db})).status,202);
  assert.equal((await run({db,turnstile:false})).status,403);
  const other=database();
  assert.equal((await run({db:other,onSend:()=>{throw Error('timeout')}})).status,502);
  assert.deepEqual(await run({db:other}),{status:200,calls:1,pending:true});
  assert.deepEqual(await run({db:null}),{status:503,calls:0});
});
