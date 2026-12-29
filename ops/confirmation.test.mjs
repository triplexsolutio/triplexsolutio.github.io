import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument,PDFRawStream,PageSizes,decodePDFRawStream} from 'pdf-lib';
import common from '../content/comunes.json' with {type:'json'};
import legal from '../content/legales.json' with {type:'json'};
import {confirmationPdf} from '../venta/confirmation.mjs';
import {sellerDetails,sellerLegal} from '../venta/seller.mjs';
import {content,renderPage} from './contenido.mjs';
import {readFileSync} from 'node:fs';
import {testShop} from '../venta/local.mjs';
import {shop,webhook} from '../venta/pack.mjs';

const order={
  reference:'01234567-89ab-4cde-8567-890123456789',terms:'1.0',immediate:true,
  acceptedAt:Date.parse('2026-12-28T16:30:00Z'),created:Date.parse('2026-12-28T16:31:30Z'),
  email:'private@example.invalid',intent:'private-intent',download:'private-link'
};

// Standard PDF Helvetica uses WinAnsi encoding. Read the actual text operators
// so missing terms cannot be hidden by a correct page count or PDF metadata.
function confirmationText(doc){
  const decoder=new TextDecoder('windows-1252');
  const text=[];
  for(const [,stream] of doc.context.enumerateIndirectObjects()){
    if(!(stream instanceof PDFRawStream))continue;
    const ops=Buffer.from(decodePDFRawStream(stream).decode()).toString('ascii');
    for(const [,hex] of ops.matchAll(/<([0-9A-F]+)> Tj/g)){
      text.push(decoder.decode(Buffer.from(hex,'hex')));
    }
  }
  return text.join(' ');
}

for(const testMode of [true,false]){
  test('one-page purchase confirmation with the current terms and no download secret · '+(testMode?'test':'live'),async()=>{
    const bytes=await confirmationPdf(order,testMode);
    assert.ok(Buffer.isBuffer(bytes));
    const doc=await PDFDocument.load(bytes);
    assert.equal(doc.getPageCount(),1);
    const {width,height}=doc.getPage(0).getSize();
    assert.deepEqual([width,height],PageSizes.A4);
    const text=confirmationText(doc);
    assert.equal(text.includes('PRUEBA SIN CARGO'),testMode);
    assert.equal(text.includes('PAGO ÚNICO'),!testMode);
    for(const value of [order.reference,'17:30 (Madrid)','17:31','29,99 €',common.interfaz.correo,
        'solicitaste la entrega inmediata','reconociste que perderías el derecho de desistimiento',
        ...Object.values(legal.compra)]){
      assert.ok(text.includes(value),'Missing in confirmation: '+value);
    }
    assert.doesNotMatch(text,/private|token=/);
  });
}

test('do not confirm a different edition or unrecorded consent',async()=>{
  for(const change of [{terms:'2.0'},{immediate:false},{acceptedAt:undefined},{reference:''}]){
    await assert.rejects(confirmationPdf({...order,...change},true),/Invalid confirmation data/);
  }
});

const publicFields={
  PACK_SELLER_NAME:'Ejemplo & Pruebas SL',PACK_SELLER_NIF:'NIF-DE-PRUEBA',
  PACK_SELLER_ADDRESS:'Calle del Ejemplo 10, 00000 Localidad, España',
  PACK_SELLER_PHONE:'+34 000 000 000',PACK_SELLER_REGISTRATION:'Registro de prueba, hoja 111'
};
const live={PACK_MODE:'live',VERCEL_ENV:'production',...publicFields};

test('seller identity is escaped in the legal pages, and omitted in Preview and local builds',async()=>{
  const seller=sellerDetails(live);
  const values={...content,legales:sellerLegal(seller)};
  for(const name of ['aviso-legal','privacidad']){
    const source=readFileSync(new URL('../'+name+'.html',import.meta.url),'utf8');
    const html=renderPage(source,name,values);
    assert.ok(html.includes('Ejemplo &amp; Pruebas SL'));
    if(name==='aviso-legal')assert.ok(html.includes(publicFields.PACK_SELLER_PHONE));
    assert.ok(!renderPage(source,name).includes('Ejemplo &amp; Pruebas SL'));
  }
  for(const setting of [{PACK_MODE:'test'},{VERCEL_ENV:'preview'},{VERCEL_ENV:undefined}]){
    assert.equal(sellerDetails({...live,...setting}),null);
  }
  const preview=confirmationText(await PDFDocument.load(await confirmationPdf(order,true,seller)));
  assert.ok(!preview.includes(publicFields.PACK_SELLER_NIF));
  for(const key of ['NAME','NIF','ADDRESS','PHONE']){
    assert.throws(()=>sellerDetails({...live,['PACK_SELLER_'+key]:' '}),/invalid seller field/);
  }
  assert.ok(sellerDetails({...live,PACK_SELLER_REGISTRATION:undefined}));
});

for(const delayed of [false,true])test('live path with fake providers delivers one PDF · '+(delayed?'return before webhook':'webhook before return'),async()=>{
  const site='https://triplexsolutio.dev';
  const {env,deps,sessions}=testShop('http://localhost:8077',Buffer.from('504b030404000000','hex'));
  Object.assign(env,live,{PACK_SITE_URL:site,STRIPE_SECRET_KEY:'rk_live_offline'});
  const create=deps.stripe.checkout.sessions.create;
  deps.stripe.checkout.sessions.create=async params=>{
    const s=await create(params);
    sessions.delete(s.id);
    s.id=s.id.replace('cs_test_','cs_live_');
    s.livemode=s.payment_intent.livemode=s.payment_intent.latest_charge.livemode=true;
    sessions.set(s.id,s);
    return s;
  };
  const start=variables=>shop(new Request(site+'/api/creator-pack',{method:'POST',
    headers:{origin:site,'content-type':'application/json'},body:JSON.stringify({accept:true,immediate:true})}),variables,deps);
  assert.equal((await start({...env,PACK_SELLER_NAME:undefined})).status,503);
  assert.equal(sessions.size,0);
  const checkout=await start(env);
  assert.equal(checkout.status,200);
  const cookie=checkout.headers.get('set-cookie').split(';')[0];
  const [session]=sessions.values();
  const mails=[];
  deps.transport=async(_,options)=>{
    mails.push(JSON.parse(options.body));
    return Response.json({messageId:'offline'});
  };
  const confirm=(value=cookie,origin=site)=>shop(new Request(site+'/api/creator-pack',{method:'POST',
    headers:{origin,cookie:value,'content-type':'application/json'},body:JSON.stringify({confirmSession:session.id})}),env,deps);
  if(delayed){
    assert.equal((await confirm('')).status,403);
    assert.equal((await confirm(cookie,'https://other.invalid')).status,403);
    session.payment_status='unpaid';
    assert.deepEqual(await (await confirm()).json(),{status:'pending'});
    session.payment_status='paid';
    session.amount_total=1;
    assert.deepEqual(await (await confirm()).json(),{status:'pending'});
    assert.equal(mails.length,0);
    session.amount_total=2999;
    const paid=await (await confirm()).json();
    assert.equal(paid.status,'paid');
    const zip=await shop(new Request(new URL(paid.download,site)),env,deps);
    assert.equal(zip.status,200);
    assert.equal(Buffer.from(await zip.arrayBuffer()).toString('hex'),'504b030404000000');
    assert.equal(mails.length,1);
  }
  const payload=JSON.stringify({type:'checkout.session.completed',livemode:true,data:{object:session}});
  const signature=deps.stripe.webhooks.generateTestHeaderString({payload,secret:env.STRIPE_WEBHOOK_SECRET});
  for(let i=0;i<2;i++){
    const req=new Request(site+'/api/stripe-webhook',{method:'POST',headers:{'stripe-signature':signature},body:payload});
    assert.equal((await webhook(req,env,deps)).status,200);
  }
  assert.equal((await (await confirm()).json()).status,'paid');
  assert.equal(mails.length,1);
  const [mail]=mails;
  assert.equal(mail.to[0].email,session.customer_details.email);
  assert.equal(mail.attachment.length,1);
  assert.doesNotMatch(mail.htmlContent,/NIF-DE-PRUEBA/);
  const pdf=await PDFDocument.load(Buffer.from(mail.attachment[0].content,'base64'));
  assert.equal(pdf.getPageCount(),1);
  const text=confirmationText(pdf);
  for(const value of Object.values(publicFields))assert.ok(text.includes(value));
  assert.ok(text.includes(sellerDetails(env).form));
});
