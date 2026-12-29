// One-shot, local-only relay. Usage: node ops/relay-preview.mjs <preview-origin> [seconds]
// VERCEL_CLI may point to a native vercel.exe or the installed vc.js.
// Exit codes: 2 arguments, 3 sandbox, 4 listener, 5 timeout, 6 forward, 7 interrupted.
import {execFile,spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {createServer} from 'node:http';
import {promisify} from 'node:util';
import Stripe from 'stripe';

const preview=/^https:\/\/triplexsolutio-[a-z0-9]+-triplexsolutio-5797s-projects\.vercel\.app$/;
const path='/api/stripe-webhook';
const host='127.0.0.1', port=8081;
const events=['checkout.session.completed','checkout.session.async_payment_succeeded'];
const account='acct_1UreSMGxy2j2iZOj';
const bin='outputs/qa/stripe-cli/stripe.exe';
const stripe=existsSync(bin)?bin:'stripe';
const flags=['--project-name','triplexsolutio'];
const run=promisify(execFile);
const settings={windowsHide:true,timeout:25000};

async function sandboxSecret(){
  const cli=async (...args)=>(await run(stripe,[...args,...flags],settings)).stdout.trim();
  // Do not let an inherited API key override the named CLI profile.
  if(process.env.STRIPE_API_KEY)throw Error();
  const identity=await cli('whoami','--format','json');
  if(!identity.includes('"'+account+'"'))throw Error();
  const price=JSON.parse(await cli('get','/v1/prices/price_1UreTiGxy2j2iZOjtzMPuiWC'));
  if(price.livemode!==false||price.product!=='prod_VtRMuRpeoX5wbw')throw Error();
  const secret=await cli('listen','--print-secret');
  if(!/^whsec_[a-zA-Z0-9]+$/.test(secret))throw Error();
  return secret;
}

export function matchingEvent(raw,signature,secret,origin){
  if(!preview.test(origin)||typeof signature!=='string'||!/^[a-zA-Z0-9=, ]+$/.test(signature))return null;
  const event=Stripe.webhooks.constructEvent(raw,signature,secret);
  const session=event.data?.object;
  if(!events.includes(event.type)||event.livemode!==false||(event.account&&event.account!==account)||
     session?.object!=='checkout.session'||session.livemode!==false||!session.id?.startsWith('cs_test_')||
     session.payment_status!=='paid'||session.mode!=='payment'||session.currency!=='eur'||session.amount_total!==2999||
     session.metadata?.product!=='triplex-creator-pack-1.0'||session.metadata.test_origin!==origin)return null;
  return event.type;
}

// Use only the temporary Vercel CLI automation access selected for this run.
// Signed request contents and authentication never appear on the command line.
export async function authorization(){
  const vercel=process.env.VERCEL_CLI||'vercel';
  const script=/\.[cm]?js$/i.test(vercel);
  const args=['api','/v9/projects/prj_JAcSemMKRoV8lIWk4kbXrsrBGeOQ','--scope','triplexsolutio-5797s-projects'];
  const {stdout}=await run(script?process.execPath:vercel,script?[vercel,...args]:args,settings);
  const project=JSON.parse(stdout);
  if(project.name!=='triplexsolutio'||project.accountId!=='team_JhIdnlwC2pfPr4T3NAjNrFLA')throw Error('Wrong project');
  const found=Object.entries(project.protectionBypass||{}).filter(([,v])=>
    v.scope==='automation-bypass' && String(v.createdAt)===process.env.TRIPLEX_AUTOMATION_CREATED_AT);
  if(found.length!==1||!/^[a-zA-Z0-9_-]{32}$/.test(found[0][0]))throw Error('Test access unavailable');
  return found[0][0];
}

async function forward(origin,raw,signature,signal,key){
  const response=await fetch(origin+path,{
    method:'POST',body:raw,redirect:'error',
    headers:{'content-type':'application/json','stripe-signature':signature,'x-vercel-protection-bypass':key},
    signal:AbortSignal.any([signal,AbortSignal.timeout(55000)])
  });
  if(response.status!==200||!(await response.json()).received)throw Error();
}

async function main(){
  const [, , origin, seconds='900']=process.argv;
  if(!preview.test(origin)||!/^\d+$/.test(seconds)||Number(seconds)<1||Number(seconds)>3600){
    process.exitCode=2;
    return;
  }
  const secret=await sandboxSecret();
  const key=await authorization();
  const controller=new AbortController();
  let busy=false,listener;
  const server=createServer({requestTimeout:15000,headersTimeout:10000},async (req,res)=>{
    if(req.url!==path||req.method!=='POST'||req.headers.host!==host+':'+port)return res.writeHead(403).end();
    const signature=req.headers['stripe-signature'];
    const chunks=[];
    let size=0,type,raw;
    try{
      for await(const part of req){
        if((size+=part.length)>1048576)return res.writeHead(413).end();
        chunks.push(part);
      }
      raw=Buffer.concat(chunks);
      type=matchingEvent(raw,signature,secret,origin);
    }catch{return res.writeHead(400).end()}
    if(!type)return res.writeHead(204).end();
    if(busy||controller.signal.aborted)return res.writeHead(409).end();
    busy=true;
    try{
      await forward(origin,raw,signature,controller.signal,key);
      console.log('200',type);
      res.writeHead(200).end();
      stop(0);
    }catch{
      res.writeHead(502).end();
      stop(6);
    }
  });
  const timer=setTimeout(()=>stop(5),Number(seconds)*1000);
  function stop(code){
    if(controller.signal.aborted)return;
    process.exitCode=code;
    controller.abort();
    clearTimeout(timer);
    server.close();
    server.closeAllConnections();
    listener?.kill();
  }
  process.once('SIGINT',()=>stop(7));
  process.once('SIGTERM',()=>stop(7));
  process.once('exit',()=>listener?.kill());
  server.once('error',()=>stop(4));
  server.listen(port,host,()=>{
    listener=spawn(stripe,['listen','--events',events.join(','),'--forward-to',
      'http://'+host+':'+port+path,...flags],{windowsHide:true,stdio:'ignore'});
    listener.once('error',()=>stop(4));
    listener.once('exit',()=>stop(4));
  });
}

if(import.meta.main)main().catch(()=>{process.exitCode=3});
