// Used only by the loopback preview and tests. No Stripe, Blob or Brevo network calls.
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import Stripe from 'stripe';
import {shop,webhook} from './pack.mjs';

export function testShop(origin,zip) {
  if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) throw Error('Local preview only');
  const env={PACK_MODE:'test',PACK_SITE_URL:origin,PACK_SIGNING_SECRET:randomBytes(32).toString('hex'),
    PACK_ZIP_PATH:'private/example.zip',PACK_SHA256:createHash('sha256').update(zip).digest('hex'),
    STRIPE_PRICE_ID:'price_Test',STRIPE_SECRET_KEY:'rk_test_'+randomUUID(),STRIPE_WEBHOOK_SECRET:'whsec_'+randomUUID(),
    PACK_TEST_RECIPIENT:'prueba@example.invalid',BLOB_READ_WRITE_TOKEN:'offline',BREVO_API_KEY:'offline'};
  const blobs=new Map([[env.PACK_ZIP_PATH,{bytes:zip,etag:randomUUID()}]]);
  const store={
    async get(path) {
      const file=blobs.get(path);
      return file?{stream:new Response(file.bytes).body,blob:{etag:file.etag,size:file.bytes.length}}:null;
    },
    async put(path,data,opts) {
      if (opts.ifMatch!==blobs.get(path)?.etag) throw Error('Write conflict');
      const etag=randomUUID();
      blobs.set(path,{etag,bytes:Buffer.from(data)});
      return {etag};
    }
  };
  const sessions=new Map(),mail=new Map();
  const stripe={webhooks:new Stripe(env.STRIPE_SECRET_KEY).webhooks,checkout:{sessions:{
    async create(params) {
      const id='cs_test_'+randomBytes(20).toString('hex');
      const intent='pi_'+randomBytes(16).toString('hex');
      const paid={livemode:false,currency:'eur'};
      const session={...paid,id,success_url:params.success_url,metadata:params.metadata,client_reference_id:params.client_reference_id,mode:params.mode,amount_total:2999,status:'complete',
        url:'https://checkout.stripe.com/'+id,payment_status:'paid',customer_details:{email:'demo@example.invalid'},
        line_items:{has_more:false,data:[{amount_total:2999,quantity:1,price:{currency:'eur',unit_amount:2999,type:'one_time',id:params.line_items[0].price}}]},
        payment_intent:{...paid,id:intent,amount_received:2999,status:'succeeded',
          latest_charge:{...paid,paid:true,amount:2999,payment_intent:intent,amount_refunded:0,refunded:false,disputed:false}}};
      sessions.set(id,session);
      return session;
    },
    async retrieve(id) { return sessions.get(id); }
  }}};
  const deps={store,stripe,transport:async (_,options)=>{
    const payload=JSON.parse(options.body);
    const url=payload.textContent.split('\n').find(line=>line.startsWith(origin+'/api/creator-pack?token='));
    mail.set(url,payload);
    return Response.json({messageId:randomUUID()});
  }};
  const notify=(object,type='checkout.session.completed')=>{
    const payload=JSON.stringify({type,livemode:false,data:{object}});
    const signature=stripe.webhooks.generateTestHeaderString({payload,secret:env.STRIPE_WEBHOOK_SECRET});
    return webhook(new Request(origin+'/api/stripe-webhook',{method:'POST',headers:{'stripe-signature':signature},body:payload}),env,deps);
  };
  return {env,deps,notify,sessions,mail,blobs};
}

export function localShop({origin,zip,preview}) {
  const {env,deps,notify,sessions,mail}=testShop(origin,zip);
  let sample;
  // Reuse a single offline checkout for the browser preview of the email.
  async function sampleEmail(){
    const result=await shop(new Request(origin+'/api/creator-pack',{method:'POST',
      headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({accept:true,immediate:true})}),env,deps);
    const id=new URL((await result.json()).url).pathname.slice(1);
    const session=sessions.get(id);
    const delivered=await notify(session);
    if(!delivered.ok)throw Error('Local email unavailable');
    return [...mail.values()].find(m=>m.headers.idempotencyKey===session.client_reference_id).htmlContent;
  }
  return async request=>{
    const url=new URL(request.url);
    if (url.origin!==origin) return new Response(null,{status:403});
    if(url.pathname==='/correo-compra.html' && request.method==='GET'){
      if(!sample||sample.expires<=Date.now())sample={html:sampleEmail(),expires:Date.now()+3600000};
      return new Response(await sample.html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
    }
    const receipt=url.searchParams.get('mail');
    if (receipt) {
      url.searchParams.delete('mail');
      url.searchParams.set('session_id',receipt);
      request=new Request(url,{headers:request.headers});
    }
    const result=await shop(request,env,deps);
    if (!result.ok || url.searchParams.has('token')) return result;
    const data=await result.json();
    if (request.method==='POST') {
      const id=new URL(data.url).pathname.slice(1);
      const ack=await notify(sessions.get(id));
      if (!ack.ok) return ack;
      data.url=sessions.get(id).success_url.replace('{CHECKOUT_SESSION_ID}',id);
    } else if (data.download) {
      if (receipt) {
        const payload=mail.get(origin+data.download);
        if (!payload) return new Response(null,{status:404});
        return preview({...payload,attachment:[{name:'TriplexSolutio-Creator-Pack.zip',content:zip.toString('base64')},...payload.attachment]});
      }
      data.mail='/api/creator-pack?mail='+url.searchParams.get('session_id');
    }
    return Response.json(data,{headers:result.headers});
  };
}
