import {test} from 'node:test';
import assert from 'node:assert/strict';
import {testShop,localShop} from '../venta/local.mjs';
import {shop,webhook} from '../venta/pack.mjs';
import {packEnvironment} from '../venta/environment.mjs';
import {sendPreviewMail} from '../venta/preview-smtp.mjs';
import {receipt as purchaseReceipt} from '../venta/receipt.mjs';
import {checkRelease,verifyRelease,release} from './pack-release.mjs';

const origin='http://localhost:8077';
const endpoint=origin+'/api/creator-pack';
const zip=Buffer.from('504b030404000000','hex');
test('release check refuses a different price, store or edition and never prints provider errors',async()=>{
  const settings={PACK_SITE_URL:'https://triplexsolutio.dev',PACK_SHA256:release.sha256,PACK_ZIP_PATH:release.path,
    STRIPE_PRICE_ID:release.price,BLOB_READ_WRITE_TOKEN:'vercel_blob_rw_'+release.store+'_offline'};
  checkRelease(settings);
  for(const name of Object.keys(settings)){
    assert.throws(()=>checkRelease({...settings,[name]:'invalid'}),/Review the production price/);
  }
  for(const read of [async()=>null,async()=>{throw Error('private')},
    async()=>({blob:{size:zip.length},stream:new Response(zip).body})]){
    await assert.rejects(verifyRelease(settings,read),{message:'Cannot verify the private Creator Pack release.'});
  }
});
function start(input={accept:true,immediate:true},source=origin) {
  return new Request(endpoint,{method:'POST',headers:{origin:source,'Content-Type':'application/json'},body:JSON.stringify(input)});
}
function read(path,cookie) {
  return new Request(new URL(path,origin),{headers:cookie?{cookie}:{}});
}
async function fixture() {
  const mock=testShop(origin,zip);
  const api=req=>shop(req,mock.env,mock.deps);
  const result=await api(start());
  assert.equal(result.status,200);
  const cookie=result.headers.get('set-cookie').split(';')[0];
  const session=mock.sessions.values().next().value;
  const status=()=>api(read(endpoint+'?session_id='+session.id,cookie));
  const get=async()=>await (await status()).json();
  return {...mock,api,cookie,session,get};
}

test('disabled by default, environment separation, same-origin and explicit consents required',async()=>{
  const {env,deps,sessions}=testShop(origin,zip);
  for (const override of [{PACK_MODE:'off'},{PACK_MODE:'live'},{STRIPE_SECRET_KEY:'rk_live_'},{PACK_SIGNING_SECRET:''},
    {PACK_SHA256:'0'.repeat(64)},{PACK_ZIP_PATH:'not-found.zip'},{PACK_SITE_URL:'http://untrusted.invalid'}]) {
    assert.equal((await shop(start(),{...env,...override},deps)).status,503);
  }
  assert.equal((await shop(start(),{})).status,503);
  assert.equal((await shop(start({},'https://other.invalid'),env,deps)).status,403);
  for (const body of [{accept:true},{immediate:true},{accept:true,immediate:'yes'}]) {
    assert.equal((await shop(start(body),env,deps)).status,400);
  }
  assert.equal(sessions.size,0);
});

test('checkout configuration keeps local simulation, Preview and production separate',async()=>{
  const {env,deps,sessions}=testShop(origin,zip);
  const preview={...env,VERCEL_ENV:'preview',VERCEL_URL:'triplexsolutio-qa-example.vercel.app',
    BREVO_API_KEY:undefined,PACK_SMTP_USER:'preview@smtp-brevo.com',PACK_SMTP_KEY:'offline'};
  const live={...env,PACK_MODE:'live',VERCEL_ENV:'production',PACK_SITE_URL:'https://triplexsolutio.dev',
    STRIPE_SECRET_KEY:'rk_live_offline'};
  assert.equal(packEnvironment({}),null);
  assert.equal(packEnvironment({...live,PACK_MODE:'off'}),null);
  assert.equal(packEnvironment(env).PACK_SITE_URL,origin);
  assert.equal(packEnvironment({...env,VERCEL_ENV:'development'}).PACK_MODE,'test');
  assert.equal(packEnvironment(preview).PACK_SITE_URL,'https://'+preview.VERCEL_URL);
  assert.equal(packEnvironment(live).PACK_MODE,'live');
  for(const settings of [
    {...env,VERCEL_ENV:'production'}, {...env,VERCEL_ENV:'staging'},
    {...live,VERCEL_ENV:'preview'}, {...live,VERCEL_ENV:'development'},
    {...live,VERCEL_ENV:undefined}, {...preview,PACK_MODE:'unknown'}
  ]){
    assert.throws(()=>packEnvironment(settings),/checkout setting: PACK_MODE$/);
    assert.equal((await shop(start(),settings,deps)).status,503);
  }
  assert.equal(sessions.size,0);
});

test('build and API reject malformed checkout settings without disclosing their values',async()=>{
  const {env,deps,sessions}=testShop(origin,zip);
  const preview={...env,VERCEL_ENV:'preview',VERCEL_URL:'triplexsolutio-qa-example.vercel.app'};
  const live={...env,PACK_MODE:'live',VERCEL_ENV:'production',PACK_SITE_URL:'https://triplexsolutio.dev',
    STRIPE_SECRET_KEY:'rk_live_offline',PACK_SMTP_USER:'preview@smtp-brevo.com',PACK_SMTP_KEY:'offline'};
  for(const [base,key,value] of [
    [env,'PACK_SITE_URL','malformed-private-url'], [env,'PACK_SITE_URL','http://localhost.invalid'],
    [live,'PACK_SITE_URL',origin], [live,'PACK_SITE_URL',live.PACK_SITE_URL+'/'],
    [preview,'VERCEL_URL','triplexsolutio.dev'], [preview,'VERCEL_URL',preview.VERCEL_URL+'.invalid'],
    [preview,'STRIPE_SECRET_KEY',live.STRIPE_SECRET_KEY], [live,'STRIPE_SECRET_KEY',env.STRIPE_SECRET_KEY],
    [preview,'STRIPE_SECRET_KEY','rk_test_'], [live,'STRIPE_PRICE_ID','prod_incorrect'],
    [preview,'STRIPE_WEBHOOK_SECRET','whsec_'], [live,'STRIPE_WEBHOOK_SECRET','bad_webhook_secret'],
    [preview,'PACK_SIGNING_SECRET','too-short'], [live,'PACK_SIGNING_SECRET',' '.repeat(32)],
    [live,'PACK_SHA256','x'.repeat(64)], [preview,'PACK_ZIP_PATH','private/../archive.zip'],
    [live,'BLOB_READ_WRITE_TOKEN','  '], [live,'BREVO_API_KEY',undefined]
  ]){
    const invalid={...base,[key]:value};
    assert.throws(()=>packEnvironment(invalid),{message:'Missing or invalid checkout setting: '+key});
    for(const result of [await shop(start(),invalid,deps),await webhook(start(),invalid,deps)]){
      assert.equal(result.status,503);
      assert.deepEqual(await result.json(),{});
    }
  }
  assert.equal(sessions.size,0);
});

test('protected Preview accepts only its own checkout and sends one matching ZIP to the QA address',async()=>{
  const host='triplexsolutio-qa-example.vercel.app',site='https://'+host;
  const {env,deps,notify,sessions}=testShop(origin,zip);
  Object.assign(env,{VERCEL_ENV:'preview',VERCEL_URL:host,PACK_SITE_URL:undefined});
  const api=req=>shop(req,env,deps);
  assert.equal((await api(start())).status,403);
  const result=await api(start(undefined,site));
  assert.equal(result.status,200);
  assert.match(result.headers.get('set-cookie'),/^__Host-ts_pack_.*; Secure$/);
  const session=sessions.values().next().value;
  assert.equal(session.metadata.test_origin,site);
  const mails=[];
  deps.transport=async(_,options)=>{
    mails.push(JSON.parse(options.body));
    return Response.json({messageId:'qa'});
  };
  await notify({...session,metadata:{...session.metadata,test_origin:origin}});
  assert.equal(mails.length,0);
  await notify(session);
  await notify(session);
  assert.equal(mails.length,1);
  const [message]=mails;
  assert.deepEqual(message.to,[{email:env.PACK_TEST_RECIPIENT}]);
  assert.notEqual(message.to[0].email,session.customer_details.email);
  assert.equal(message.attachment[0].content,zip.toString('base64'));
  assert.equal(message.attachment.length,2);
  assert.equal(message.attachment[1].name,'Confirmacion-TriplexSolutio.pdf');
  assert.equal(Buffer.from(message.attachment[1].content,'base64').subarray(0,5).toString(),'%PDF-');
  assert.match(message.htmlContent,/iniciar sesión en Vercel/);
  assert.ok(message.htmlContent.includes(site+'/aviso-legal.html#compra'));
  assert.ok(message.htmlContent.includes('https://triplexsolutio.dev/art/triplexsolutio.webp'));
  const smtp={...env,PACK_SMTP_USER:'preview@smtp-brevo.com',PACK_SMTP_KEY:'offline'};
  const connect=config=>{
    assert.ok(config.requireTLS);
    return {sendMail:async m=>{
      assert.equal(m.to.address,env.PACK_TEST_RECIPIENT);
      assert.equal(m.html,message.htmlContent);
      assert.deepEqual(m.attachments[0].content,zip);
      assert.equal(m.attachments[1].contentType,'application/pdf');
      assert.deepEqual(m.attachments[1].content,Buffer.from(message.attachment[1].content,'base64'));
      return {accepted:[m.to.address]};
    }};
  };
  await sendPreviewMail(smtp,message,connect);
  await assert.rejects(sendPreviewMail({...smtp,VERCEL_ENV:'production'},message,connect));
  await assert.rejects(sendPreviewMail({...smtp,PACK_MODE:'live'},message,connect));
  await assert.rejects(sendPreviewMail({...smtp,PACK_TEST_RECIPIENT:session.customer_details.email},message,connect));
  const link=message.textContent.split('\n').find(line=>line.startsWith(site+'/api/creator-pack?token='));
  assert.ok(link&&message.htmlContent.includes(link));
  assert.deepEqual(Buffer.from(await (await api(new Request(link))).arrayBuffer()),zip);
});

test('Preview recovery needs the original browser and fresh Stripe payment, and deduplicates a delayed webhook',async()=>{
  const host='triplexsolutio-test-order.vercel.app',site='https://'+host;
  const {env,deps,notify,sessions}=testShop(origin,zip);
  Object.assign(env,{VERCEL_ENV:'preview',VERCEL_URL:host,PACK_SITE_URL:undefined});
  const api=req=>shop(req,env,deps);
  const result=await api(start(undefined,site));
  const cookie=result.headers.get('set-cookie').split(';')[0];
  const session=sessions.values().next().value;
  let sent=0;
  deps.transport=async()=>{sent++;return Response.json({messageId:'preview'})};
  function check(value=cookie,source=site) {
    const req=start({confirmSession:session.id},source);
    req.headers.set('cookie',value);
    return api(req);
  }
  assert.equal((await check('')).status,403);
  assert.equal((await check(cookie,origin)).status,403);
  session.payment_status='unpaid';
  assert.equal((await check()).status,503);
  session.payment_status='paid';
  session.metadata.test_origin=origin;
  assert.equal((await check()).status,503);
  assert.equal(sent,0);
  session.metadata.test_origin=site;
  assert.equal((await (await check()).json()).status,'paid');
  await notify(session);
  await check();
  assert.equal(sent,1);
  const local=await fixture();
  assert.equal((await local.api(start({confirmSession:local.session.id}))).status,400);
});

test('only signed Stripe notifications can unlock orders, never a return URL',async()=>{
  const {env,deps,session,notify,api,get,mail}=await fixture();
  const payload=JSON.stringify({type:'checkout.session.completed',livemode:false,data:{object:session}});
  const signed=deps.stripe.webhooks.generateTestHeaderString({payload,secret:env.STRIPE_WEBHOOK_SECRET});
  for (const [body,signature] of [[payload,'bad'],[payload+'\n',signed]]) {
    const req=new Request(origin+'/api/stripe-webhook',{method:'POST',headers:{'stripe-signature':signature},body});
    assert.equal((await webhook(req,env,deps)).status,400);
  }
  assert.equal((await notify({...session,payment_status:'unpaid'})).status,200);
  assert.deepEqual(await get(),{status:'pending'});
  assert.equal(mail.size,0);
  assert.equal((await notify(session,'checkout.session.async_payment_succeeded')).status,200);
  assert.equal((await api(read(endpoint+'?session_id='+session.id))).status,403);
  const data=await get();
  assert.equal(data.status,'paid');
  const response=await api(read(data.download));
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Content-Disposition'),'attachment; filename="TriplexSolutio-Creator-Pack.zip"');
  assert.equal(response.headers.get('Cache-Control'),'private, no-store');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),zip);
  assert.equal((await api(read(data.download+'x'))).status,403);
  assert.equal((await api(read(data.download.replace(/token=./,'token=!')))).status,403);
  const receipt=mail.get(origin+data.download);
  assert.equal(receipt.to[0].email,env.PACK_TEST_RECIPIENT);
  assert.match(receipt.textContent,/16 skills/);
  assert.doesNotMatch(receipt.htmlContent,/desistimiento|condiciones de compra del Creator Pack/i);
  assert.ok(receipt.htmlContent.includes(origin+'/aviso-legal.html#compra'));
  assert.equal(receipt.attachment.length,1);
  assert.equal(receipt.attachment[0].name,'Confirmacion-TriplexSolutio.pdf');
  assert.match(receipt.textContent,/29,99/);
  assert.ok(!receipt.textContent.includes(session.id));
  deps.now=()=>Date.now()+72*3600000+100;
  assert.deepEqual(await get(),{status:'expired'});
  assert.equal((await api(read(data.download))).status,410);
});

test('the purchase email prioritizes a single download and links to the web terms',()=>{
  const link='https://triplexsolutio.dev/api/creator-pack?token=test';
  const mail=purchaseReceipt({reference:'01234567-89ab-4cde-8567-890123456789',expires:Date.UTC(2026,11,30,16,30)},link,'demo@example.invalid',false);
  for(const body of [mail.htmlContent,mail.textContent]){
    assert.ok(body.includes('https://triplexsolutio.dev/aviso-legal.html#compra'));
    assert.ok(body.includes('EMPIEZA-AQUI.md'));
    assert.ok(body.includes('17:30'));
    assert.equal(body.split(link).length,2);
    assert.doesNotMatch(body,/desistimiento|reclamaciones|Vercel|prueba|localhost/i);
  }
  assert.match(mail.htmlContent,/COMPRA CONFIRMADA/);
  assert.match(mail.htmlContent,/art\/triplexsolutio.webp/);
  assert.ok(mail.textContent.split(/\s+/).length<75);
});

test('fresh Stripe data prevents fulfillment of invalid or unrelated purchases',async()=>{
  for (const change of [
    s=>s.amount_total=1, s=>s.mode='subscription', s=>s.livemode=true, s=>s.payment_status='unpaid',
    s=>s.currency='usd', s=>s.metadata.accepted='no', s=>s.metadata.immediate='no',
    s=>s.metadata.product='unrelated', s=>s.metadata.sha256='stale',
    s=>s.line_items.data[0].price.id='price_other', s=>s.line_items.data[0].quantity=2,
    s=>s.line_items.has_more=true, s=>s.payment_intent.latest_charge.paid=false,
    s=>s.payment_intent.amount_received=0, s=>s.payment_intent.latest_charge.disputed=true,
    s=>s.payment_intent.latest_charge.amount_refunded=2999
  ]) {
    const {session,notify,get,mail}=await fixture();
    const snapshot=structuredClone(session);
    change(session);
    await notify(snapshot);
    const state=await get();
    assert.ok(['pending','refunded'].includes(state.status),String(change));
    assert.equal(state.download,undefined);
    assert.equal(mail.size,0);
  }
});

test('refunds and disputes revoke issued links even when events arrive out of order',async()=>{
  for (const type of ['charge.refunded','charge.dispute.created']) {
    const {session,notify,get,api,mail}=await fixture();
    const charge=session.payment_intent.latest_charge;
    await notify(session);
    const {download}=await get();
    await notify(charge,type);
    await notify(session);
    assert.deepEqual(await get(),{status:'refunded'});
    assert.equal((await api(read(download))).status,410);
    const page=await api(new Request(origin+download,{headers:{accept:'text/html'}}));
    assert.equal(page.status,410);
    assert.equal(page.headers.get('referrer-policy'),'no-referrer');
    const html=await page.text();
    assert.match(html,/referencia de tu pedido/);
    assert.match(html,/lang="en"[\s\S]+your order reference/);
    assert.doesNotMatch(html,/token=|cs_test_/);
    assert.equal(mail.size,1);
    const early=await fixture();
    await early.notify(early.session.payment_intent.latest_charge,type);
    await early.notify(early.session);
    assert.equal(early.mail.size,0);
    assert.deepEqual(await early.get(),{status:'refunded'});
  }
});

test('concurrent events reserve a single delivery, definitive rejections retry with stable key',async()=>{
  const {deps,notify,session,mail}=await fixture();
  const send=deps.transport;
  const keys=[];
  deps.transport=(url,options)=>{
    keys.push(JSON.parse(options.body).headers.idempotencyKey);
    return keys.length===1 ? Response.json({code:'service_unavailable'},{status:503}) : send(url,options);
  };
  assert.equal((await notify(session)).status,503);
  await Promise.all([notify(session),notify(session,'checkout.session.async_payment_succeeded')]);
  assert.equal((await notify(session)).status,200);
  assert.equal(keys.length,2);
  assert.equal(new Set(keys).size,1);
  assert.equal(mail.size,1);
});

test('preview mimics signed payment, secure download and MIME delivery entirely offline',async()=>{
  const handle=localShop({origin,zip,preview:mail=>Response.json(mail)});
  const result=await handle(start());
  const cookie=result.headers.get('set-cookie').split(';')[0];
  const url=new URL((await result.json()).url);
  assert.equal(url.origin,origin);
  const data=await (await handle(read(endpoint+url.search,cookie))).json();
  assert.equal(data.status,'paid');
  assert.equal((await handle(read(data.mail))).status,403);
  const mail=await (await handle(read(data.mail,cookie))).json();
  assert.equal(mail.attachment[0].content,zip.toString('base64'));
  assert.equal(mail.attachment[1].name,'Confirmacion-TriplexSolutio.pdf');
  assert.ok(mail.htmlContent.includes(data.download));
  const response=await handle(read(data.download));
  assert.equal(response.headers.get('Content-Type'),'application/zip');
  assert.throws(()=>localShop({origin:'https://triplexsolutio.dev',zip}));
});

test('the offline email page uses the current receipt and a working local download',async()=>{
  const handle=localShop({origin,zip,preview:()=>{throw Error('Unexpected MIME export')}});
  const page=await handle(read('/correo-compra.html'));
  assert.equal(page.headers.get('Cache-Control'),'no-store');
  const html=await page.text();
  assert.match(html,/PRUEBA SIN CARGO/);
  assert.doesNotMatch(html,/desistimiento|Vercel/);
  const link=html.match(/href="([^"]+\/api\/creator-pack\?token=[^"]+)"/)[1];
  assert.equal(new URL(link).origin,origin);
  assert.deepEqual(Buffer.from(await (await handle(read(link))).arrayBuffer()),zip);
});

test('provider timeout keeps the signed download usable and retries with the original reference',async()=>{
  const {deps,notify,session,get,mail}=await fixture();
  const send=deps.transport;
  const time=Date.now();
  deps.now=()=>time;
  deps.transport=async()=>{throw Error('Timeout')};
  assert.equal((await notify(session)).status,503);
  assert.equal((await notify(session)).status,503);
  const granted=await get();
  assert.equal(granted.status,'paid');
  deps.transport=send;
  deps.now=()=>time+61000;
  assert.equal((await notify(session)).status,200);
  assert.equal(mail.get(origin+granted.download).headers.idempotencyKey,session.client_reference_id);
});

test('test email is opt-in and ZIP verification also runs on download',async()=>{
  const {env,api,deps,session,notify,blobs,get}=await fixture();
  delete env.PACK_TEST_RECIPIENT;
  let sent=false;
  deps.transport=async()=>{sent=true; throw Error('Must not send')};
  assert.equal((await notify(session)).status,200);
  assert.equal(sent,false);
  const {download}=await get();
  blobs.get(env.PACK_ZIP_PATH).bytes=Buffer.from('bad archive');
  assert.equal((await api(read(download))).status,503);
});
