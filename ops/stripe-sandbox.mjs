// Optional, local only. Stripe CLI holds credentials. Never write keys to disk here.
import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {existsSync} from 'node:fs';
import {testShop} from '../venta/local.mjs';
import {shop,webhook} from '../venta/pack.mjs';

const binary='outputs/qa/stripe-cli/stripe.exe';
const executable=existsSync(binary)?binary:'stripe';
const priceId='price_1UreTiGxy2j2iZOjtzMPuiWC';
const flags=['--project-name','triplexsolutio'];
const settings={windowsHide:true,timeout:25000};
const version='2026-12-16.endive';
const invoke=promisify(execFile);
async function cli(args){
  try{
    const {stdout}=await invoke(executable,[...args,...flags],settings);
    return stdout.trim();
  }catch{throw Error('Stripe CLI unavailable or not authorized for the TriplexSolutio sandbox');}
}
function params(obj,prefix=''){
  return Object.entries(obj).flatMap(([name,value])=>{
    const key=prefix?prefix+'['+name+']':name;
    return typeof value==='object'?params(value,key):['-d',key+'='+String(value)];
  });
}
const request=async (method,path,data={})=>JSON.parse(await cli([method,path,'--stripe-version',version,...params(data)]));

export async function connectSandbox(origin,zip){
  if(origin!=='http://127.0.0.1:8079')throw Error('Loopback only');
  const identity=await cli(['whoami','--format','json']);
  if(!identity.includes('acct_1UreSMGxy2j2iZOj'))throw Error('Choose the TriplexSolutio sandbox in Stripe CLI.');
  const price=await request('get','/v1/prices/'+priceId);
  if(price.id!==priceId||price.livemode!==false||price.unit_amount!==2999||price.currency!=='eur'||
     price.type!=='one_time'||!price.active||price.product!=='prod_VtRMuRpeoX5wbw')throw Error('Check sandbox product');
  const {env,deps}=testShop(origin,zip);
  env.STRIPE_PRICE_ID=priceId;
  delete env.PACK_TEST_RECIPIENT;
  env.STRIPE_WEBHOOK_SECRET=await cli(['listen','--print-secret']);
  if(!/^whsec_[a-zA-Z0-9]+$/.test(env.STRIPE_WEBHOOK_SECRET))throw Error('Could not start Stripe listener');
  deps.stripe.checkout.sessions={
    create:data=>request('post','/v1/checkout/sessions',data),
    retrieve:(id,data)=>request('get','/v1/checkout/sessions/'+id,data)
  };
  deps.stripe.charges={retrieve:id=>request('get','/v1/charges/'+id)};
  const listener=spawn(executable,['listen','--events',
    'checkout.session.completed,checkout.session.async_payment_succeeded,charge.refunded,charge.dispute.created',
    '--forward-to',origin+'/api/stripe-webhook',...flags],{windowsHide:true,stdio:'ignore'});
  process.once('exit',()=>listener.kill());
  listener.once('exit',()=>{console.error('Stripe listener disconnected');process.exit(1)});
  return req=>new URL(req.url).pathname==='/api/stripe-webhook'?webhook(req,env,deps):shop(req,env,deps);
}
