import {createHash, createHmac, randomInt, randomUUID, timingSafeEqual} from 'node:crypto';
import Stripe from 'stripe';
import * as blobs from '@vercel/blob';
import {receipt} from './receipt.mjs';
import {confirmationPdf} from './confirmation.mjs';
import {sellerDetails} from './seller.mjs';
import {packEnvironment,previewSmtp} from './environment.mjs';
import {sendPreviewMail} from './preview-smtp.mjs';
import common from '../content/comunes.json' with {type:'json'};

const lifetime = 72 * 3600000;
const product = 'triplex-creator-pack-1.0';
const headers = {'Cache-Control':'private, no-store', 'Referrer-Policy':'no-referrer', 'X-Content-Type-Options':'nosniff'};
const json = (status, data={}, extra={}) => Response.json(data, {status, headers:{...headers,...extra}});
const digest = value => createHash('sha256').update(value).digest('hex');
const validHash = value => /^[a-f0-9]{64}$/.test(value);
function unavailable(status) {
  const support=common.interfaz.correo;
  const title=status===410?'Este enlace ya no está disponible':'No se ha podido validar el enlace';
  const englishTitle=status===410?'This link is no longer available':'We couldn’t verify the link';
  return new Response(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Creator Pack · Descarga / Download · TriplexSolutio</title>
<style>body{background:#060a12;color:#f4f8fc;font:17px/1.6 system-ui;margin:12vh auto;padding:24px;max-width:37rem}a,strong{color:#52ddf6}h1{line-height:1.15}
#en:not(:target),#en:target+#es{display:none}.switch{float:right;padding:0 10px 10px}</style>
<section id="en" lang="en"><a class="switch" lang="es" href="#es">Español</a>
<strong>TriplexSolutio · Creator Pack</strong><h1>${englishTitle}</h1>
<p>Open the full link in your purchase confirmation email. If you still can’t download the ZIP, email <a href="mailto:${support}">${support}</a> with your order reference.</p>
<a href="/en/guia-gratuita-de-ia">Back to the guide</a></section>
<section id="es" lang="es"><a class="switch" lang="en" href="#en">English</a>
<strong>TriplexSolutio · Creator Pack</strong><h1>${title}</h1>
<p>Abre el enlace completo del correo de compra. Si sigues sin poder descargar el ZIP, escribe a <a href="mailto:${support}">${support}</a> con la referencia de tu pedido.</p>
<a href="/guia-gratuita-de-ia">Volver a la guía</a></section></html>`,{status,headers:{...headers,
    'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"}});
}
const sign = (env,value) => createHmac('sha256',env.PACK_SIGNING_SECRET).update(value).digest('hex');
const constant = (expected, supplied) => validHash(supplied) && timingSafeEqual(Buffer.from(expected),Buffer.from(supplied));
const orderPath = (env,id) => 'creator-pack/'+env.PACK_MODE+'/orders/'+id+'.json';
const revokedPath = (env,intent) => 'creator-pack/'+env.PACK_MODE+'/revoked/'+intent+'.json';
const sessionPattern = env => new RegExp('^cs_'+env.PACK_MODE+'_[a-zA-Z0-9]{8,180}$');
const cookieName = (env,id) => (env.PACK_SITE_URL.startsWith('https:')?'__Host-':'')+'ts_pack_'+id.slice(0,16);

// All provider access is injected in tests. Production entry points never load local.mjs.
function context(env, dependencies) {
  env=packEnvironment(env);
  if (!env) return null;
  const live = env.PACK_MODE === 'live';
  return {env, live, seller:sellerDetails(env), stripe:dependencies.stripe ?? new Stripe(env.STRIPE_SECRET_KEY, {timeout:7000,maxNetworkRetries:1}),
    store:dependencies.store ?? blobs, transport:dependencies.transport ?? fetch, now:dependencies.now ?? Date.now};
}

async function file(ctx,path) {
  return ctx.store.get(path,{access:'private', useCache:false, token:ctx.env.BLOB_READ_WRITE_TOKEN});
}
async function read(ctx,path) {
  const result = await file(ctx,path);
  if (!result) return null;
  if (!result.blob.etag) throw Error('Missing order version');
  return {version:result.blob.etag, data:await new Response(result.stream).json()};
}
async function write(ctx,path,data,version) {
  const result = await ctx.store.put(path,JSON.stringify(data),{token:ctx.env.BLOB_READ_WRITE_TOKEN,
    access:'private', addRandomSuffix:false, contentType:'application/json',
    ...(version?{allowOverwrite:true,ifMatch:version}:{allowOverwrite:false})});
  if (!result.etag) throw Error('Missing write version');
  return result.etag;
}
async function zip(ctx) {
  const result=await file(ctx,ctx.env.PACK_ZIP_PATH);
  if (!result || result.blob.size>4000000) throw Error('Missing or oversized ZIP');
  const bytes=Buffer.from(await new Response(result.stream).arrayBuffer());
  if (bytes.length>4000000 || bytes.subarray(0,4).toString('hex')!=='504b0304' ||
      digest(bytes)!==ctx.env.PACK_SHA256) throw Error('Incorrect ZIP');
  return bytes;
}

async function create(request,ctx) {
  const {env, stripe, now} = ctx;
  if (request.headers.get('origin')!==env.PACK_SITE_URL) return json(403);
  if (request.headers.get('content-type')?.split(';')[0]!=='application/json') return json(415);
  if (Number(request.headers.get('content-length'))>2048) return json(413);
  const raw=await request.text();
  if (raw.length>2048) return json(413);
  let input;
  try { input=JSON.parse(raw); } catch {return json(400)}
  // A webhook may be delayed or unable to reach a protected Preview. Only
  // the original browser can request the same server-side payment checks.
  if(input?.confirmSession!==undefined){
    if((!ctx.live && env.VERCEL_ENV!=='preview') || typeof input.confirmSession!=='string' ||
        !sessionPattern(env).test(input.confirmSession))return json(400);
    return access(request,ctx,input.confirmSession);
  }
  if (input?.accept!==true || input?.immediate!==true) return json(400);
  // Never send a buyer to Checkout if the private artifact cannot be delivered.
  await zip(ctx);
  const base=env.PACK_SITE_URL+(input.lang==='en'?'/en':'')+'/guia-gratuita-de-ia';
  const reference=randomUUID();
  const session=await stripe.checkout.sessions.create({
    mode:'payment', line_items:[{price:env.STRIPE_PRICE_ID,quantity:1}],
    adaptive_pricing:{enabled:false}, locale:'es',
    success_url:base+'?session_id={CHECKOUT_SESSION_ID}#pack', cancel_url:base+'?cancelado=1#pack',
    client_reference_id:reference, payment_intent_data:{metadata:{product,reference}},
    metadata:{product,reference,terms:'1.0',sha256:env.PACK_SHA256,accepted:'yes',immediate:'yes',accepted_at:String(now()),
      ...(!ctx.live?{test_origin:env.PACK_SITE_URL}:{})},
    integration_identifier:'triplex_creator_pack_'+Array.from({length:8},()=>String.fromCharCode(97+randomInt(26))).join('')
  });
  if (!sessionPattern(env).test(session.id) || session.livemode!==ctx.live ||
      new URL(session.url).origin!=='https://checkout.stripe.com' ||
      session.amount_total!==2999 || session.currency!=='eur') throw Error('Unexpected checkout');
  // A leaked return URL alone must not grant access to the download.
  const id=digest(session.id);
  const cookie=cookieName(env,id)+'='+sign(env,'browser:'+id)+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=259200'+
    (env.PACK_SITE_URL.startsWith('https:')?'; Secure':'');
  return json(200,{url:session.url},{'Set-Cookie':cookie});
}

function token(ctx,id,order) {
  const key=id+'.'+order.expires;
  return key+'.'+sign(ctx.env,'download:'+key+':'+order.sha256);
}
async function access(request,ctx,confirmSession) {
  const {env,now}=ctx;
  const args=new URL(request.url).searchParams;
  const ticket=confirmSession===undefined?args.get('token'):null;
  let id;
  if (ticket!==null) {
    const [key,expiry,signature,...extra]=ticket.split('.');
    if (extra.length || !validHash(key) || !/^\d{13}$/.test(expiry) ||
        !constant(sign(env,'download:'+key+'.'+expiry+':'+env.PACK_SHA256),signature)) return json(403);
    id=key;
  } else {
    const session=confirmSession??args.get('session_id');
    if (!sessionPattern(env).test(session)) return json(400);
    id=digest(session);
    const prefix=cookieName(env,id)+'=';
    const value=request.headers.get('cookie')?.split(/;\s*/).find(c=>c.startsWith(prefix))?.slice(prefix.length);
    if (!constant(sign(env,'browser:'+id),value)) return json(403);
  }
  const path=orderPath(env,id);
  let order=(await read(ctx,path))?.data;
  if(confirmSession && !order?.sent && !order?.revoked && !(order?.until>now())){
    try { await fulfill(ctx,confirmSession); }
    catch(error) {
      // Another writer may already have verified the payment and claimed
      // the email, or the mail provider may be down. Never invent an order.
      if(!ctx.live)throw error;
    }
    order=(await read(ctx,path))?.data;
  }
  if (!order) return ticket?json(403):json(200,{status:'pending'});
  if (order.revoked || await read(ctx,revokedPath(env,order.intent))) return json(ticket?410:200,{status:'refunded'});
  if (order.expires<=now() || order.sha256!==env.PACK_SHA256) return json(ticket?410:200,{status:'expired'});
  const expected=token(ctx,id,order);
  if (!ticket) return json(200,{status:'paid',download:'/api/creator-pack?token='+expected});
  if (ticket!==expected) return json(403);
  return new Response(await zip(ctx), {headers:{...headers, 'Content-Type':'application/zip',
    'Content-Disposition':'attachment; filename="TriplexSolutio-Creator-Pack.zip"'}});
}

export async function shop(request,env,dependencies={}) {
  try {
    const ctx=context(env,dependencies);
    if (!ctx) return json(503);
    if (request.method==='POST') return await create(request,ctx);
    if (request.method==='GET'){
      const response=await access(request,ctx);
      if([410,403].includes(response.status)&&new URL(request.url).searchParams.has('token')&&
        request.headers.get('accept')?.includes('text/html'))return unavailable(response.status);
      return response;
    }
    return json(405);
  } catch { return json(503); }
}

async function revoke(ctx,intent,reason) {
  if (!/^pi_[a-zA-Z0-9]+$/.test(intent)) return;
  // Revocations are separate immutable markers: even an earlier refund or
  // a delayed delivery retry can never resurrect a revoked order.
  const path=revokedPath(ctx.env,digest(intent));
  if (await read(ctx,path)) return;
  await write(ctx,path,{reason,time:ctx.now()});
}

async function deliver(ctx,object) {
  const {env}=ctx;
  if (object.metadata?.product!==product || object.payment_status!=='paid') return;
  if (!ctx.live && object.metadata.test_origin!==env.PACK_SITE_URL) return;
  if (!sessionPattern(env).test(object.id) || object.livemode!==ctx.live) throw Error('Wrong session');
  return fulfill(ctx,object.id);
}

async function fulfill(ctx,sessionId) {
  const {env,stripe,now}=ctx;
  const id=digest(sessionId);
  const path=orderPath(env,id);
  const prior=await read(ctx,path);
  if (prior?.data.sent) return;
  if (prior?.data.until>now()) throw Error('Delivery in progress');
  const session=await stripe.checkout.sessions.retrieve(sessionId,{expand:['line_items','payment_intent.latest_charge']});
  const intent=session.payment_intent;
  const charge=intent?.latest_charge;
  const items=session.line_items;
  const line=items?.data?.[0];
  const meta=session.metadata;
  if (session.id!==sessionId || session.livemode!==ctx.live || session.mode!=='payment' ||
      (!ctx.live && meta?.test_origin!==env.PACK_SITE_URL) ||
      session.status!=='complete' || session.payment_status!=='paid' || session.currency!=='eur' ||
      session.amount_total!==2999 || meta?.product!==product || meta?.sha256!==env.PACK_SHA256 ||
      meta?.accepted!=='yes' || meta?.immediate!=='yes' || !/^\d{13}$/.test(meta.accepted_at) ||
      meta?.terms!=='1.0' || !/^[a-f0-9-]{36}$/.test(meta?.reference) || meta.reference!==session.client_reference_id ||
      items?.has_more!==false || items?.data?.length!==1 || line.quantity!==1 || line.amount_total!==2999 ||
      line.price?.id!==env.STRIPE_PRICE_ID || line.price?.type!=='one_time' || line.price?.unit_amount!==2999 ||
      line.price?.currency!=='eur' || intent?.status!=='succeeded' || !/^pi_[A-Za-z0-9]+$/.test(intent.id) ||
      intent.livemode!==ctx.live || intent.amount_received!==2999 || intent.currency!=='eur' ||
      charge?.paid!==true || charge.livemode!==ctx.live || charge.payment_intent!==intent.id ||
      charge.currency!=='eur' || charge.amount!==2999 || !session.customer_details?.email) throw Error('Invalid payment');
  const index=digest(intent.id);
  const order=prior?.data ?? {product,sha256:meta.sha256,acceptedAt:Number(meta.accepted_at),terms:'1.0',
    immediate:true,intent:index,created:now(),expires:now()+lifetime,reference:meta.reference};
  if (charge.refunded || charge.amount_refunded>0 || charge.disputed) await revoke(ctx,intent.id,'reversed');
  if (await read(ctx,revokedPath(env,index))) {
    if (!prior) await write(ctx,path,{...order,revoked:true});
    return;
  }
  const archive=await zip(ctx);
  // One order per Checkout Session, regardless of Stripe event IDs. Claim
  // the mail job with atomic create or a conditional update after a timeout.
  if (order.intent!==index || order.sha256!==env.PACK_SHA256 || order.expires<=now()) throw Error('Review delivery');
  const version=await write(ctx,path,{...order,until:now()+60000},prior?.version);
  const email=ctx.live?session.customer_details.email:env.PACK_TEST_RECIPIENT;
  if (email) {
    const link=env.PACK_SITE_URL+'/api/creator-pack?token='+token(ctx,id,order);
    const preview=!ctx.live && env.VERCEL_ENV==='preview';
    const mail=receipt(order,link,email,!ctx.live,preview);
    const pdf=await confirmationPdf(order,!ctx.live,ctx.seller);
    mail.attachment=[{name:'Confirmacion-TriplexSolutio.pdf',content:pdf.toString('base64')}];
    // Vercel Authentication also protects the signed link in Preview.
    if(preview)mail.attachment.unshift({name:'TriplexSolutio-Creator-Pack.zip',content:archive.toString('base64')});
    if(previewSmtp(env)){
      await sendPreviewMail(env,mail);
    }else{
      const response=await ctx.transport('https://api.brevo.com/v3/smtp/email',{
        method:'POST',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},
        body:JSON.stringify(mail),signal:AbortSignal.timeout(8000)
      });
      const data=await response.json();
      // Brevo deduplicates messages using the same idempotency key.
      const duplicate=data.code==='duplicate_parameter' && /idempotenc/i.test(data.message);
      if (!(response.ok && data.messageId) && !duplicate) {
        await write(ctx,path,{...order,until:0},version);
        throw Error('Email rejected');
      }
    }
  }
  await write(ctx,path,{...order,sent:true,simulated:!email},version);
}

export async function webhook(request,env,dependencies={}) {
  if (request.method!=='POST') return json(405);
  try {
    const ctx=context(env,dependencies);
    if (!ctx) return json(503);
    if (Number(request.headers.get('content-length'))>1048576) return json(413);
    const raw=Buffer.from(await request.arrayBuffer());
    if (raw.length>1048576) return json(413);
    let event;
    try {
      event=ctx.stripe.webhooks.constructEvent(raw,request.headers.get('stripe-signature'),env.STRIPE_WEBHOOK_SECRET);
    } catch { return json(400); }
    if (event.livemode!==ctx.live) return json(400);
    const object=event.data.object;
    if (['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)) {
      await deliver(ctx,object);
    } else if (['charge.refunded','charge.dispute.created'].includes(event.type)) {
      let intent=object.payment_intent;
      if (!intent && event.type==='charge.dispute.created' && typeof object.charge==='string') {
        intent=(await ctx.stripe.charges.retrieve(object.charge)).payment_intent;
      }
      await revoke(ctx,intent,event.type);
    }
    return json(200,{received:true});
  } catch {
    // Stripe retries transient failures. Never expose payment or mail details.
    return json(503);
  }
}
